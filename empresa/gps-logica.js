// GPS Multi-Empresa (Bloco 2, 15/12/2026): lógica PURA da tela (sem DOM, sem rede), para testar em Node. Quem decide o que é pendente e o que bloqueia é o BANCO (pj_gps_carteira, 232);
// aqui só se monta o destino de cada etapa, o texto e o mês padrão. Nada é calculado de contabilidade.
(function(g){
'use strict';
// etapa do registro (tela_pag|tela_chave) -> página de módulo e item (ids de app/empresa/modulo.js). Só para telas que NÃO são o livro.
var MODULO_DE={'telas.html|cna':'fiscal-modulo.html#cnae','folha-empresa.html|passo-4':'folha-modulo.html#calcular'};
var ROTULO_MODULO={escritorio:'Escritório',fiscal:'Fiscal',folha:'Folha',contabil:'Contábil'};
var ROTULO_ESTADO={pendente:'Pendente',aberta:'Em andamento',pausada:'Pausada',pulada:'Pulada',concluida:'Concluída',dispensada_auto:'Não se aplica'};
function pad(n){return (n<10?'0':'')+n}
// mês padrão = o MÊS ANTERIOR (a contabilidade fecha o mês que passou); hoje no formato AAAA-MM-DD
function mesPadrao(hoje){var m=/^(\d{4})-(\d{2})-\d{2}$/.exec(String(hoje||''));if(!m)return null;var a=+m[1],me=+m[2]-1;if(me<1){me=12;a--}return a+'-'+pad(me)+'-01'}
function mesValido(s){var m=/^(\d{4})-(\d{2})-01$/.exec(String(s||''));return !!m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=2000&&+m[1]<=2100}
function mesMenos(s,n){var m=/^(\d{4})-(\d{2})-01$/.exec(String(s||''));if(!m)return null;var t=(+m[1])*12+(+m[2]-1)-n;return Math.floor(t/12)+'-'+pad(t%12+1)+'-01'}
var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,CHAVE=/^[a-z0-9-]{2,40}$/;
// destino da etapa para uma empresa; null se algo vier fora do formato (nunca monta link com dado estranho)
function destino(emp,pag,chave){
  if(!UUID.test(String(emp||''))||!CHAVE.test(String(chave||'')))return null;
  if(pag==='livro.html')return 'livro.html?emp='+encodeURIComponent(emp)+'&aba='+encodeURIComponent(chave);
  return MODULO_DE[pag+'|'+chave]||null}
function resumo(l){var b=+l.bloqueantes||0,p=+l.pendentes||0;
  if(!p&&!b)return {nivel:'ok',texto:'Em dia neste mês'};
  return {nivel:b?'bloqueio':'pendente',texto:(b?b+(b===1?' bloqueio':' bloqueios')+' · ':'')+p+(p===1?' pendência':' pendências')}}
function proximo(l){if(!l||!l.etapa)return null;return {modulo:ROTULO_MODULO[l.modulo]||l.modulo,titulo:String(l.titulo||''),estado:ROTULO_ESTADO[l.estado]||String(l.estado||''),detalhe:l.detalhe&&l.detalhe!=='-'?String(l.detalhe):'',critica:!!l.critica}}
g.GpsLogica={mesPadrao:mesPadrao,mesValido:mesValido,mesMenos:mesMenos,destino:destino,resumo:resumo,proximo:proximo,MODULO_DE:MODULO_DE};
if(typeof module!=='undefined'&&module.exports)module.exports=g.GpsLogica;
})(typeof window!=='undefined'?window:globalThis);
