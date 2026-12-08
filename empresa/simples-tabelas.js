// Anexos I a V da LC 123/2006 na redação da LC 155/2016 (vigência 01/01/2018), faixas e partilha.
// Fonte lida em 01/12/2026: planalto.gov.br/ccivil_03/leis/lcp/lcp155.htm. Os Anexos III e V já tinham sido conferidos em 28/10. Partilha de 2027 em diante (CBS/IBS) NÃO está aqui.
(function(g){
const F=[180e3,360e3,720e3,1.8e6,3.6e6,4.8e6];
const t=(al,pd)=>F.map((x,i)=>[x,al[i]/100,pd[i]]);
const A={
 I:{nome:'Comércio',tab:t([4,7.3,9.5,10.7,14.3,19],[0,5940,13860,22500,87300,378000]),cols:['IRPJ','CSLL','Cofins','PIS','CPP','ICMS'],
   part:[[5.5,3.5,12.74,2.76,41.5,34],[5.5,3.5,12.74,2.76,41.5,34],[5.5,3.5,12.74,2.76,42,33.5],[5.5,3.5,12.74,2.76,42,33.5],[5.5,3.5,12.74,2.76,42,33.5],[13.5,10,28.27,6.13,42.1,0]]},
 II:{nome:'Indústria',tab:t([4.5,7.8,10,11.2,14.7,30],[0,5940,13860,22500,85500,720000]),cols:['IRPJ','CSLL','Cofins','PIS','CPP','IPI','ICMS'],
   part:[0,1,2,3,4].map(()=>[5.5,3.5,11.51,2.49,37.5,7.5,32]).concat([[8.5,7.5,20.96,4.54,23.5,35,0]])},
 III:{nome:'Serviços (Anexo III)',tab:t([6,11.2,13.5,16,21,33],[0,9360,17640,35640,125640,648000]),cols:['IRPJ','CSLL','Cofins','PIS','CPP','ISS'],
   part:[[4,3.5,12.82,2.78,43.4,33.5],[4,3.5,14.05,3.05,43.4,32],[4,3.5,13.64,2.96,43.4,32.5],[4,3.5,13.64,2.96,43.4,32.5],[4,3.5,12.82,2.78,43.4,33.5],[35,15,16.03,3.47,30.5,0]],
   // 5ª faixa: ISS no máximo 5%; o que passa vai para os federais nestas proporções
   teto:{faixa:4,mult:[6.02,5.26,19.28,4.18,65.26]}},
 IV:{nome:'Serviços (Anexo IV, INSS patronal fora do DAS)',tab:t([4.5,9,10.2,14,22,33],[0,8100,12420,39780,183780,828000]),cols:['IRPJ','CSLL','Cofins','PIS','ISS'],
   part:[[18.8,15.2,17.67,3.83,44.5],[19.8,15.2,20.55,4.45,40],[20.8,15.2,19.73,4.27,40],[17.8,19.2,18.9,4.1,40],[18.8,19.2,18.08,3.92,40],[53.5,21.5,20.55,4.45,0]],
   teto:{faixa:4,mult:[31.33,32,30.13,6.54]}},
 V:{nome:'Serviços (Anexo V)',tab:t([15.5,18,19.5,20.5,23,30.5],[0,4500,9900,17100,62100,540000]),cols:['IRPJ','CSLL','Cofins','PIS','CPP','ISS'],
   part:[[25,15,14.1,3.05,28.85,14],[23,15,14.1,3.05,27.85,17],[24,15,14.92,3.23,23.85,19],[21,15,15.74,3.41,23.85,21],[23,12.5,14.1,3.05,23.85,23.5],[35,15.5,16.44,3.56,29.5,0]]}};
// alíquota efetiva e partilha (em fração da receita) para um anexo
function simples(anexo,rbt12,issRetido){const a=A[anexo],i=Math.max(0,a.tab.findIndex(x=>rbt12<=x[0])),f=rbt12>a.tab[5][0]?5:i,[,nom,pd]=a.tab[f],ef=rbt12>0?Math.max(0,(rbt12*nom-pd)/rbt12):a.tab[0][1];
  let q=a.part[f].map(p=>ef*p/100),teto=false;const iss=a.cols.indexOf('ISS');
  if(a.teto&&f===a.teto.faixa&&q[iss]>.05){teto=true;q=a.teto.mult.map(m=>(ef-.05)*m/100).concat(.05)}
  const part=Object.fromEntries(a.cols.map((c,k)=>[c,q[k]]));let retido=0;if(issRetido&&part.ISS>0){retido=part.ISS;part.ISS=0}
  return {anexo,faixa:f+1,nominal:nom,deduzir:pd,efetiva:ef,aplicada:ef-retido,issRetidoAliq:retido,part,tetoISS:teto}}
const api={ANEXOS:A,simples};
if(typeof module!=='undefined')module.exports=api;else Object.assign(g,{SIMPLES_ANEXOS:A,calcSimples:simples});
})(typeof window!=='undefined'?window:globalThis);
