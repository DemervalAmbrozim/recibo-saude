// GPS Multi-Empresa (Bloco 2): lista as empresas que a pessoa opera, com o próximo passo de cada uma, lendo pj_gps_carteira (232). Só mostra; quem decide é o banco.
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},DB=null,inicio=0,TAM=25,mes=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function aviso(t,erro){var m=$('msg');m.textContent=t||'';m.hidden=!t;m.className='msg'+(erro?' erro':'')}
function traduz(e){return window.traduzErroPj?window.traduzErroPj(e,'ler'):'Não consegui carregar agora. Confira a internet e tente de novo.'}
function cartao(l){
  var r=GpsLogica.resumo(l),p=GpsLogica.proximo(l),d=p?GpsLogica.destino(l.empresa_id,l.tela_pag,l.tela_chave):null;
  return '<article class="card"><h2 style="margin:0;font-size:18px">'+esc(l.razao_social||'Empresa')+'</h2>'
    +'<p><span class="tag '+r.nivel+'">'+esc(r.texto)+'</span></p>'
    +(p?'<p><b>Próximo passo:</b> '+esc(p.titulo)+' <span class="sub">('+esc(p.modulo)+(p.critica?' · etapa crítica':'')+')</span></p>'+(p.detalhe?'<p class="sub">'+esc(p.detalhe)+'</p>':'')
      +(d?'<p><a class="ir" href="'+esc(d)+'">Abrir esta etapa</a></p>':'<p class="sub">Abra pelo módulo desta empresa.</p>'):'')
    +'</article>'}
async function carrega(mais){
  if(!mais){inicio=0;$('lista').innerHTML=''}
  aviso('Carregando…');
  try{var ls=await DB.gpsCarteira(mes,TAM,inicio)||[];
    if(!mais&&!ls.length)aviso('Nenhuma empresa para operar neste mês. Se você deveria ver empresas, entre com o 2º fator.');else aviso('');
    $('lista').insertAdjacentHTML('beforeend',ls.map(cartao).join(''));inicio+=ls.length;
    $('mais').hidden=!(ls.length&&ls[0]&&inicio<+ls[0].total_empresas)}
  catch(e){aviso(traduz(e),true)}}
// mesma biblioteca do banco e mesma assinatura (SRI) do livro.js
function carregaLib(){return new Promise(function(res){if(window.__SB_MOCK||typeof supabase!=='undefined')return res();var s=document.createElement('script'),t=setTimeout(res,5000);s.integrity='sha384-rwykjmWNwVxboyFmvK9OXN0wj9hnMHA2aAHtits54DuACyCq0M2PrSNxhRb+hvXT';s.crossOrigin='anonymous';s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';s.onload=function(){clearTimeout(t);res()};s.onerror=function(){clearTimeout(t);res()};document.head.appendChild(s)})}
async function init(){
  await carregaLib();
  var sb=window.__SB_MOCK||(typeof supabase!=='undefined'&&typeof CONFIG!=='undefined'?supabase.createClient(CONFIG.url,CONFIG.chave):null);
  if(!sb||typeof criaDados!=='function'){aviso('Não consegui ligar ao servidor.',true);return}
  DB=criaDados(sb);mes=GpsLogica.mesPadrao(new Date().toISOString().slice(0,10));$('mes').value=mes.slice(0,7);
  $('atualiza').onclick=function(){var v=$('mes').value+'-01';if(!GpsLogica.mesValido(v)){aviso('Escolha um mês válido.',true);return}mes=v;carrega(false)};
  $('mais').onclick=function(){carrega(true)};
  carrega(false)}
document.addEventListener('DOMContentLoaded',init);
})();
