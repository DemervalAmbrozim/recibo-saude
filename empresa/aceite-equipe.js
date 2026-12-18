// Aceite dos termos pela EQUIPE e pelos contadores (Sprint 01, 12/12/2026). Grava pela migração 184 (pj_aceite_registrar), só acrescenta, nunca altera.
// Versão do texto: a mesma do cadastro da empresa (entrar.js), definida pelo Demerval em 12/12/2026 ("usa o empresa-r2-2026-12-09").
// Roda em cada página que fala com o servidor (dentro de moldura o aviso cobre só a moldura). Não escreve texto jurídico novo: só aponta para os Termos e a Política que já existem. Não bloqueia por falha técnica: se o servidor não responder, a tela segue.
(function(){
'use strict';
var VERSAO='v1.9-2026-12-18';   // 13/12/2026 (Lote 15): a mesma versão do cadastro da empresa (entrar.js); equipe e contadores aceitam de novo o texto novo
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function carrega(src,ok,sri){return new Promise(function(res){if(ok())return res();var s=document.createElement('script');if(sri){s.integrity=sri;s.crossOrigin='anonymous'}s.src=src;s.onload=res;s.onerror=res;document.head.appendChild(s)})}
async function cliente(){
  if(window.__SB_MOCK)return window.__SB_MOCK;
  await carrega('../config.js',function(){return typeof CONFIG!=='undefined'});
  await carrega('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js',function(){return typeof supabase!=='undefined'},'sha384-rwykjmWNwVxboyFmvK9OXN0wj9hnMHA2aAHtits54DuACyCq0M2PrSNxhRb+hvXT');   // 13/12/2026 (Lote 10B): versão fixa + SRI, igual às demais páginas
  return typeof supabase!=='undefined'&&typeof CONFIG!=='undefined'?supabase.createClient(CONFIG.url,CONFIG.chave,{auth:{storage:CONFIG.armazenamento}}):null}
function modal(onAceito){
  var d=document.createElement('div');d.id='aceite-equipe';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','aceite-t');
  d.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML='<div style="background:#fff;color:#1a1a1a;max-width:520px;width:100%;border-radius:12px;padding:22px;font:16px/1.5 system-ui,sans-serif;max-height:90vh;overflow:auto">'
   +'<h2 id="aceite-t" style="margin:0 0 8px;font-size:20px">Antes de continuar</h2>'
   +'<p style="margin:0 0 10px">Este sistema guarda o registro de quem fez cada ação (trilha de auditoria), com data, hora e o endereço IP do acesso (Marco Civil da Internet, art. 15), para proteger as empresas e a equipe. Leia como funciona:</p>'
   +'<p style="margin:0 0 12px"><a href="../termos.html" target="_blank" rel="noopener">Termos de uso</a> · <a href="../privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></p>'
   +'<label style="display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;min-height:44px"><input type="checkbox" id="aceite-chk" style="width:22px;height:22px;flex:none;margin-top:2px"><span>Li e aceito os Termos de uso e a Política de privacidade.</span></label>'
   +'<p id="aceite-msg" role="alert" style="color:#b00020;margin:0 0 10px;min-height:1.2em"></p>'
   +'<button id="aceite-ok" type="button" disabled style="min-height:48px;padding:0 22px;font-size:16px;border:0;border-radius:8px;background:#0b6b4b;color:#fff;cursor:pointer">Aceitar e continuar</button></div>';
  document.body.appendChild(d);
  var chk=d.querySelector('#aceite-chk'),bt=d.querySelector('#aceite-ok'),msg=d.querySelector('#aceite-msg');
  chk.onchange=function(){bt.disabled=!chk.checked;bt.style.opacity=chk.checked?1:.5};bt.style.opacity=.5;
  bt.onclick=async function(){bt.disabled=true;msg.textContent='';try{await onAceito();d.remove()}catch(e){var m=String(e&&e.message||e);msg.textContent=/segundo fator/i.test(m)?'Entre com o segundo fator (código do aplicativo) e tente de novo.':'Não consegui registrar o aceite. Confira a internet e tente de novo.';bt.disabled=false}};
  chk.focus()}
async function init(){
  try{var sb=await cliente();if(!sb)return;
    var s=await sb.auth.getSession();if(!(s&&s.data&&s.data.session))return;
    var e=await sb.rpc('pj_minhas_empresas');if(!e||e.error||!Array.isArray(e.data)||!e.data.length)return; // quem não é de empresa nenhuma não vê
    var v=await sb.rpc('pj_aceite_vigente',{p_versao:VERSAO});if(!v||v.error||v.data!==false)return; // erro de servidor não prende ninguém
    modal(async function(){var r=await sb.rpc('pj_aceite_registrar',{p_versao:VERSAO});if(r&&r.error)throw new Error(r.error.message||'erro')})
  }catch(x){console.warn('aceite da equipe:',x&&x.message)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.AceiteEquipe={versao:VERSAO};
})();
