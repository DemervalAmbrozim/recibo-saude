// Painel de Auditoria (Bloco 3): só o administrador (o banco recusa os demais, 233). Lê pj_painel_auditoria e pj_painel_auditoria_resumo; mostra e deixa o administrador definir o teto de IA (230).
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},DB=null,inicio=0,TAM=50,L=window.PainelAuditoriaLogica;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function aviso(t,erro){var m=$('msg');m.textContent=t||'';m.hidden=!t;m.className='msg'+(erro?' erro':'')}
function traduz(e){return window.traduzErroPj?window.traduzErroPj(e,'ler'):'Não consegui carregar agora. Confira a internet e tente de novo.'}
function quando(t){try{return new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function linha(l){return '<tr'+(L.destaque(l)?' class="dest"':'')+'><td>'+esc(quando(l.em))+'</td><td>'+esc(L.rotuloAcao(l.acao))+'</td><td>'+esc(l.razao_social||'')+'</td><td>'+esc(l.quem||'')+'</td><td>'+esc((L.rotuloModulo(l.modulo)+' '+(l.etapa||'')).trim())+'</td><td>'+esc(L.competencia(l.competencia))+'</td><td>'+esc(L.duracao(l.segundos))+'</td><td>'+esc(l.motivo||'')+'</td></tr>'}
function filtros(){return {de:$('de').value,ate:$('ate').value,acao:$('acao').value||null}}
async function resumo(f){var rs=await DB.painelResumo(f.de,f.ate)||[],ac=rs.filter(function(x){return x.tipo==='acao'}),et=rs.filter(function(x){return x.tipo==='etapa'});
  $('resumo').innerHTML=(ac.length?ac.map(function(x){return '<div class="card"><b>'+esc(L.rotuloAcao(x.chave))+'</b><br>'+esc(x.qtd)+' no período</div>'}).join(''):'<p class="sub">Nenhum registro no período.</p>')
    +et.map(function(x){return '<div class="card"><b>'+esc(x.chave)+'</b><br>'+esc(x.qtd)+' concluída(s) · média '+esc(L.duracao(x.media_segundos))+' · maior '+esc(L.duracao(x.max_segundos))+'</div>'}).join('')}
async function carrega(mais){var f=filtros();if(!mais){inicio=0;$('linhas').innerHTML=''}
  if(!f.de||!f.ate){aviso('Escolha o período.',true);return}aviso('Carregando…');
  try{if(!mais)await resumo(f);var ls=await DB.painelAuditoria(f.de,f.ate,f.acao,TAM,inicio)||[];aviso(!mais&&!ls.length?'Nenhum registro neste período.':'');
    $('linhas').insertAdjacentHTML('beforeend',ls.map(linha).join(''));inicio+=ls.length;$('mais').hidden=!(ls.length&&inicio<+ls[0].total)}
  catch(e){aviso(traduz(e),true)}}
async function ia(){try{var e=await DB.iaEstado();$('ia-estado').textContent=e?('Teto atual: '+e.teto+' chamada(s) por mês. Usadas neste mês: '+e.usadas+'. Barradas pelo teto: '+e.barradas+'.'):'Sem dados de IA.';if(e)$('ia-teto').value=e.teto}
  catch(x){$('ia-estado').textContent=traduz(x)}}
function carregaLib(){return new Promise(function(res){if(window.__SB_MOCK||typeof supabase!=='undefined')return res();var s=document.createElement('script'),t=setTimeout(res,5000);s.integrity='sha384-rwykjmWNwVxboyFmvK9OXN0wj9hnMHA2aAHtits54DuACyCq0M2PrSNxhRb+hvXT';s.crossOrigin='anonymous';s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';s.onload=function(){clearTimeout(t);res()};s.onerror=function(){clearTimeout(t);res()};document.head.appendChild(s)})}
async function init(){await carregaLib();
  var sb=window.__SB_MOCK||(typeof supabase!=='undefined'&&typeof CONFIG!=='undefined'?supabase.createClient(CONFIG.url,CONFIG.chave,{auth:{storage:CONFIG.armazenamento}}):null);
  if(!sb||typeof criaDados!=='function'){aviso('Não consegui ligar ao servidor.',true);return}
  DB=criaDados(sb);var p=L.periodoPadrao(new Date().toISOString().slice(0,10),30);$('de').value=p.de;$('ate').value=p.ate;
  $('acao').insertAdjacentHTML('beforeend',Object.keys(L.ACOES).map(function(k){return '<option value="'+esc(k)+'">'+esc(L.ACOES[k])+'</option>'}).join(''));
  $('filtra').onclick=function(){carrega(false)};$('mais').onclick=function(){carrega(true)};
  $('ia-salva').onclick=async function(){var v=$('ia-teto').value;if(!/^\d{1,6}$/.test(v)||+v>100000){aviso('Teto inválido: use de 0 a 100000.',true);return}
    try{await DB.iaTetoDefinir(+v);aviso('Teto salvo.');await ia();await carrega(false)}catch(e){aviso(traduz(e),true)}};
  await ia();carrega(false)}
document.addEventListener('DOMContentLoaded',init);
})();
