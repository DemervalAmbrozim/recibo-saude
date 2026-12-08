// Prévia do evento S-1000 (informações do empregador/contribuinte), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtInfoEmpregador, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre inclusão, alteração (com novaValidade) e exclusão do período de validade, com infoCadastro,
// dadosIsencao e infoOrgInternacional. É o primeiro evento da fila: sem ele aceito, nenhum outro é aceito.
// indOptRegEletron: segue o XSD de 23/11/2026 (opcional; o leiaute proíbe preencher com iniValid de 2026-02 em diante). O XSD de 26/10/2026 ainda o exigia.
// NÃO se retifica (não existe indRetif no XSD). O contador define a classificação tributária (classTrib, Tabela 08) e a desoneração da folha; este arquivo só confere o formato. [CONFERIR COM O CONTADOR]
(function(){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const dataOk=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x||'')))return false;const [a,m,d]=String(x).split('-').map(Number),u=new Date(Date.UTC(a,m-1,d));return u.getUTCFullYear()===a&&u.getUTCMonth()===m-1&&u.getUTCDate()===d};
  const perMes=x=>/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(String(x||''));
  const txt=(s,max)=>{s=String(s==null?'':s);return s.length>=1&&s.length<=max&&/[^\s]/.test(s)};
  const OPS=['inclusao','alteracao','exclusao'];
  const tem2=c=>c.indOptRegEletron!=null&&c.indOptRegEletron!=='';
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, operacao, iniValid:'aaaa-mm', fimValid?, novaValidade?:{iniValid,fimValid?} (só alteração),
  //     cadastro?:{classTrib:'99', indCoop?:0..3, indConstr?:0|1, indDesFolha:0|1|2, indOpcCP?:1|2, indPorte?:true, indOptRegEletron?:0|1 (obrigatório com iniValid antes de 2026-02; proibido de 2026-02 em diante), cnpjEFR?, dtTrans11096?, indTribFolhaPisPasep?:true, indPertIRRF?:true,
  //       isencao?:{ideMinLei, nrCertif, dtEmisCertif, dtVencCertif, nrProtRenov?, dtProtRenov?, dtDou?, pagDou?}, orgInternacional?:{indAcordoIsenMulta:0|1}}}
  function montaS1000(d={}){
    const erros=[],e=d.empregador||{},c=d.cadastro;
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(!OPS.includes(d.operacao))erros.push('operacao: inclusao, alteracao ou exclusao');
    if(!perMes(d.iniValid))erros.push('iniValid: mês aaaa-mm');
    if(d.fimValid&&!perMes(d.fimValid))erros.push('fimValid: mês aaaa-mm');
    if(perMes(d.iniValid)&&perMes(d.fimValid)&&d.fimValid<d.iniValid)erros.push('fimValid não pode ser anterior a iniValid');
    if(d.novaValidade){if(d.operacao!=='alteracao')erros.push('novaValidade só existe na alteração');
      else{if(!perMes(d.novaValidade.iniValid))erros.push('novaValidade: iniValid aaaa-mm');if(d.novaValidade.fimValid&&!perMes(d.novaValidade.fimValid))erros.push('novaValidade: fimValid aaaa-mm')}}
    if(d.operacao==='exclusao'&&c)erros.push('exclusão não leva dados de cadastro');
    if(c&&d.operacao!=='exclusao'){const p='cadastro: ';
      if(!/^\d{2}$/.test(String(c.classTrib||'')))erros.push(p+'classTrib: 2 dígitos (Tabela 08)');
      if(![0,1,2].includes(+c.indDesFolha)||c.indDesFolha==null||c.indDesFolha==='')erros.push(p+'indDesFolha: 0 (não aplicável), 1 (empresa enquadrada nos arts. 7º a 9º da Lei 12.546/2011) ou 2 (folha desonerada por outra norma)');
      const tem=c.indOptRegEletron!=null&&c.indOptRegEletron!=='';
      if(perMes(d.iniValid)&&d.iniValid>='2026-02'){if(tem)erros.push(p+'indOptRegEletron não se preenche quando iniValid é 2026-02 ou posterior (XSD de 23/11/2026, evtInfoEmpregador)')}
      else if(!tem||![0,1].includes(+c.indOptRegEletron))erros.push(p+'indOptRegEletron: 0 ou 1 (obrigatório com iniValid anterior a 2026-02)');
      if(c.indCoop!=null&&c.indCoop!==''&&![0,1,2,3].includes(+c.indCoop))erros.push(p+'indCoop: 0 a 3');
      if(c.indConstr!=null&&c.indConstr!==''&&![0,1].includes(+c.indConstr))erros.push(p+'indConstr: 0 ou 1');
      if(c.indOpcCP!=null&&c.indOpcCP!==''&&![1,2].includes(+c.indOpcCP))erros.push(p+'indOpcCP: 1 ou 2');
      if(c.cnpjEFR&&!/^[A-Z0-9]{12}\d{2}$/.test(String(c.cnpjEFR)))erros.push(p+'cnpjEFR: 14 caracteres');
      if(c.dtTrans11096&&!dataOk(c.dtTrans11096))erros.push(p+'dtTrans11096: data aaaa-mm-dd');
      const I=c.isencao;if(I){if(!txt(I.ideMinLei,70))erros.push(p+'isencao.ideMinLei: de 1 a 70 caracteres');if(!txt(I.nrCertif,40))erros.push(p+'isencao.nrCertif: de 1 a 40 caracteres');
        if(!dataOk(I.dtEmisCertif))erros.push(p+'isencao.dtEmisCertif: data');if(!dataOk(I.dtVencCertif))erros.push(p+'isencao.dtVencCertif: data');
        if(I.nrProtRenov&&!txt(I.nrProtRenov,40))erros.push(p+'isencao.nrProtRenov: até 40 caracteres');if(I.dtProtRenov&&!dataOk(I.dtProtRenov))erros.push(p+'isencao.dtProtRenov: data');
        if(I.dtDou&&!dataOk(I.dtDou))erros.push(p+'isencao.dtDou: data');if(I.pagDou!=null&&I.pagDou!==''&&!/^\d{1,5}$/.test(String(I.pagDou)))erros.push(p+'isencao.pagDou: até 5 dígitos')}
      if(c.orgInternacional&&![0,1].includes(+c.orgInternacional.indAcordoIsenMulta))erros.push(p+'orgInternacional.indAcordoIsenMulta: 0 ou 1')}
    if(erros.length)return{ok:false,erros};
    const idePeriodo={iniValid:d.iniValid,...(d.fimValid?{fimValid:d.fimValid}:{})};
    let corpo;
    if(d.operacao==='exclusao')corpo={idePeriodo};
    else{const info=c?{infoCadastro:{classTrib:String(c.classTrib),...(c.indCoop!=null&&c.indCoop!==''?{indCoop:+c.indCoop}:{}),...(c.indConstr!=null&&c.indConstr!==''?{indConstr:+c.indConstr}:{}),indDesFolha:+c.indDesFolha,
        ...(c.indOpcCP?{indOpcCP:+c.indOpcCP}:{}),...(c.indPorte===true?{indPorte:'S'}:{}),...(tem2(c)?{indOptRegEletron:+c.indOptRegEletron}:{}),...(c.cnpjEFR?{cnpjEFR:String(c.cnpjEFR)}:{}),...(c.dtTrans11096?{dtTrans11096:c.dtTrans11096}:{}),
        ...(c.indTribFolhaPisPasep===true?{indTribFolhaPisPasep:'S'}:{}),...(c.indPertIRRF===true?{indPertIRRF:'S'}:{}),
        ...(c.isencao?{dadosIsencao:{ideMinLei:c.isencao.ideMinLei,nrCertif:c.isencao.nrCertif,dtEmisCertif:c.isencao.dtEmisCertif,dtVencCertif:c.isencao.dtVencCertif,
          ...(c.isencao.nrProtRenov?{nrProtRenov:c.isencao.nrProtRenov}:{}),...(c.isencao.dtProtRenov?{dtProtRenov:c.isencao.dtProtRenov}:{}),...(c.isencao.dtDou?{dtDou:c.isencao.dtDou}:{}),...(c.isencao.pagDou!=null&&c.isencao.pagDou!==''?{pagDou:+c.isencao.pagDou}:{})}}:{}),
        ...(c.orgInternacional?{infoOrgInternacional:{indAcordoIsenMulta:+c.orgInternacional.indAcordoIsenMulta}}:{})}}:{};
      corpo={idePeriodo,...info,...(d.novaValidade?{novaValidade:{iniValid:d.novaValidade.iniValid,...(d.novaValidade.fimValid?{fimValid:d.novaValidade.fimValid}:{})}}:{})}}
    const ev={ideEvento:{tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},infoEmpregador:{[d.operacao]:corpo}};
    const xml='<eSocial>'+ser('evtInfoEmpregador',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-1000 é o primeiro evento da fila: S-1005, S-1010, S-1020 e os de trabalhador só são aceitos depois dele.',
      'A classificação tributária (classTrib) e a desoneração da folha são definidas pelo contador; este arquivo só confere o formato. [CONFERIR COM O CONTADOR]'];
    if(d.operacao!=='exclusao'&&!c)alertas.push('Sem dados de cadastro (infoCadastro): o XSD permite omitir, mas a inclusão do empregador normalmente leva a classificação tributária. [CONFERIR COM O CONTADOR]');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1000};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
