// Prévia do evento S-1298 (reabertura dos eventos periódicos), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtReabreEvPer, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Só reabre período que já foi fechado com S-1299 aceito (a fila confere isso em esocial-fila.js).
// Depois de corrigir S-1200/S-1210, é preciso enviar um novo S-1299 do mesmo período.
(function(){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, indApuracao:1|2, perApur:'aaaa-mm'|'aaaa', indGuia?:1}
  function montaS1298(d={}){
    const erros=[],e=d.empregador||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(![1,2].includes(+d.indApuracao))erros.push('indApuracao: 1 (mensal) ou 2 (anual, 13º)');
    const per=String(d.perApur||'');
    if(+d.indApuracao===1&&!/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(per))erros.push('perApur: aaaa-mm quando a apuração é mensal');
    if(+d.indApuracao===2&&!/^[2]\d{3}$/.test(per))erros.push('perApur: aaaa quando a apuração é anual (indApuracao 2)');
    if(d.indGuia!=null&&d.indGuia!==''&&+d.indGuia!==1)erros.push('indGuia: só o valor 1 existe no XSD');
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{indApuracao:+d.indApuracao,perApur:per,...(d.indGuia?{indGuia:1}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni}};
    const xml='<eSocial>'+ser('evtReabreEvPer',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'Só se reabre período fechado (S-1299 aceito). Depois de corrigir os eventos, enviar novo S-1299 do mesmo período. [CONFERIR COM O CONTADOR]'];
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1298};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
