// Prévia do evento S-1210 (pagamentos de rendimentos do trabalho), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtPgtos (referencias/esocial/arvores-xsd/evtPgtos.txt), lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre o pagamento comum de um beneficiário (infoPgto: folha mensal, 13º, rescisão CLT/TSVE) e o plano de saúde coletivo
// (infoIRComplem/planSaude, com dependentes). NÃO cobre: residente fiscal no exterior (paisResidExt/infoPgtoExt), períodos anteriores (perAnt), dependentes não cadastrados (infoDep), pensão alimentícia/previdência complementar/processos por código de receita (infoIRCR),
// laudo de moléstia grave (dtLaudo) e reembolso médico (infoReembMed). Quem tiver esses casos precisa do contador.
// O ideDmDev e o perRef têm de ser os do S-1200 (ou S-2299/S-2399) que originou o pagamento; este arquivo não consulta nada disso. [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const dataOk=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x||'')))return false;const [a,m,d]=String(x).split('-').map(Number),u=new Date(Date.UTC(a,m-1,d));return u.getUTCFullYear()===a&&u.getUTCMonth()===m-1&&u.getUTCDate()===d};
  const dec=v=>(Math.round((+v+Number.EPSILON)*100)/100).toFixed(2);
  const cpfOk=c=>{if(c.length!==11||/^(\d)\1+$/.test(c))return false;const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);const r=(s*10)%11;return r===10?0:r};return dv(9)===+c[9]&&dv(10)===+c[10]};
  const cnpjOk=c=>/^[A-Z0-9]{12}\d{2}$/.test(c);
  const perMes=x=>/^[2]\d{3}-(0[1-9]|1[0-2])$/.test(String(x||''));
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, perApur:'aaaa-mm', indGuia?:1, cpfBenef,
  //     pagamentos:[{dtPgto, tpPgto:1..5, perRef:'aaaa-mm'|'aaaa', ideDmDev, vrLiq}],
  //     planSaude?:[{cnpjOper, regANS?, vrSaudeTit, dependentes?:[{cpfDep, vrSaudeDep}]}], retif?:{nrRecibo}}
  function montaS1210(d={}){
    const erros=[],e=d.empregador||{},P=d.pagamentos,PS=d.planSaude||[];
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):dig(ni).length===11))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(!perMes(d.perApur))erros.push('perApur: mês de apuração aaaa-mm (S-1210 é só mensal)');
    if(d.indGuia!=null&&d.indGuia!==''&&+d.indGuia!==1)erros.push('indGuia: só o valor 1 existe no XSD');
    const cpf=dig(d.cpfBenef);if(!cpfOk(cpf))erros.push('cpfBenef: CPF inválido (11 dígitos com dígito verificador)');
    if(!Array.isArray(P)||!P.length)erros.push('informe ao menos 1 pagamento (infoPgto)');
    else{if(P.length>999)erros.push('no máximo 999 pagamentos por beneficiário');
      P.forEach((x,i)=>{const p='pagamento '+(i+1)+': ';
        if(!dataOk(x.dtPgto))erros.push(p+'dtPgto: data (aaaa-mm-dd)');
        else if(perMes(d.perApur)&&+x.tpPgto!==2&&+x.tpPgto!==3&&x.dtPgto.slice(0,7)!==d.perApur)erros.push(p+'dtPgto deve estar no período de apuração (leiaute, dtPgto)');
        if(![1,2,3,4,5].includes(+x.tpPgto))erros.push(p+'tpPgto: 1 (S-1200), 2 (S-2299), 3 (S-2399), 4 ou 5 (ver o leiaute)');
        if(!(perMes(x.perRef)||/^[2]\d{3}$/.test(String(x.perRef||''))))erros.push(p+'perRef: aaaa-mm (ou aaaa para o 13º)');
        if([2,3].includes(+x.tpPgto)&&!perMes(x.perRef))erros.push(p+'perRef com tpPgto 2 ou 3 é o mês/ano do desligamento (aaaa-mm)');
        const id=String(x.ideDmDev||'');if(!id||id.length>30||!/[^\s]/.test(id))erros.push(p+'ideDmDev: de 1 a 30 caracteres, o mesmo do S-1200/S-2299/S-2399');
        if(x.vrLiq==null||x.vrLiq===''||isNaN(+x.vrLiq)||+x.vrLiq<0)erros.push(p+'vrLiq: valor líquido, zero ou maior');
        else if(dec(x.vrLiq).replace('.','').length>14)erros.push(p+'vrLiq com mais de 14 posições')})}
    if(PS.length>99)erros.push('no máximo 99 planos de saúde');
    PS.forEach((x,i)=>{const p='planSaude '+(i+1)+': ';
      if(!cnpjOk(String(x.cnpjOper||'')))erros.push(p+'cnpjOper: CNPJ da operadora (14 caracteres)');
      if(x.regANS&&!/^\d{6}$/.test(String(x.regANS)))erros.push(p+'regANS: 6 dígitos');
      if(x.vrSaudeTit==null||isNaN(+x.vrSaudeTit)||+x.vrSaudeTit<0)erros.push(p+'vrSaudeTit (vira vlrSaudeTit no XML): valor do titular, zero ou maior');
      const dp=x.dependentes||[];if(dp.length>99)erros.push(p+'no máximo 99 dependentes');
      dp.forEach((y,j)=>{if(!cpfOk(dig(y.cpfDep)))erros.push(p+'dependente '+(j+1)+': CPF inválido');if(!(+y.vrSaudeDep>0))erros.push(p+'dependente '+(j+1)+': vrSaudeDep deve ser maior que zero')})});
    if(d.retif&&d.retif.nrRecibo&&!/^1\.\d\.\d{19}$/.test(String(d.retif.nrRecibo)))erros.push('nrRecibo da retificação: 23 caracteres no formato 1.x.nnnnnnnnnnnnnnnnnnn');
    if(erros.length)return{ok:false,erros};
    const R=d.retif&&d.retif.nrRecibo;
    const ev={ideEvento:{indRetif:R?2:1,...(R?{nrRecibo:String(d.retif.nrRecibo)}:{}),perApur:d.perApur,...(d.indGuia?{indGuia:1}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},
      ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},
      ideBenef:{cpfBenef:cpf,
        infoPgto:P.map(x=>({dtPgto:x.dtPgto,tpPgto:+x.tpPgto,perRef:String(x.perRef),ideDmDev:String(x.ideDmDev),vrLiq:dec(x.vrLiq)})),
        ...(PS.length?{infoIRComplem:{planSaude:PS.map(x=>({cnpjOper:String(x.cnpjOper),...(x.regANS?{regANS:String(x.regANS)}:{}),vlrSaudeTit:dec(x.vrSaudeTit),
          ...((x.dependentes||[]).length?{infoDepSau:x.dependentes.map(y=>({cpfDep:dig(y.cpfDep),vlrSaudeDep:dec(y.vrSaudeDep)}))}:{})}))}}:{})}};
    const xml='<eSocial>'+ser('evtPgtos',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-1210 só é aceito depois do S-1200 (ou S-2299/S-2399) do mesmo beneficiário: o ideDmDev e o perRef têm de ser os desse evento. [CONFERIR COM O CONTADOR]',
      'Mês já fechado com S-1299: reabrir com S-1298 antes de enviar este evento.'];
    if(PS.length)alertas.push('Plano de saúde: o leiaute exige o grupo planSaude quando alguma rubrica do pagamento tem codIncIRRF 67 ou 9067 no S-1010; confira as rubricas. [CONFERIR COM O CONTADOR]');
    else alertas.push('Sem planSaude: se a empresa desconta plano de saúde coletivo empresarial do empregado, o leiaute exige o grupo. [CONFERIR COM O CONTADOR]');
    const tot=P.reduce((s,x)=>s+ +x.vrLiq,0);alertas.push('Soma dos valores líquidos informados: '+dec(tot).replace('.',',')+' (deve fechar com o líquido da folha).');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1210};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
