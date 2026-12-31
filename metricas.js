/* Métricas do negócio no painel da equipe (8a da Onda 2, 30/12/2026; plano projeto/PLANO-ONDA-2-PRODUTO-2026-12-30.md).
   Função pura: recebe as cobranças e as profissionais e devolve pagantes, MRR, churn, LTV e CAC do ÚLTIMO MÊS FECHADO. Sem rede, sem gravar.
   Definições (também mostradas no painel):
   - Pagante no mês M: profissional com cobrança PAGA que cobre M. Mensal cobre o mês do vencimento; anual (ciclo da profissional) cobre 12 meses a partir do vencimento.
   - MRR: soma do valor mensal dos pagantes (anual = valor ÷ 12). ARPA = MRR ÷ pagantes.
   - Novos em M: pagantes em M sem nenhum mês pagante antes. Perdidos em M: pagantes em M-1 que não são pagantes em M. Churn de M = perdidos ÷ pagantes de M-1.
   - Churn dos 3 últimos meses: perdidos somados ÷ bases somadas. LTV = ARPA ÷ churn dos 3 meses (só com 3 meses de base e pelo menos 1 cancelamento).
   - CAC = gasto de aquisição do mês ÷ novos do mês (só com gasto informado e novos > 0). Nunca zero inventado: sem dado vira null + motivo.
   Cobrança de ensaio (asaas_id "ensaio-...") e status diferente de "paga" não contam. Limitação: o ciclo anual vem do cadastro atual da profissional. */
function metricasNegocio(o){
  const X=o&&typeof o==='object'?o:{},cobs=(Array.isArray(X.cobrancas)?X.cobrancas:[]).filter(c=>c&&c.status==='paga'&&c.vencimento&&!/^ensaio/i.test(String(c.asaas_id||''))),
    profs=new Map((Array.isArray(X.profs)?X.profs:[]).map(p=>[p.id,p])),hoje=String(X.hoje||new Date().toISOString().slice(0,10)),gastos=X.gastos||{};
  if(!cobs.length)return {vazio:true,motivo:'Ainda não há cobrança paga (os ensaios não contam).'};
  const mes=d=>String(d).slice(0,7),soma=(m,k)=>{const [a,b]=m.split('-').map(Number),t=a*12+(b-1)+k;return `${Math.floor(t/12)}-${String(t%12+1).padStart(2,'0')}`};
  const cobre={}; // profissional -> mês -> valor mensal
  [...cobs].sort((a,b)=>a.vencimento<b.vencimento?-1:a.vencimento>b.vencimento?1:0).forEach(c=>{
    const p=profs.get(c.profissional_id),n=p&&p.ciclo==='anual'?12:1,ini=mes(c.vencimento),v=+c.valor/n;cobre[c.profissional_id]=cobre[c.profissional_id]||{};
    for(let k=0;k<n;k++)cobre[c.profissional_id][soma(ini,k)]=v});
  const primeiro=cobs.map(c=>mes(c.vencimento)).sort()[0],ref=soma(mes(hoje),-1);
  if(ref<primeiro)return {vazio:true,motivo:'Ainda não há mês fechado com cobrança paga.'};
  const r2=x=>Math.round(x*100)/100,ids=Object.keys(cobre),pagM=m=>ids.filter(i=>cobre[i][m]!=null),
    visto=(i,m)=>Object.keys(cobre[i]).some(k=>k<m);
  const stat=m=>{const ant=soma(m,-1),pg=pagM(m),base=pagM(ant),mrr=pg.reduce((s,i)=>s+cobre[i][m],0),
      novos=pg.filter(i=>!visto(i,m)).length,perdidos=base.filter(i=>cobre[i][m]==null).length;
    return {mes:m,pagantes:pg.length,mrr:r2(mrr),novos,perdidos,base:base.length}};
  const serie=[];for(let m=primeiro;m<=ref;m=soma(m,1))serie.push(stat(m));
  const u=serie[serie.length-1],motivos={},ult3=serie.slice(-3);
  const arpa=u.pagantes?r2(u.mrr/u.pagantes):null,churn=u.base>0?u.perdidos/u.base:null;
  const mesesComBase=serie.filter(s=>s.base>0).length,baseSoma=ult3.reduce((s,x)=>s+x.base,0),perSoma=ult3.reduce((s,x)=>s+x.perdidos,0),churn3=baseSoma>0?perSoma/baseSoma:null;
  let ltv=null;
  if(mesesComBase<3)motivos.ltv='Precisa de pelo menos 3 meses com base de pagantes (hoje: '+mesesComBase+').';
  else if(!churn3)motivos.ltv='Sem nenhum cancelamento nos últimos 3 meses: o LTV ainda não pode ser calculado (seria infinito).';
  else if(arpa==null)motivos.ltv='Sem pagantes no mês.';
  else ltv=r2(arpa/churn3);
  let cac=null;const g=gastos[u.mes];
  if(g==null)motivos.cac='Sem gasto de aquisição informado para '+u.mes+'.';
  else if(!u.novos)motivos.cac='Nenhum pagante novo em '+u.mes+'.';
  else cac=r2(+g/u.novos);
  return {vazio:false,mes:u.mes,pagantes:u.pagantes,mrr:u.mrr,arpa,novos:u.novos,perdidos:u.perdidos,churn,churn3,ltv,cac,motivos,serie:serie.map(s=>({mes:s.mes,pagantes:s.pagantes,mrr:s.mrr}))};
}
if(typeof window!=='undefined')window.metricasNegocio=metricasNegocio;
if(typeof module!=='undefined')module.exports={metricasNegocio};
