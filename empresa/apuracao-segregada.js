// Apuração do Simples SEGREGADA por anexo (05/12/2026), a partir da receita que o banco devolve em pj_receita_segregada (por anexo e marcas da nota).
// Função pura, sem DOM e sem banco: quem chama busca as taxas (pj_simples_aliquota_efetiva e pj_simples_partilha_efetiva, que já respeitam a vigência 2026 e 2027+) e entrega aqui.
// Regra aplicada (mesma de mod-fiscal.js, que o contador já usa): alíquota EFETIVA do anexo pela RBT12 total; cada tributo = receita x parcela efetiva do tributo (arredondado por tributo, centavos);
// ISS retido pelo tomador ou ISS fixo: a parcela do ISS sai do DAS (LC 123/2006, art. 18, § 4º-A e §§ 18 a 22 [conferir com o contador]).
// NÃO tratados (a parcela do tributo NÃO é excluída automaticamente; sai aviso [conferir]): ICMS por substituição tributária, monofásico (PIS/Cofins) e exportação.
(function(g){
'use strict';
const d2=x=>Math.round((+x+(x<0?-1e-9:1e-9))*100)/100;
// linhas: [{anexo, sujeito_fator_r, iss_retido, iss_fixo, icms_st, monofasico, exportacao, valor}] (reais)
// taxas: {I:{aliquotaEfetiva, faixa, vigencia, part:{IRPJ:0.0012,...}}, ...} um por anexo presente nas linhas
function apuracaoSegregada(linhas,taxas,opc){
  const o=opc||{},avisos=[],grupos={};
  (linhas||[]).forEach(l=>{const v=+l.valor;if(!v)return;
    const sem=!!(l.iss_retido||l.iss_fixo),k=l.anexo+'|'+(sem?1:0),gr=grupos[k]||(grupos[k]={anexo:l.anexo,semIss:sem,receita:0,fatorR:false});
    gr.receita=d2(gr.receita+v);if(l.sujeito_fator_r)gr.fatorR=true;
    if(l.icms_st)avisos.push('R$ '+d2(v).toFixed(2).replace('.',',')+' no Anexo '+l.anexo+' marcados como ICMS por substituição tributária: a parcela do ICMS NÃO foi excluída do DAS [conferir com o contador].');
    if(l.monofasico)avisos.push('R$ '+d2(v).toFixed(2).replace('.',',')+' no Anexo '+l.anexo+' marcados como monofásico: as parcelas de PIS e Cofins NÃO foram excluídas do DAS [conferir com o contador].');
    if(l.exportacao)avisos.push('R$ '+d2(v).toFixed(2).replace('.',',')+' no Anexo '+l.anexo+' marcados como exportação: as parcelas dos tributos não devidos NÃO foram excluídas do DAS [conferir com o contador].')});
  const segmentos=[],tributos={},erros=[];let receita=0,das=0;
  Object.values(grupos).sort((a,b)=>a.anexo<b.anexo?-1:a.anexo>b.anexo?1:a.semIss-b.semIss).forEach(gr=>{
    const t=(taxas||{})[gr.anexo];if(!t||!(t.aliquotaEfetiva>=0)||!t.part){erros.push('Sem alíquota do Anexo '+gr.anexo+' para a receita informada.');return}
    if(gr.receita<0)avisos.push('Anexo '+gr.anexo+': as devoluções superam a receita do mês ('+gr.receita.toFixed(2).replace('.',',')+'); o DAS do grupo fica negativo, confira.');
    const part={...t.part};let issFora=0;if(gr.semIss&&part.ISS>0){issFora=part.ISS;part.ISS=0}
    const vals={};let tot=0;Object.entries(part).forEach(([k,q])=>{const x=d2(gr.receita*q);vals[k]=x;tot=d2(tot+x);tributos[k]=d2((tributos[k]||0)+x)});
    segmentos.push({anexo:gr.anexo,semIss:gr.semIss,fatorR:gr.fatorR,receita:gr.receita,faixa:t.faixa,vigencia:t.vigencia,aliquotaEfetiva:t.aliquotaEfetiva,aliquotaAplicada:t.aliquotaEfetiva-issFora,valores:vals,das:tot});
    receita=d2(receita+gr.receita);das=d2(das+tot)});
  // Fator R: a nota foi lançada no anexo escolhido; se o fator do período aponta o outro, avisa (não troca sozinho)
  if(o.fatorR!=null&&segmentos.some(s=>s.fatorR)){const dev=o.fatorR>=0.28?'III':'V';segmentos.filter(s=>s.fatorR&&s.anexo!==dev).forEach(s=>avisos.push('Fator R de '+(o.fatorR*100).toFixed(2).replace('.',',')+'%: o anexo do período seria o '+dev+', mas há R$ '+s.receita.toFixed(2).replace('.',',')+' lançados no Anexo '+s.anexo+'. Confira as notas.'))}
  const principal=segmentos.slice().sort((a,b)=>b.receita-a.receita)[0]||null;
  return {erros,avisos:[...new Set(avisos)],segmentos,receita,das,tributos,aliquotaEfetiva:receita>0?das/receita:0,anexoPrincipal:principal&&principal.anexo,faixaPrincipal:principal&&principal.faixa,vigenciaPrincipal:principal&&principal.vigencia,segregada:segmentos.length>1||segmentos.some(s=>s.semIss)}}
const api={apuracaoSegregada};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')Object.assign(window,api);
})(typeof window!=='undefined'?window:globalThis);
