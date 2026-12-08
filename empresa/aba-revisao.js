// Abas "Revisão do mês" (passo a passo por empresa) e "Meus clientes" (semáforo) do livro do contador (04/12/2026, migração 145).
// Nada de cálculo contábil aqui: o banco devolve cada passo com status, quantidade e valor; a tela só mostra, deixa marcar "feito" e perguntar ao cliente.
(function(){
'use strict';
if(!window.LivroApi||!window.criaRevisaoDB)return;
var A=window.LivroApi,L=function(){return A.ctx()};
var ST={ok:['✔','Em ordem','ok'],atencao:['▲','Atenção','warn'],pendente:['●','Pendente','bad']};
var SEM={verde:['✔','Tudo em dia','ok'],amarelo:['▲','Atenção','warn'],vermelho:['●','Tem pendência','bad']};
var COR={ok:'var(--ok,#0a6b2d)',warn:'var(--warn,#8a5a00)',bad:'var(--bad,#a00)'};
var dataBR=function(s){return s?String(s).slice(0,10).split('-').reverse().join('/'):'—'};
function selo(t){return '<span style="color:'+COR[t[2]]+';font-weight:700;white-space:nowrap" role="img" aria-label="'+t[1]+'"><span aria-hidden="true">'+t[0]+'</span> '+t[1]+'</span>'}
function mesPadrao(c){return window.mesAnteriorRevisao(c.hoje())}

A.registra('revisao','Revisão do mês',async function(){var c=L(),$=c.$,esc=c.esc,R=c.R,RV=window.criaRevisaoDB(c.sb,{traduz:window.traduzErroPj}),mes=window.__revMes||mesPadrao(c),hj=c.hoje();
  var passos=await RV.passos(c.EMP,mes),pergs=await c.tenta(function(){return RV.perguntas(c.EMP)},[]);
  var total=passos.length,feitos=passos.filter(function(p){return p.status==='ok'||p.feito}).length,pct=total?Math.round(100*feitos/total):0;
  var abertas=pergs.filter(function(q){return q.status==='aberta'});
  $('tela').innerHTML='<h2>Revisão do mês</h2><p class="sub">Siga os passos de cima para baixo. Cada passo mostra o que o sistema achou. Quando você conferir, marque como feito. Esta tela só consulta: não muda nada no livro.</p>'
   +'<div class="grid"><label>Mês da revisão<input type="month" id="rv-mes" value="'+esc(mes)+'"></label></div>'
   +'<p class="msg" style="margin:10px 0" role="status"><b>'+pct+'% concluído</b>: '+feitos+' de '+total+' passos em ordem ou marcados como feitos.</p>'
   +passos.map(function(p){var t=ST[p.status]||ST.atencao,val=+p.valor>0?' · em jogo: <b>'+R(p.valor)+'</b>':'',cod=esc(p.codigo);
     return '<div class="card" style="border:1px solid var(--line);border-radius:12px;padding:12px;margin:8px 0">'
      +'<p><b>'+esc(p.ordem)+'. '+esc(p.titulo)+'</b> &nbsp; '+selo(t)+(p.feito?' &nbsp; <span style="font-weight:700">✔ Feito em '+esc(dataBR(p.feito_em))+'</span>':'')+'</p>'
      +'<p style="margin-top:4px">'+esc(p.detalhe||'')+(+p.qtd>0?' ('+esc(p.qtd)+')':'')+val+'</p>'
      +'<p class="sub" style="margin-top:4px">'+esc(p.orientacao||'')+'</p>'
      +(p.feito&&p.feito_obs?'<p class="sub" style="margin-top:4px">Observação: '+esc(p.feito_obs)+'</p>':'')
      +'<p style="margin-top:8px">'
      +(p.acao&&p.acao!=='revisao'?'<button class="bt" data-ir="'+esc(p.acao)+'">Abrir a aba para resolver</button> ':'')
      +(p.feito?'<button class="bt" data-des="'+cod+'">Desfazer o "feito"</button>':'<button class="bt pri" data-ok="'+cod+'">Marcar como feito</button>')
      +'</p>'
      +(p.feito?'':'<label style="display:block;margin-top:6px">Observação'+(p.status==='pendente'?' (obrigatória, pelo menos 10 letras)':' (opcional)')+'<input data-obs="'+cod+'" maxlength="300"></label>')+'</div>'}).join('')
   +'<h3 style="margin-top:16px">Perguntar ao cliente</h3><p class="sub">A pergunta vai para o cliente pelo canal de mensagens, com prazo. Quando ele responder, a resposta aparece aqui e a pergunta fica guardada, sem poder mudar.</p>'
   +'<div class="grid"><label>Pergunta<input id="pq-t" maxlength="1000" placeholder="Ex.: Que entrada de R$ 500 foi esta no dia 5?"></label><label>Número do lançamento (opcional)<input id="pq-l" inputmode="numeric"></label><label>Prazo para responder<input type="date" id="pq-p" min="'+esc(hj)+'"></label></div>'
   +'<p style="margin:8px 0"><button class="bt pri" id="pq-ok">Enviar a pergunta</button></p>'
   +c.tabela(['Enviada','Pergunta','Prazo','Situação','Resposta',''],pergs.map(function(q){var venc=q.status==='aberta'&&q.prazo<hj;
      return [esc(dataBR(q.criada_em)),esc(q.pergunta),esc(dataBR(q.prazo)),q.status==='aberta'?(venc?'<b style="color:'+COR.bad+'">● Prazo vencido</b>':'<b style="color:'+COR.warn+'">▲ Esperando</b>'):(q.status==='respondida'?'<b style="color:'+COR.ok+'">✔ Respondida</b>':'Dispensada'),esc(q.resposta||q.dispensa_motivo||''),
        q.status==='aberta'?'<button class="bt" data-dsp="'+esc(q.id)+'">Dispensar</button>':'']}));
  $('rv-mes').onchange=function(){window.__revMes=$('rv-mes').value||mes;c.desenha()};
  $('tela').querySelectorAll('button[data-ok]').forEach(function(b){b.onclick=function(){c.ok(async function(){var k=b.getAttribute('data-ok'),o=$('tela').querySelector('input[data-obs="'+k+'"]');await RV.marcar(c.EMP,mes,k,o&&o.value||null);c.aviso('Passo marcado como feito.');c.desenha()})}});
  $('tela').querySelectorAll('button[data-des]').forEach(function(b){b.onclick=function(){c.ok(async function(){await RV.desfazer(c.EMP,mes,b.getAttribute('data-des'));c.aviso('Marcação desfeita.');c.desenha()})}});
  $('tela').querySelectorAll('button[data-ir]').forEach(function(b){b.onclick=function(){var t=document.querySelector('#abas button[data-a="'+b.getAttribute('data-ir')+'"]');if(t)t.click();else c.aviso('Abra a aba "'+b.getAttribute('data-ir')+'" no alto da tela.',true)}});
  $('tela').querySelectorAll('button[data-dsp]').forEach(function(b){b.onclick=function(){var m=window.prompt('Por que dispensar esta pergunta? (pelo menos 10 letras)');if(m===null)return;c.ok(async function(){await RV.dispensar(b.getAttribute('data-dsp'),m);c.aviso('Pergunta dispensada.');c.desenha()})}});
  $('pq-ok').onclick=function(){c.ok(async function(){var l=$('pq-l').value.trim();await RV.perguntar(c.EMP,{pergunta:$('pq-t').value,lancamento:l?+l:null,prazo:$('pq-p').value||null});c.aviso('Pergunta enviada ao cliente.');c.desenha()})};
  if(abertas.length)$('tela').querySelector('h3').insertAdjacentHTML('afterend','<p class="msg" role="status">'+abertas.length+' pergunta(s) esperando resposta do cliente.</p>');
});

A.registra('clientes','Meus clientes',async function(){var c=L(),$=c.$,esc=c.esc,RV=window.criaRevisaoDB(c.sb,{traduz:window.traduzErroPj}),mes=window.__revMes||mesPadrao(c);
  var linhas=await RV.clientes(mes),cont={verde:0,amarelo:0,vermelho:0};linhas.forEach(function(x){cont[x.semaforo]=(cont[x.semaforo]||0)+1});
  $('tela').innerHTML='<h2>Meus clientes</h2><p class="sub">Uma linha por empresa. O semáforo mostra o pior ponto da revisão do mês: vermelho tem pendência, amarelo pede atenção, verde está em dia. Comece pelos vermelhos.</p>'
   +'<div class="grid"><label>Mês<input type="month" id="mc-mes" value="'+esc(mes)+'"></label></div>'
   +'<p class="msg" style="margin:10px 0" role="status">'+linhas.length+' empresa(s): <b style="color:'+COR.bad+'">● '+cont.vermelho+' com pendência</b> · <b style="color:'+COR.warn+'">▲ '+cont.amarelo+' com atenção</b> · <b style="color:'+COR.ok+'">✔ '+cont.verde+' em dia</b></p>'
   +c.tabela(['Empresa','Situação','Concluído','Pendentes','Atenção','Perguntas abertas',''],linhas.slice().sort(function(a,b){var o={vermelho:0,amarelo:1,verde:2};return (o[a.semaforo]-o[b.semaforo])||String(a.razao_social).localeCompare(String(b.razao_social))}).map(function(x){
      return [esc(x.razao_social),selo(SEM[x.semaforo]||SEM.amarelo),'<div style="min-width:90px"><div style="background:var(--line);border-radius:6px;height:8px" aria-hidden="true"><div style="width:'+Math.max(0,Math.min(100,+x.percentual))+'%;height:8px;border-radius:6px;background:'+COR[(SEM[x.semaforo]||SEM.amarelo)[2]]+'"></div></div><span>'+esc(x.percentual)+'%</span></div>',esc(x.pendentes),esc(x.atencao),esc(x.perguntas_abertas),'<button class="bt pri" data-emp="'+esc(x.empresa_id)+'">Abrir a revisão</button>']}),[3,4,5]);
  $('mc-mes').onchange=function(){window.__revMes=$('mc-mes').value||mes;c.desenha()};
  $('tela').querySelectorAll('button[data-emp]').forEach(function(b){b.onclick=function(){var s=$('emp');s.value=b.getAttribute('data-emp');if(s.onchange)s.onchange();var t=document.querySelector('#abas button[data-a="revisao"]');if(t)t.click()}});
});
})();
