// Prévia do evento S-3000 (exclusão de eventos), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtExclusao, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Exclui um evento já aceito, pelo número do recibo.
// Regras do leiaute: ideTrabalhador é obrigatório para eventos de trabalhador (S-2190 a S-2420, S-8200, S-8299 e S-1200 a S-1210); ideFolhaPagto é obrigatório e exclusivo para S-1200, S-1202, S-1207, S-1280 e S-1300.
// NÃO se exclui S-1000, S-1298, S-1299 nem S-3000 (não se desfazem assim; ver o manual). [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const PERIODICOS_FOLHA=['S-1200','S-1202','S-1207','S-1280','S-1300'];
  const NAO_EXCLUI=['S-1000','S-1298','S-1299','S-3000'];
  const comTrab=t=>{if(/^S-1(20\d|21\d)$/.test(t))return true;const m=/^S-(\d{4})$/.exec(t);if(!m)return false;const n=+m[1];return(n>=2190&&n<=2420)||n===8200||n===8299};
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, tpEvento:'S-1200', nrRecEvt:'1.1.nnnnnnnnnnnnnnnnnnn', cpfTrab?, ideFolhaPagto?:{indApuracao?:1|2, perApur}}
  function montaS3000(d={}){
    const erros=[],e=d.empregador||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    const tp=String(d.tpEvento||'');
    if(!/^S-\d{4}$/.test(tp))erros.push('tpEvento: 6 caracteres, ex.: S-1200, S-2200');
    else if(NAO_EXCLUI.includes(tp))erros.push(tp+' não se exclui com S-3000');
    if(!/^1\.\d\.\d{19}$/.test(String(d.nrRecEvt||'')))erros.push('nrRecEvt: recibo do evento a excluir, 23 caracteres (1.x.nnnnnnnnnnnnnnnnnnn)');
    const cpf=dig(d.cpfTrab),F=d.ideFolhaPagto;
    if(/^S-\d{4}$/.test(tp)){
      if(comTrab(tp)&&cpf.length!==11)erros.push('cpfTrab é obrigatório para '+tp+' (evento de trabalhador): 11 dígitos');
      if(!comTrab(tp)&&d.cpfTrab)erros.push('cpfTrab não se informa para '+tp);
      if(PERIODICOS_FOLHA.includes(tp)&&!F)erros.push('ideFolhaPagto é obrigatório para '+tp+' (período de apuração do evento excluído)');
      if(!PERIODICOS_FOLHA.includes(tp)&&F)erros.push('ideFolhaPagto só se informa para '+PERIODICOS_FOLHA.join(', '))}
    if(F){if(F.indApuracao!=null&&F.indApuracao!==''&&![1,2].includes(+F.indApuracao))erros.push('ideFolhaPagto: indApuracao 1 ou 2');
      const p=String(F.perApur||'');if(!/^[2]\d{3}(-(0[1-9]|1[0-2]))?$/.test(p))erros.push('ideFolhaPagto: perApur aaaa-mm (ou aaaa só com indApuracao 2)');
      else if(/^\d{4}$/.test(p)&&+F.indApuracao!==2)erros.push('ideFolhaPagto: perApur só com o ano exige indApuracao 2')}
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},
      infoExclusao:{tpEvento:tp,nrRecEvt:String(d.nrRecEvt),...(cpf?{ideTrabalhador:{cpfTrab:cpf}}:{}),...(F?{ideFolhaPagto:{...(F.indApuracao?{indApuracao:+F.indApuracao}:{}),perApur:String(F.perApur)}}:{})}};
    const xml='<eSocial>'+ser('evtExclusao',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O recibo tem de ser do mesmo tipo de evento e o evento não pode já estar excluído ou retificado; o CPF tem de ser o do evento excluído. [CONFERIR COM O CONTADOR]',
      'Excluir não substitui: se o evento certo ainda precisa existir, enviar de novo depois da exclusão.'];
    if(PERIODICOS_FOLHA.includes(tp)||/^S-12/.test(tp))alertas.push('Evento periódico: se o mês já foi fechado (S-1299), reabrir com S-1298 antes de excluir.');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS3000};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
