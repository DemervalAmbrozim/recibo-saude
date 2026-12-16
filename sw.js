// 19/11/2026 v57: páginas (navegação) sempre revalidam na rede; o GitHub Pages guarda 10 min e o celular da Fernanda mostrou a raiz antiga depois da troca.
// App instalável: guarda a casca do app para abrir rápido; os dados vêm sempre do banco (rede primeiro).
// 8h (sem internet): a biblioteca do banco vem de fora (jsdelivr) e também fica guardada, senão o app não abre sem rede
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';
const C='rs-v103', CASCA=[LIB,'acesso.js','shared/dinheiro.js','fonts/InstrumentSans-latin-variable.woff2','lancar.html','lancar.js','procuracao.html','procuracao.js','csv-seguro.js','instalar.js','importar.js','colar-pedido.js','convenio.js','entrar.html','entrar.js','regras.js','plano.js','config.js','icone-saude-192.png','profissional.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CASCA)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||(u.origin!==location.origin&&e.request.url!==LIB))return;
  const sensivel=/[?&](code|tok|token|token_hash|access_token|refresh_token|id_token|provider_token|apikey)=/i.test(u.search);
  e.respondWith(fetch(e.request,e.request.mode==='navigate'?{cache:'no-cache'}:undefined).then(r=>{if(r&&r.ok&&!sensivel){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})   /* 04/12: nunca guarda erro (404/500) nem URL com token/OAuth no cache */.catch(()=>sensivel?Response.error():caches.match(e.request,{ignoreSearch:true})))});
