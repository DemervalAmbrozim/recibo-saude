// S-23 (12/12/2026): cruza a folha dos 12 meses do histórico digitado com a folha realmente PAGA (pj_folha_remuneracao_fator_r, 086).
// Função pura: sem DOM e sem banco. Quem chama busca o histórico (pj_rbt12_historico) e a folha paga por mês e entrega aqui.
// Não escolhe o anexo pelo contador: só mostra a diferença e se ela MUDARIA o anexo (limiar 28%, LC 123/2006, art. 18 § 5º-J [conferir com o contador]).
(function(G){
const cent=x=>Math.round((+x||0)*100);
function comparaFatorR(o){
  o=o||{};const lim=o.limiar>0?+o.limiar:0.28,rbt=+o.rbt12||0,hist=cent(o.fs12Historico),mensal=Array.isArray(o.mensal)?o.mensal:[];
  if(!(rbt>0))return {ok:false,aviso:'Sem RBT12: não há como calcular o Fator R.'};
  const paga=mensal.reduce((s,m)=>s+cent(m.remuneracao),0),meses=mensal.filter(m=>cent(m.remuneracao)>0).length;
  const fh=Math.round(hist/100/rbt*1e6)/1e6,fp=Math.round(paga/100/rbt*1e6)/1e6;
  const ah=hist>=lim*rbt*100-1e-6?'III':'V',ap=paga>=lim*rbt*100-1e-6?'III':'V'; // compara sem arredondar o fator (27,99996% é V)
  if(!meses)return {ok:true,temFolhaPaga:false,folhaHistorico:hist/100,fatorHistorico:fh,anexoHistorico:ah,aviso:'Nenhuma folha paga registrada nos 12 meses: o Fator R usa só o histórico digitado. Confirme com o contador antes de gravar.'};
  const dif=paga-hist,div=Math.abs(dif)>=100;
  let aviso='';
  if(div){aviso='A folha paga dos 12 meses ('+(paga/100).toFixed(2).replace('.',',')+') difere do histórico digitado ('+(hist/100).toFixed(2).replace('.',',')+') em '+(Math.abs(dif)/100).toFixed(2).replace('.',',')+'. Fator R: '+(fp*100).toFixed(2).replace('.',',')+'% pela folha paga contra '+(fh*100).toFixed(2).replace('.',',')+'% pelo histórico.'; // verificar-rapido: ok (centavos inteiros / texto de tela)
    if(ah!==ap)aviso+=' ATENÇÃO: muda o anexo, de '+ah+' (histórico) para '+ap+' (folha paga).'}
  if(meses<12)aviso+=(aviso?' ':'')+'A folha paga existe em '+meses+' dos 12 meses; os demais podem estar só no histórico.';
  return {ok:true,temFolhaPaga:true,folhaPaga:paga/100,folhaHistorico:hist/100,diferenca:dif/100,divergente:div,fatorHistorico:fh,fatorPaga:fp,anexoHistorico:ah,anexoPaga:ap,mudaAnexo:ah!==ap,mesesComFolha:meses,aviso};
}
// S-24: RBT12 com menos de 12 meses de dado só vale com a confirmação de que o contador conferiu (empresa nova proporcionaliza; histórico faltando subestima o DAS).
function avaliaMesesRbt(o){o=o||{};const m=o.mesesComDado,e=o.mesesEsperados>0?+o.mesesEsperados:12;
  if(m===null||m===undefined||isNaN(+m))return {conhecido:false,bloqueia:false,aviso:'RBT12 informado à mão: confira com o contador que cobre os 12 meses.'};
  if(+m>=e)return {conhecido:true,bloqueia:false,aviso:''};
  return {conhecido:true,bloqueia:true,faltam:e-m,aviso:'O RBT12 tem dado de só '+m+' de '+e+' meses: faltam '+(e-m)+'. Sem os 12 meses o DAS pode sair menor que o real (ou a empresa é nova e o contador proporcionaliza). Para gravar, marque que o contador conferiu.'};}
const api={comparaFatorR,avaliaMesesRbt};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')Object.assign(window,api);
})(typeof window!=='undefined'?window:globalThis);
