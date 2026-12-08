// Prévia do evento S-1005 (tabela de estabelecimentos, obras ou unidades de órgãos públicos), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtTabEstab, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre inclusão, alteração (com novaValidade) e exclusão, com CNAE preponderante, alíquota RAT/FAP,
// CAEPF, obra, aprendiz (entidades educativas) e PCD. NÃO cobre: processos administrativos/judiciais de RAT e FAP (procAdmJudRat, procAdmJudFap), que dependem do S-1070 e ficam com o contador.
// O código CNAE e a alíquota RAT/FAP têm de ser os do estabelecimento: este arquivo só confere o formato. [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const perMes=x=>/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(String(x||''));
  const cnpjOk=c=>/^[A-Z0-9]{12}\d{2}$/.test(String(c||''));
  const OPS=['inclusao','alteracao','exclusao'];
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, operacao, estab:{tpInsc:1|3|4, nrInsc, iniValid, fimValid?}, novaValidade?:{iniValid,fimValid?},
  //     dados?:{cnaePrep:'7 dígitos', cnpjResp?, aliqRat?:1|2|3, fap?:0.5..2, tpCaepf?:1|2|3, indSubstPatrObra?:1|2, aprendiz?:{nrProcJud?, entidades?:[cnpj]}, pcd?:{nrProcJud}}}
  function montaS1005(d={}){
    const erros=[],e=d.empregador||{},es=d.estab||{},x=d.dados;
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(!OPS.includes(d.operacao))erros.push('operacao: inclusao, alteracao ou exclusao');
    if(![1,3,4].includes(+es.tpInsc))erros.push('estab: tpInsc 1 (CNPJ), 3 (CAEPF) ou 4 (CNO)');
    const en=String(es.nrInsc==null?'':es.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!(+es.tpInsc===4?/^\d{12}$/.test(en):/^[A-Z0-9]{12}\d{2}$/.test(en)))erros.push('estab: nrInsc com 14 caracteres (CNPJ/CAEPF) ou 12 dígitos (CNO)');
    if(!perMes(es.iniValid))erros.push('estab: iniValid aaaa-mm');
    if(es.fimValid&&!perMes(es.fimValid))erros.push('estab: fimValid aaaa-mm');
    if(perMes(es.iniValid)&&perMes(es.fimValid)&&es.fimValid<es.iniValid)erros.push('estab: fimValid não pode ser anterior a iniValid');
    if(d.novaValidade){if(d.operacao!=='alteracao')erros.push('novaValidade só existe na alteração');else{if(!perMes(d.novaValidade.iniValid))erros.push('novaValidade: iniValid aaaa-mm');if(d.novaValidade.fimValid&&!perMes(d.novaValidade.fimValid))erros.push('novaValidade: fimValid aaaa-mm')}}
    if(d.operacao==='exclusao'){if(x)erros.push('exclusão não leva dados do estabelecimento')}
    else if(!x)erros.push('dados: informe os dados do estabelecimento (dadosEstab é obrigatório na inclusão e na alteração)');
    else{const p='dados: ';
      if(!/^\d{7}$/.test(String(x.cnaePrep||'')))erros.push(p+'cnaePrep: CNAE preponderante com 7 dígitos');
      if(x.cnpjResp&&!cnpjOk(x.cnpjResp))erros.push(p+'cnpjResp: 14 caracteres');
      if(x.aliqRat!=null&&x.aliqRat!==''&&![1,2,3].includes(+x.aliqRat))erros.push(p+'aliqRat: 1, 2 ou 3');
      if(x.fap!=null&&x.fap!==''&&!(+x.fap>=0.5&&+x.fap<=2))erros.push(p+'fap: entre 0,5 e 2 (até 4 casas)');
      if(x.tpCaepf!=null&&x.tpCaepf!==''&&![1,2,3].includes(+x.tpCaepf))erros.push(p+'tpCaepf: 1, 2 ou 3');
      if(x.indSubstPatrObra!=null&&x.indSubstPatrObra!==''&&![1,2].includes(+x.indSubstPatrObra))erros.push(p+'indSubstPatrObra: 1 ou 2');
      const A=x.aprendiz;if(A){if(A.nrProcJud&&String(A.nrProcJud).length!==20)erros.push(p+'aprendiz.nrProcJud: 20 caracteres');const en2=A.entidades||[];if(en2.length>99)erros.push(p+'no máximo 99 entidades educativas');en2.forEach((c,i)=>{if(!cnpjOk(c))erros.push(p+'entidade '+(i+1)+': CNPJ de 14 caracteres')})}
      if(x.pcd&&String(x.pcd.nrProcJud||'').length!==20)erros.push(p+'pcd.nrProcJud: 20 caracteres (obrigatório quando há informação de PCD)')}
    if(erros.length)return{ok:false,erros};
    const ideEstab={tpInsc:+es.tpInsc,nrInsc:en,iniValid:es.iniValid,...(es.fimValid?{fimValid:es.fimValid}:{})};
    let corpo;
    if(d.operacao==='exclusao')corpo={ideEstab};
    else{const aliq=(x.aliqRat!=null&&x.aliqRat!=='')||(x.fap!=null&&x.fap!=='');
      const A=x.aprendiz;
      const trab=(A||x.pcd)?{infoTrab:{...(A?{infoApr:{...(A.nrProcJud?{nrProcJud:String(A.nrProcJud)}:{}),...((A.entidades||[]).length?{infoEntEduc:A.entidades.map(c=>({nrInsc:String(c)}))}:{})}}:{}),...(x.pcd?{infoPCD:{nrProcJud:String(x.pcd.nrProcJud)}}:{})}}:{};
      corpo={ideEstab,dadosEstab:{cnaePrep:String(x.cnaePrep),...(x.cnpjResp?{cnpjResp:String(x.cnpjResp)}:{}),
        ...(aliq?{aliqGilrat:{...(x.aliqRat!=null&&x.aliqRat!==''?{aliqRat:+x.aliqRat}:{}),...(x.fap!=null&&x.fap!==''?{fap:(+x.fap).toFixed(4)}:{})}}:{}),
        ...(x.tpCaepf?{infoCaepf:{tpCaepf:+x.tpCaepf}}:{}),...(x.indSubstPatrObra?{infoObra:{indSubstPatrObra:+x.indSubstPatrObra}}:{}),...trab},
        ...(d.novaValidade?{novaValidade:{iniValid:d.novaValidade.iniValid,...(d.novaValidade.fimValid?{fimValid:d.novaValidade.fimValid}:{})}}:{})}}
    const ev={ideEvento:{tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},infoEstab:{[d.operacao]:corpo}};
    const xml='<eSocial>'+ser('evtTabEstab',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'Só é aceito depois do S-1000. O CNAE e a alíquota RAT/FAP são os do estabelecimento; a divergência da alíquota RAT em relação ao CNAE só é permitida com processo (S-1070), que este arquivo não monta. [CONFERIR COM O CONTADOR]'];
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1005};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
