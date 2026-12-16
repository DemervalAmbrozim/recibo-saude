// Aviso fixo do ENSAIO (S-16, 12/12/2026): estas telas guardam dados no navegador (CPF, salário, folha). Dado REAL só no sistema com login; aqui é proibido.
// Mostra a faixa "proibido dado real" em toda página de ensaio e oferece "Apagar os dados deste ensaio agora" (limpeza manual, sem perder nada que esteja no banco).
// A cifra em repouso (armazenamento-seguro.js) continua a proteção do disco; ela é ofertada na própria faixa. Nada aqui lê ou envia dado.
(function(g){
'use strict';
const CHAVES=['fichaEmpresaEnsaio:v1','sistemaFolha:v1','sistemaModulos:v1','sistemaEnsaio:v1','roteiroJunta:v1','vx-param','folhaEmpresaEnsaio:v1','cadastrosEnsaio:v1','precosRegularizacao:v1'];
// D-18 / S-16 (15/12/2026, decisão do Demerval): a cifra em repouso segue OPCIONAL no ensaio e no piloto, para não travar os testes. Esta é a CHAVE PRONTA para torná-la OBRIGATÓRIA:
// antes de entrar dado real de cliente, mude a linha abaixo para true; sem a proteção ligada, a página do ensaio fica coberta por um aviso que leva a Sistema (onde se liga a proteção com senha).
const CIFRA_OBRIGATORIA=false;
function bloqueiaPorCifra(flag,ativo,pagina){return !!flag&&!ativo&&!/sistema\.html(\?|#|$)/.test(String(pagina||''))}
function bloqueio(doc,flag,ativo,pagina){if(!doc||!bloqueiaPorCifra(flag,ativo,pagina)||doc.getElementById('bloqueio-cifra'))return null;
  const d=doc.createElement('div');d.id='bloqueio-cifra';d.setAttribute('role','alertdialog');
  d.style.cssText='position:fixed;inset:0;z-index:60;background:rgba(20,20,20,.94);color:#fff;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;padding:24px;text-align:center;font:600 18px/1.4 system-ui,sans-serif';
  const t=doc.createElement('p');t.textContent='Antes de continuar, ligue a proteção com senha dos dados deste navegador (Sistema › Cópia de segurança e proteção). Sem ela, o ensaio não abre.';
  const a=doc.createElement('a');a.href='sistema.html';a.textContent='Ir para Sistema e ligar a proteção';a.style.cssText='min-height:44px;padding:10px 16px;border-radius:8px;background:#fff;color:#7a1f1f;font-weight:700;text-decoration:none';
  d.appendChild(t);d.appendChild(a);(doc.body||doc.documentElement).appendChild(d);return d}
function apaga(LS,SS){let n=0;for(const k of CHAVES){try{if(LS.getItem(k)!==null){LS.removeItem(k);n++}}catch(e){console.warn('[aviso-ensaio]',e&&e.message)}}
  try{const ks=[];for(let i=0;i<SS.length;i++){const k=SS.key(i);if(k&&k.indexOf('lals:p:')===0)ks.push(k)}ks.forEach(k=>SS.removeItem(k))}catch(e){console.warn('[aviso-ensaio]',e&&e.message)}
  return n}
function faixa(doc,LS,SS){if(!doc||doc.getElementById('aviso-ensaio'))return null;
  const d=doc.createElement('div');d.id='aviso-ensaio';d.setAttribute('role','note');
  d.style.cssText='position:sticky;top:0;z-index:50;background:#7a1f1f;color:#fff;padding:8px 12px;font:600 14px/1.35 system-ui,sans-serif;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between';
  const t=doc.createElement('span');t.textContent='ENSAIO: é PROIBIDO digitar dado real (CPF, salário, nome de paciente ou de empregado de verdade). Aqui só dado de teste; o trabalho real é feito no sistema com login.';
  const b=doc.createElement('button');b.type='button';b.textContent='Apagar os dados deste ensaio agora';b.style.cssText='min-height:44px;padding:6px 12px;font-size:14px;border-radius:6px;border:0;background:#fff;color:#7a1f1f;font-weight:700;cursor:pointer';
  b.onclick=function(){const n=apaga(LS,SS);t.textContent=n?'Dados do ensaio apagados deste navegador ('+n+' conjunto(s)). Recarregue a página.':'Não havia dado de ensaio neste navegador.'};
  d.appendChild(t);d.appendChild(b);(doc.body||doc.documentElement).insertBefore(d,(doc.body||doc.documentElement).firstChild);return d}
g.AvisoEnsaio={CHAVES,apaga,faixa,CIFRA_OBRIGATORIA,bloqueiaPorCifra,bloqueio};
if(typeof document!=='undefined'&&typeof localStorage!=='undefined'){const liga=()=>{faixa(document,localStorage,sessionStorage);const AS=g.ArmazenamentoSeguro;bloqueio(document,CIFRA_OBRIGATORIA,!!(AS&&AS.ativo&&AS.ativo()),location.pathname)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga);else liga()}
if(typeof module!=='undefined')module.exports=g.AvisoEnsaio;
})(typeof window!=='undefined'?window:globalThis);
