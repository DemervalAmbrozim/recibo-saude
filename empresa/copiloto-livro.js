// Copiloto Itinerante no LIVRO (Bloco 3): um cartão acima da aba mostra a saudação e o próximo passo DA EMPRESA aberta (pj_gps_empresa). Por regra, sem IA. Acompanha a troca de empresa e
// de aba (reconsulta quando a empresa muda). Fora do livro "puro": dentro do quadro dos módulos (iframe) ele não aparece, para não duplicar a tela.
(function(g){
'use strict';
if(g.parent!==g)return;
var cartao=null,ultima=null,nome=undefined,vez=0;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function mesPadrao(){return g.GpsLogica?g.GpsLogica.mesPadrao(new Date().toISOString().slice(0,10)):null}
function garante(doc){if(cartao&&cartao.isConnected!==false&&cartao.parentNode)return cartao;var t=doc.getElementById('tela');if(!t||!t.parentNode)return null;
  cartao=doc.createElement('section');cartao.id='copiloto';cartao.className='card';cartao.setAttribute('aria-live','polite');cartao.hidden=true;t.parentNode.insertBefore(cartao,t);return cartao}
function irPara(doc,foco){
  if(foco.tela_pag==='livro.html'){var b=doc.querySelector('#abas button[data-a="'+foco.tela_chave+'"]');
    if(b&&!b.hasAttribute('data-papel-oculta')){b.click();return true}return false}
  return false}
async function atualiza(doc){
  var c=g.LivroApi&&g.LivroApi.ctx&&g.LivroApi.ctx();if(!c||!c.EMP||!c.DB||!g.CopilotoLogica||!g.GpsLogica)return;
  if(ultima===c.EMP)return;ultima=c.EMP;var meu=++vez,el=garante(doc);if(!el)return;
  try{if(nome===undefined)nome=await c.DB.meuNome();var l=await c.DB.gpsEmpresa(c.EMP,mesPadrao());if(meu!==vez)return;
    var m=g.CopilotoLogica.mensagemEmpresa({nome:nome,hora:g.CopilotoLogica.horaBrasilia(new Date()),linha:l});
    if(!m){el.hidden=true;el.innerHTML='';return}
    var f=m.foco,d=f?g.GpsLogica.destino(f.empresa_id,f.tela_pag,f.tela_chave):null,noLivro=f&&f.tela_pag==='livro.html'&&d;
    el.innerHTML='<h2 style="margin:0;font-size:18px">'+esc(m.titulo)+'</h2>'+m.corpo.map(function(t){return '<p>'+esc(t)+'</p>'}).join('')
      +(f&&noLivro?'<p><button type="button" class="bt" id="copiloto-ir">Ir para esta etapa</button></p>':(d?'<p><a class="bt" href="'+esc(d)+'">Ir para esta etapa</a></p>':''));
    el.hidden=false;var ir=doc.getElementById('copiloto-ir');if(ir)ir.onclick=function(){irPara(doc,f)}}
  catch(e){console.warn('[copiloto]',e&&e.message);ultima=null;el.hidden=true}}
function liga(doc){var run=function(){setTimeout(function(){atualiza(doc)},60)};
  var ab=doc.getElementById('abas'),t=doc.getElementById('tela');
  if(g.MutationObserver){if(ab)new g.MutationObserver(run).observe(ab,{childList:true});if(t)new g.MutationObserver(run).observe(t,{childList:true})}
  var em=doc.getElementById('emp');if(em)em.addEventListener('change',function(){ultima=null;run()});run()}
g.CopilotoLivro={liga:liga,atualiza:atualiza};
if(g.document&&g.document.addEventListener)g.document.addEventListener('DOMContentLoaded',function(){liga(g.document)});
})(typeof window!=='undefined'?window:globalThis);
