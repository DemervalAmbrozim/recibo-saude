// Prévia do evento S-1299 (fechamento dos eventos periódicos), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtFechaEvPer, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). O S-1299 é mensal mesmo sem movimento (as cinco respostas saem N).
// NÃO cobre: indExcApur1250 (só para períodos antes de 2021-07, produção rural). O S-1299 não se retifica (para mexer no mês, reabrir com S-1298).
// As respostas S/N têm de bater com os eventos realmente enviados no período (S-1200/S-1210 = evtRemun/evtPgtos; S-1260; S-1270; S-1280): este arquivo não consulta a fila. [CONFERIR COM O CONTADOR]
(function(){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const sn=b=>b===true?'S':b===false?'N':null;
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, indApuracao:1|2, perApur:'aaaa-mm'|'aaaa', indGuia?:1, classTrib?, evtRemun, evtPgtos, evtComProd, evtContratAvNP, evtInfoComplPer (todos true|false), transDCTFWeb?:true, naoValid?:true|false}
  function montaS1299(d={}){
    const erros=[],e=d.empregador||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(![1,2].includes(+d.indApuracao))erros.push('indApuracao: 1 (mensal) ou 2 (anual, 13º)');
    const per=String(d.perApur||'');
    if(+d.indApuracao===1&&!/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(per))erros.push('perApur: aaaa-mm quando a apuração é mensal');
    if(+d.indApuracao===2&&!/^[2]\d{3}$/.test(per))erros.push('perApur: aaaa quando a apuração é anual (indApuracao 2)');
    if(d.indGuia!=null&&d.indGuia!==''&&+d.indGuia!==1)erros.push('indGuia: só o valor 1 existe no XSD');
    for(const k of['evtRemun','evtPgtos','evtComProd','evtContratAvNP','evtInfoComplPer'])if(sn(d[k])===null)erros.push(k+': informe true (S) ou false (N)');
    if(d.transDCTFWeb!=null&&d.transDCTFWeb!==true&&d.transDCTFWeb!==false)erros.push('transDCTFWeb: true (S) ou omitido');
    if(d.naoValid!=null&&d.naoValid!==true&&d.naoValid!==false)erros.push('naoValid: true (S) ou false (N)');
    const ate2110=/^\d{4}-\d{2}$/.test(per)&&per<'2021-10';
    if(d.transDCTFWeb===true&&ate2110)erros.push('transDCTFWeb não se informa para perApur anterior a 2021-10 (leiaute)');
    if(/^\d{4}-\d{2}$/.test(per)&&per>='2021-10'&&d.transDCTFWeb!==true&&(d.indGuia||String(d.classTrib||'')==='04'))erros.push('transDCTFWeb é obrigatório (true) para perApur desde 2021-10 quando há indGuia ou a classificação tributária (S-1000) é 04');
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{indApuracao:+d.indApuracao,perApur:per,...(d.indGuia?{indGuia:1}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},
      infoFech:{evtRemun:sn(d.evtRemun),evtPgtos:sn(d.evtPgtos),evtComProd:sn(d.evtComProd),evtContratAvNP:sn(d.evtContratAvNP),evtInfoComplPer:sn(d.evtInfoComplPer),
        ...(d.transDCTFWeb===true?{transDCTFWeb:'S'}:{}),...(d.naoValid!=null?{naoValid:sn(d.naoValid)}:{})}};
    const xml='<eSocial>'+ser('evtFechaEvPer',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'Só enviar depois que S-1200 e S-1210 do período estiverem aceitos; as respostas S/N têm de bater com o que foi enviado. [CONFERIR COM O CONTADOR]',
      'O S-1299 não se retifica: para alterar o mês depois de fechado, enviar o S-1298 (reabertura).'];
    if(![d.evtRemun,d.evtPgtos,d.evtComProd,d.evtContratAvNP,d.evtInfoComplPer].some(x=>x===true))alertas.push('Fechamento sem movimento (todas as respostas N): vale quando a empresa realmente não teve remuneração nem pagamento no período.');
    if(d.evtRemun===true&&d.evtPgtos===false)alertas.push('Há remuneração (S-1200) e nenhum pagamento (S-1210): confira se não faltou enviar os pagamentos.');
    if(d.evtRemun===false&&d.evtPgtos===true)alertas.push('Há pagamento (S-1210) e nenhuma remuneração (S-1200) no período: confira.');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1299};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
