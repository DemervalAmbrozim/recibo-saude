// Prévia do evento S-1020 (tabela de lotações tributárias), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtTabLotacao, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre inclusão, alteração (com novaValidade) e exclusão, com tipo de lotação (Tabela 10), FPAS e código de terceiros.
// NÃO cobre: processos judiciais de terceiros (infoProcJudTerceiros), obra de empreitada parcial (infoEmprParcial) e operador portuário (dadosOpPort). O FPAS e o código de terceiros dependem da atividade da empresa: quem confere é o contador. [CONFERIR COM O CONTADOR]
// O codLotacao é o que as rubricas do S-1200/S-2299 usam (ideEstabLot/codLotacao).
(function(){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const perMes=x=>/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(String(x||''));
  const OPS=['inclusao','alteracao','exclusao'];
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, operacao, lotacao:{codLotacao, iniValid, fimValid?}, novaValidade?:{iniValid,fimValid?},
  //     dados?:{tpLotacao:'01', tpInsc?:1|2|4, nrInsc?, fpas:'507', codTercs:'0000', codTercsSusp?}}
  function montaS1020(d={}){
    const erros=[],e=d.empregador||{},l=d.lotacao||{},x=d.dados;
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(!OPS.includes(d.operacao))erros.push('operacao: inclusao, alteracao ou exclusao');
    const cod=String(l.codLotacao||'');if(!cod||cod.length>30||!/[^\s]/.test(cod))erros.push('lotacao: codLotacao de 1 a 30 caracteres');
    if(!perMes(l.iniValid))erros.push('lotacao: iniValid aaaa-mm');
    if(l.fimValid&&!perMes(l.fimValid))erros.push('lotacao: fimValid aaaa-mm');
    if(perMes(l.iniValid)&&perMes(l.fimValid)&&l.fimValid<l.iniValid)erros.push('lotacao: fimValid não pode ser anterior a iniValid');
    if(d.novaValidade){if(d.operacao!=='alteracao')erros.push('novaValidade só existe na alteração');else{if(!perMes(d.novaValidade.iniValid))erros.push('novaValidade: iniValid aaaa-mm');if(d.novaValidade.fimValid&&!perMes(d.novaValidade.fimValid))erros.push('novaValidade: fimValid aaaa-mm')}}
    if(d.operacao==='exclusao'){if(x)erros.push('exclusão não leva dados da lotação')}
    else if(!x)erros.push('dados: informe os dados da lotação (dadosLotacao é obrigatório na inclusão e na alteração)');
    else{const p='dados: ';
      if(!/^\d{2}$/.test(String(x.tpLotacao||'')))erros.push(p+'tpLotacao: 2 dígitos (Tabela 10)');
      if(x.tpInsc!=null&&x.tpInsc!==''&&![1,2,4].includes(+x.tpInsc))erros.push(p+'tpInsc: 1 (CNPJ), 2 (CPF) ou 4 (CNO)');
      if(x.nrInsc!=null&&x.nrInsc!==''&&!/^(\d{11}|\d{12}|[A-Z0-9]{12}\d{2})$/.test(String(x.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'')))erros.push(p+'nrInsc: 11, 12 ou 14 caracteres');
      if((x.tpInsc!=null&&x.tpInsc!=='')!==(x.nrInsc!=null&&x.nrInsc!==''))erros.push(p+'tpInsc e nrInsc se informam juntos');
      if(!/^\d{3}$/.test(String(x.fpas||'')))erros.push(p+'fpas: 3 dígitos (Tabela 04)');
      if(!/^\d{4}$/.test(String(x.codTercs||'')))erros.push(p+'codTercs: 4 dígitos (use 0000 se não há terceiros)');
      if(x.codTercsSusp&&!/^\d{4}$/.test(String(x.codTercsSusp)))erros.push(p+'codTercsSusp: 4 dígitos')}
    if(erros.length)return{ok:false,erros};
    const ideLotacao={codLotacao:cod,iniValid:l.iniValid,...(l.fimValid?{fimValid:l.fimValid}:{})};
    let corpo;
    if(d.operacao==='exclusao')corpo={ideLotacao};
    else{const hasI=x.tpInsc!=null&&x.tpInsc!=='';
      corpo={ideLotacao,dadosLotacao:{tpLotacao:String(x.tpLotacao),...(hasI?{tpInsc:+x.tpInsc,nrInsc:String(x.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'')}:{}),
        fpasLotacao:{fpas:String(x.fpas),codTercs:String(x.codTercs),...(x.codTercsSusp?{codTercsSusp:String(x.codTercsSusp)}:{})}},
        ...(d.novaValidade?{novaValidade:{iniValid:d.novaValidade.iniValid,...(d.novaValidade.fimValid?{fimValid:d.novaValidade.fimValid}:{})}}:{})}}
    const ev={ideEvento:{tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},infoLotacao:{[d.operacao]:corpo}};
    const xml='<eSocial>'+ser('evtTabLotacao',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'Só é aceito depois do S-1000 (e do S-1005 do estabelecimento). O FPAS e o código de terceiros dependem da atividade da empresa. [CONFERIR COM O CONTADOR]',
      'O codLotacao é o que as rubricas do S-1200 e do S-2299 repetem em ideEstabLot/codLotacao.'];
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1020};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
