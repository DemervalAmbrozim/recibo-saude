// Aba "Fechamento por área" do livro do contador (04/12/2026, migração 139): cadeado de cada área do mês (receber, pagar, folha, conciliação, livro), o que falta para fechar,
// reabrir com motivo e o relatório "Exceções ao fechamento". A FONTE É O BANCO (fechamento-db.js): a tela só mostra e chama as funções; quem recusa e confere é o banco.
(function(){
'use strict';
if(!window.LivroApi||!window.criaFechamentoDB)return;
var A=window.LivroApi,F=window.FECHAMENTO_AREAS;
var dt=function(v){if(!v)return '';var d=new Date(v);if(isNaN(d))return String(v).slice(0,10);return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};
var mesBR=function(m){m=String(m).slice(0,7);return m.slice(5,7)+'/'+m.slice(0,4)};
var quem=function(por,eu){return eu?'você':(por?'outra pessoa da equipe ('+String(por).slice(0,8)+')':'sistema')};
A.registra('fechamento','Fechamento por área',async function(){
  var c=A.ctx(),$=c.$,esc=c.esc,hj=c.hoje(),D=window.criaFechamentoDB(c.sb,{traduz:window.traduzErroPj});
  var mes=window.__mesFechArea||hj.slice(0,7);
  var st=await D.status(c.EMP,mes);
  var ate=hj.slice(0,7),de=new Date(Date.UTC(+ate.slice(0,4),+ate.slice(5,7)-6,1)).toISOString().slice(0,7);
  var qd=await c.tenta(function(){return D.quadro(c.EMP,de,ate)},[]);
  var de90=new Date(Date.now()-90*864e5).toISOString().slice(0,10),exc=await c.tenta(function(){return D.relatorioExcecoes(c.EMP,de90,hj)},[]);
  var eu=await c.tenta(function(){return c.sb.auth.getSession().then(function(r){return r&&r.data&&r.data.session&&r.data.session.user&&r.data.session.user.id})},null),acabou=hj>=new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5,7),1)).toISOString().slice(0,10),
  ped=acabou?[]:await c.tenta(function(){return D.pedidosAntecipado(c.EMP,mes)},[]);
  var cards=st.map(function(a){
    var ro=F.ROTULO[a.area]||a.area,ult=a.ultima_acao?'Último movimento: '+(a.ultima_acao==='fechou'?'fechou':'reabriu')+', '+esc(quem(a.ultima_por,a.foi_voce))+', '+esc(dt(a.ultima_em))+'.':'Nunca foi fechada neste mês.';
    var falta=(a.falta||[]).length?'<p class="msg" style="margin-top:6px">Falta fechar antes: '+esc(a.falta.map(function(x){return F.ROTULO[x]||x}).join(', '))+'.</p>':'';
    var bt=a.fechada?'<button class="bt" data-reabre="'+esc(a.area)+'">Reabrir (precisa de motivo)</button>':'<button class="bt pri" data-fecha="'+esc(a.area)+'"'+(a.pode_fechar?'':' disabled')+'>Fechar '+esc(ro)+'</button>'+(acabou?'':' <button class="bt" data-pede="'+esc(a.area)+'">Pedir fechamento antecipado</button>');
    return '<div class="card"><h3 style="margin:0 0 4px"><span aria-hidden="true">'+(a.fechada?'🔒':'🔓')+'</span> '+esc(ro)+' <span class="pill">'+(a.fechada?'Fechada':'Aberta')+'</span></h3><p class="sub">'+esc(F.AJUDA[a.area]||'')+'</p><p class="sub">'+ult+'</p>'+falta+'<p style="margin-top:8px">'+bt+'</p></div>'}).join('');
  var qm={},ms=[];qd.forEach(function(x){var k=String(x.competencia).slice(0,7);if(!qm[k]){qm[k]={};ms.push(k)}qm[k][x.area]=x.fechada});
  var grade=c.tabela(['Mês'].concat(F.AREAS.map(function(a){return F.ROTULO[a]})),ms.map(function(k){return [esc(mesBR(k))].concat(F.AREAS.map(function(a){return qm[k][a]?'🔒 fechada':'🔓 aberta'}))}));
  var tipoRot={tentativa_recusada:'Tentativa recusada',reaberta_com_motivo:'Reaberta com motivo'};
  var rel=c.tabela(['Quando','O que foi','Área','Mês','Onde','Quem','Motivo'],exc.map(function(x){return [esc(dt(x.em)),esc(tipoRot[x.tipo]||x.tipo),esc(F.ROTULO[x.area]||x.area),esc(mesBR(x.competencia)),esc(x.tabela?x.tabela.replace(/^pj_/,'').replace(/_/g,' ')+' ('+(x.operacao==='insert'?'incluir':x.operacao==='delete'?'excluir':'alterar')+')':'—'),esc(quem(x.por,x.foi_voce)),esc(x.motivo||'—')]}));
  $('tela').innerHTML='<h2>Fechamento por área</h2><p class="sub">Cada área do mês tem o seu cadeado. Depois de fechada, o sistema recusa qualquer lançamento ou alteração naquela área e mês. O livro só fecha com as outras quatro áreas fechadas. Quem reabre explica o motivo; reabrir uma área reabre também o que depende dela e a mesma área nos meses seguintes. Só o contador fecha e reabre; tudo fica registrado.</p>'
   +'<div class="grid"><label>Mês<input type="month" id="fa-mes" value="'+esc(mes)+'"></label><label>Motivo (para reabrir, ou para fechar antes do fim do mês; mínimo 10 letras)<input id="fa-mot" maxlength="200" autocomplete="off"></label></div>'
   +'<div class="dois" style="margin-top:10px">'+cards+'</div>'
   +(acabou?'':'<h3 style="margin-top:14px">Fechamento antes do fim do mês: segunda pessoa</h3><p class="sub">Este mês ainda não terminou. Para fechar antes, uma pessoa PEDE (com o motivo acima) e OUTRA pessoa com a função de fechar CONFIRMA aqui. O pedido vale 48 horas e é usado uma vez. Quem pediu não confirma o próprio pedido.</p>'+(ped.length?c.tabela(['Área','Motivo','Pedido por','Situação',''],ped.map(function(x){var meu=eu&&x.solicitado_por===eu,sit=x.usado_em?'usado no fechamento':x.confirmado_em?'confirmado, pode fechar':'aguardando a segunda pessoa';return [esc(F.ROTULO[x.area]||x.area),esc(x.motivo),meu?'você':'outra pessoa',esc(sit),(!x.confirmado_em&&!x.usado_em&&!meu)?'<button class="bt pri" data-confirma="'+esc(x.id)+'">Confirmar</button>':'']})):'<p class="sub">Nenhum pedido neste mês.</p>'))
   +'<h3 style="margin-top:14px">Últimos meses</h3>'+grade
   +'<h3 style="margin-top:14px">Exceções ao fechamento (últimos 90 dias)</h3><p class="sub">Tentativas de mexer em área fechada (o sistema recusou) e áreas reabertas com motivo. O registro nunca guarda valores nem o texto da alteração.</p>'+rel;
  $('fa-mes').onchange=function(){if($('fa-mes').value){window.__mesFechArea=$('fa-mes').value;c.desenha()}};
  $('tela').querySelectorAll('button[data-fecha]').forEach(function(b){b.onclick=function(){c.ok(async function(){await D.fechar(c.EMP,mes,b.getAttribute('data-fecha'),$('fa-mot').value||null);c.aviso('Área fechada.');c.desenha()})}});
  $('tela').querySelectorAll('button[data-pede]').forEach(function(b){b.onclick=function(){c.ok(async function(){
    var m=String($('fa-mot').value||'').trim();if(m.length<10)throw c.avisoTela('Explique o motivo no campo "Motivo" (pelo menos 10 letras).');
    await D.pedirAntecipado(c.EMP,mes,b.getAttribute('data-pede'),m);c.aviso('Pedido feito. Agora outra pessoa com a função de fechar precisa confirmar nesta tela.');c.desenha()})}});
  $('tela').querySelectorAll('button[data-confirma]').forEach(function(b){b.onclick=function(){c.ok(async function(){await D.confirmarAntecipado(b.getAttribute('data-confirma'));c.aviso('Confirmado. Quem pediu já pode fechar.');c.desenha()})}});
  $('tela').querySelectorAll('button[data-reabre]').forEach(function(b){b.onclick=function(){c.ok(async function(){
    var m=String($('fa-mot').value||'').trim();if(m.length<10)throw c.avisoTela('Explique o motivo da reabertura no campo "Motivo" (pelo menos 10 letras).');
    var r=await D.reabrir(c.EMP,mes,b.getAttribute('data-reabre'),m);
    c.aviso('Reaberta. Ao todo '+r.length+' cadeado(s) foram abertos, contando o que dependia dela e os meses seguintes.');c.desenha()})}});
});
})();
