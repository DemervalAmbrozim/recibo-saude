// Aba "Discrepâncias" do livro do contador (04/12/2026, migração 140): o que mudou DEPOIS de a conciliação estar feita (nota cancelada, lançamento estornado,
// conciliação desfeita, valor ou data do extrato), com quando e por quem; e o relatório de conciliação FECHADO (imutável) por conta e mês, com histórico.
// Nada de cálculo aqui: o banco compara e guarda; a tela mostra, pagina, filtra por tipo e exporta CSV. Dados em auditoria-db.js.
(function(){
'use strict';
if(!window.LivroApi||!window.criaAuditoriaDB)return;
var A=window.LivroApi,L=function(){return A.ctx()},U=window.AuditoriaUtil,POR_PAGINA=20;
var COR={ok:'var(--ok,#0a6b2d)',warn:'var(--warn,#8a5a00)',bad:'var(--bad,#a00)'};
function mesAnterior(hj){var a=+hj.slice(0,4),m=+hj.slice(5,7)-1;if(m<1){m=12;a--}return a+'-'+(m<10?'0':'')+m}
function ini90(hj){var d=new Date(hj+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-90);return d.toISOString().slice(0,10)}
function baixa(nome,texto){var u=URL.createObjectURL(new Blob([texto],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},2000)}
function selo(ok,t){return '<span style="color:'+COR[ok?'ok':'bad']+';font-weight:700;white-space:nowrap"><span aria-hidden="true">'+(ok?'✔':'▲')+'</span> '+t+'</span>'}

A.registra('discrep','Discrepâncias',async function(){var c=L(),$=c.$,esc=c.esc,R=c.R,hj=c.hoje(),AU=window.criaAuditoriaDB(c.sb,{traduz:window.traduzErroPj}),
  S=window.__discr=window.__discr||{}, de=S.de||ini90(hj), ate=S.ate||hj, mes=S.mes||mesAnterior(hj), tipo=S.tipo||'', pag=S.pag||0, conta=S.conta||'';
  var eu=await AU.meuId();await AU.equipeNomes(c.EMP);var quem=function(u){return AU.quem(u,eu)};
  var contas=await c.tenta(function(){return AU.contasBancarias(c.EMP)},[]),rels=await c.tenta(function(){return AU.relatorios(c.EMP,conta||null)},[]);
  var linhas=[],erroDisc='';
  try{linhas=await AU.discrepancia(c.EMP,de,ate)}catch(e){erroDisc=e&&e.message||'Não consegui ler as discrepâncias.'}
  var vis=linhas.filter(function(x){return !tipo||x.tipo===tipo}),paginas=Math.max(1,Math.ceil(vis.length/POR_PAGINA));if(pag>=paginas)pag=paginas-1;if(pag<0)pag=0;
  var pedaco=vis.slice(pag*POR_PAGINA,(pag+1)*POR_PAGINA),tiposPresentes=[];linhas.forEach(function(x){if(tiposPresentes.indexOf(x.tipo)<0)tiposPresentes.push(x.tipo)});
  var corpo=pedaco.map(function(x){var d=+x.diferenca;return [esc(U.dataHoraBR(x.ocorreu_em)||'não registrado'),'<b>'+esc(U.rotuloDiscrepancia(x.tipo))+'</b><br><span class="sub">'+esc(x.descricao)+'</span>',esc(U.dataBR(x.data_item)),R(x.valor_na_conciliacao),R(x.valor_atual),
    '<b style="color:'+(d===0?COR.ok:COR.bad)+'">'+(d>0?'+':'')+R(d)+'</b>',x.por_usuario?esc(quem(x.por_usuario)):'<span class="sub">não registrado</span>',esc(x.motivo||'—')]});
  $('tela').innerHTML='<h2>Discrepâncias da conciliação</h2><p class="sub">O que mudou depois de a conciliação estar feita: nota cancelada, lançamento estornado, conciliação desfeita, valor ou data do extrato. Mostra quando e por quem. O extrato não guarda quem alterou valor ou data: nesses casos aparece "não registrado".</p>'
   +'<div class="grid" style="margin-top:8px"><label>De<input type="date" id="dc-de" value="'+esc(de)+'"></label><label>Até<input type="date" id="dc-ate" value="'+esc(ate)+'"></label>'
   +'<label>O que mudou<select id="dc-tipo"><option value="">Tudo</option>'+tiposPresentes.map(function(t){return '<option value="'+esc(t)+'"'+(t===tipo?' selected':'')+'>'+esc(U.rotuloDiscrepancia(t))+'</option>'}).join('')+'</select></label></div>'
   +'<p style="margin:8px 0"><button class="bt pri" id="dc-ver">Ver</button> <button class="bt" id="dc-csv"'+(vis.length?'':' disabled')+'>Baixar CSV</button></p>'
   +(erroDisc?'<p class="msg erro" role="alert">'+esc(erroDisc)+'</p>':(linhas.length?'<p class="sub">'+esc(vis.length)+' ocorrência(s)'+(tipo?' deste tipo':'')+' de '+esc(U.dataBR(de))+' a '+esc(U.dataBR(ate))+'. Cada linha pede conferência do contador: corrija por estorno ou refaça a conciliação.</p>':'<p class="msg">Nenhuma discrepância neste período: nada do que foi conciliado mudou depois.</p>'))
   +c.tabela(['Quando','O que mudou','Movimento','Na conciliação','Agora','Diferença','Quem','Motivo'],corpo,[3,4,5])
   +(paginas>1?'<p style="margin-top:8px"><button class="bt" id="dc-ant"'+(pag<=0?' disabled':'')+'>Anterior</button> <span class="sub">Página '+(pag+1)+' de '+paginas+'</span> <button class="bt" id="dc-prox"'+(pag>=paginas-1?' disabled':'')+'>Próxima</button></p>':'')
   // ---- relatório fechado
   +'<h3 style="margin-top:18px">Relatório de conciliação fechado</h3><p class="sub">Fecha o mês de uma conta bancária e guarda uma foto: saldo do banco, saldo do livro e cada movimento. A foto não se altera nem se apaga; fechar de novo cria uma versão nova. As discrepâncias acima comparam o extrato de hoje com essa foto.</p>'
   +(contas.length?'<div class="grid" style="margin-top:8px"><label>Conta bancária<select id="rl-conta">'+contas.map(function(k){return '<option value="'+esc(k.id)+'"'+(k.id===conta?' selected':'')+'>'+esc(k.apelido)+'</option>'}).join('')+'</select></label>'
     +'<label>Mês<input type="month" id="rl-mes" value="'+esc(mes)+'"></label><label>Saldo do banco no fim do mês (deixe vazio para usar o do extrato)<input id="rl-saldo" inputmode="decimal" placeholder="0,00"></label>'
     +'<label>Observação (obrigatória se houver diferença ou movimento pendente)<input id="rl-obs" maxlength="300"></label></div><p style="margin:8px 0"><button class="bt pri" id="rl-ok">Fechar relatório do mês</button></p>':'<p class="msg">Cadastre uma conta bancária e importe o extrato na aba Extrato para fechar relatórios.</p>')
   +'<h3 style="margin-top:12px">Histórico de relatórios fechados</h3>'
   +c.tabela(['Mês','Versão','Conta','Saldo do banco','Saldo do livro','Diferença','Pendentes','Fechado em','Quem','Integridade'],rels.map(function(x){var d=+x.diferenca;
      return [esc(String(x.mes).slice(0,7).split('-').reverse().join('/')),esc(x.versao),esc(x.apelido),R(x.saldo_banco),R(x.saldo_livro),'<b style="color:'+(d===0?COR.ok:COR.bad)+'">'+R(d)+'</b>',esc(x.qtd_pendentes),esc(U.dataHoraBR(x.fechado_em)),esc(quem(x.fechado_por)),
        x.integro?selo(true,'Íntegro'):selo(false,'Alterado fora do sistema')+'<br><span class="sub" title="'+esc(x.hash)+'">código '+esc(String(x.hash).slice(0,12))+'</span>']}),[3,4,5,6]);
  var guarda=function(){S.de=$('dc-de').value||de;S.ate=$('dc-ate').value||ate;S.tipo=$('dc-tipo').value;if($('rl-conta')){S.conta=$('rl-conta').value;S.mes=$('rl-mes').value||mes}};
  $('dc-ver').onclick=function(){guarda();S.pag=0;c.desenha()};
  $('dc-tipo').onchange=function(){guarda();S.pag=0;c.desenha()};
  if($('dc-ant'))$('dc-ant').onclick=function(){guarda();S.pag=pag-1;c.desenha()};
  if($('dc-prox'))$('dc-prox').onclick=function(){guarda();S.pag=pag+1;c.desenha()};
  $('dc-csv').onclick=function(){c.ok(async function(){baixa('discrepancias-conciliacao-'+de+'-a-'+ate+'.csv',U.csvDiscrepancia(vis,quem));
    await AU.registrarConsulta(c.EMP,'discrepancia','exportou',{de:de,ate:ate,tipo:tipo||null},vis.length).catch(function(){});c.aviso('Arquivo baixado: '+vis.length+' linha(s).')})};
  if($('rl-conta')){$('rl-conta').onchange=function(){guarda();c.desenha()};
    $('rl-ok').onclick=function(){c.ok(async function(){guarda();var sd=$('rl-saldo').value.trim(),v=sd===''?null:c.N('rl-saldo');
      await AU.fecharRelatorio(c.EMP,$('rl-conta').value,$('rl-mes').value+'-01',v,$('rl-obs').value);c.aviso('Relatório fechado e guardado.');c.desenha()})}}
});
})();
