// Aba "Auditoria" do livro do contador (04/12/2026, migração 141): trilha de auditoria com filtros (pessoa, datas, tipo de evento), 150 por página, histórico de UM registro,
// exportação em CSV e política de retenção (só um parâmetro: padrão "guardar sempre"; prazo a definir com o advogado). Quem consultou e quem exportou fica registrado (imutável).
// O auditor externo lê com CPF e dados sensíveis mascarados pelo banco. Nada é apagado por esta tela.
(function(){
'use strict';
if(!window.LivroApi||!window.criaAuditoriaDB)return;
var A=window.LivroApi,L=function(){return A.ctx()},U=window.AuditoriaUtil,POR_PAGINA=150;
function baixa(nome,texto){var u=URL.createObjectURL(new Blob([texto],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},2000)}
function mesIni(hj){return hj.slice(0,8)+'01'}

A.registra('auditoria','Auditoria',async function(){var c=L(),$=c.$,esc=c.esc,hj=c.hoje(),AU=window.criaAuditoriaDB(c.sb,{traduz:window.traduzErroPj}),S=window.__aud=window.__aud||{};
  var pode=await AU.podeVer(c.EMP);
  if(pode===false){$('tela').innerHTML='<h2>Auditoria</h2><p class="msg">Esta tela é da equipe da Assessoria, do contador designado, do dono da empresa e do auditor com acesso vigente.</p>';return}
  var de=S.de||mesIni(hj),ate=S.ate||hj,usuario=S.usuario||'',evento=S.evento||'',pag=S.pag||0,reg=S.reg||'',regTab=S.regTab||'lancamento';
  var eu=await AU.meuId();await AU.equipeNomes(c.EMP);var quem=function(u){return AU.quem(u,eu)};
  var eventos=await c.tenta(function(){return AU.eventos(c.EMP)},[]),ret=await c.tenta(function(){return AU.retencao(c.EMP)},null);
  var linhas=[],total=0,erro='';
  try{linhas=await AU.consultar(c.EMP,{de:de,ate:ate,usuario:usuario||null,evento:evento||null,limite:POR_PAGINA,deslocamento:pag*POR_PAGINA});total=linhas.length?+linhas[0].total:0}catch(e){erro=e&&e.message||'Não consegui ler a auditoria.'}
  var paginas=Math.max(1,Math.ceil(total/POR_PAGINA));
  // pessoas para o filtro: quem aparece nesta página + você
  var pessoas={};linhas.forEach(function(x){if(x.user_id)pessoas[x.user_id]=1});if(eu)pessoas[eu]=1;if(usuario)pessoas[usuario]=1;
  var hist=null,erroHist='';
  if(reg){try{hist=await AU.historicoRegistro(c.EMP,regTab,reg,{limite:100})}catch(e){erroHist=e&&e.message||'Não consegui ler o histórico.'}}
  $('tela').innerHTML='<h2>Auditoria</h2><p class="sub">Tudo o que foi feito nesta empresa: quem, quando e o quê. Ninguém apaga nem altera este registro. Quem consulta ou exporta também fica registrado.</p>'
   +'<div class="grid" style="margin-top:8px"><label>De<input type="date" id="au-de" value="'+esc(de)+'"></label><label>Até<input type="date" id="au-ate" value="'+esc(ate)+'"></label>'
   +'<label>Pessoa<select id="au-u"><option value="">Todas</option>'+Object.keys(pessoas).map(function(u){return '<option value="'+esc(u)+'"'+(u===usuario?' selected':'')+'>'+esc(quem(u))+'</option>'}).join('')+'</select></label>'
   +'<label>Tipo de evento<select id="au-ev"><option value="">Todos</option>'+eventos.map(function(e){return '<option value="'+esc(e)+'"'+(e===evento?' selected':'')+'>'+esc(U.rotuloEvento(e))+'</option>'}).join('')+'</select></label></div>'
   +'<p style="margin:8px 0"><button class="bt pri" id="au-ver">Ver</button> <button class="bt" id="au-csv"'+(total?'':' disabled')+'>Baixar CSV</button></p>'
   +(erro?'<p class="msg erro" role="alert">'+esc(erro)+'</p>':'<p class="sub">'+esc(total)+' registro(s) neste filtro; página '+(pag+1)+' de '+paginas+' ('+POR_PAGINA+' por página). Mais novo primeiro.</p>')
   +c.tabela(['Quando','Quem','O quê','Detalhe'],linhas.map(function(x){return [esc(U.dataHoraBR(x.em)),esc(quem(x.user_id)),'<b>'+esc(U.rotuloEvento(x.acao))+'</b>',esc(U.resumoDetalhe(x.detalhe))]}))
   +(paginas>1?'<p style="margin-top:8px"><button class="bt" id="au-ant"'+(pag<=0?' disabled':'')+'>Anterior</button> <span class="sub">Página '+(pag+1)+' de '+paginas+'</span> <button class="bt" id="au-prox"'+(pag>=paginas-1?' disabled':'')+'>Próxima</button></p>':'')
   // ---- histórico por registro
   +'<h3 style="margin-top:18px">Histórico de um registro</h3><p class="sub">Veja a vida de um lançamento, de uma nota, de uma conciliação ou de um movimento do extrato: quem criou, quem mudou, quando. Notas, conciliações e movimentos pedem o código longo (com traços), que aparece nos detalhes acima.</p>'
   +'<div class="grid" style="margin-top:8px"><label>Tipo de registro<select id="hr-t">'+[['lancamento','Lançamento (número)'],['documento','Nota fiscal (código)'],['conciliacao','Conciliação (código)'],['extrato_item','Movimento do extrato (código)']].map(function(t){return '<option value="'+t[0]+'"'+(t[0]===regTab?' selected':'')+'>'+t[1]+'</option>'}).join('')+'</select></label>'
   +'<label>Número ou código<input id="hr-r" maxlength="60" value="'+esc(reg)+'"></label></div><p style="margin:8px 0"><button class="bt" id="hr-ok">Ver histórico</button></p>'
   +(erroHist?'<p class="msg erro" role="alert">'+esc(erroHist)+'</p>':'')
   +(hist?c.tabela(['Quando','Quem','O quê','Detalhe','Fonte'],hist.map(function(x){return [esc(U.dataHoraBR(x.em)),esc(quem(x.user_id)),'<b>'+esc(U.rotuloEvento(x.acao))+'</b>',esc(U.resumoDetalhe(x.detalhe)),esc(x.origem==='livro'?'Livro':'Auditoria')]})):'')
   // ---- retenção
   +'<h3 style="margin-top:18px">Por quanto tempo guardamos</h3>'
   +(ret?'<p class="msg">'+(ret.retencao_meses?'Prazo anotado: <b>'+esc(ret.retencao_meses)+' meses</b>. É só uma anotação: nenhuma rotina apaga a auditoria por ele.':'<b>Guardamos para sempre.</b>')+' '+esc(ret.nota||'')+'</p>':'<p class="msg">Política de retenção indisponível agora.</p>')
   +'<p class="sub">Não existe prazo legal definido neste sistema: qualquer prazo precisa ser combinado com o advogado antes de valer. Só o administrador altera esta anotação.</p>'
   +'<div class="grid" style="margin-top:8px"><label>Meses (vazio = guardar sempre)<input id="rt-m" inputmode="numeric" maxlength="3" value="'+esc(ret&&ret.retencao_meses||'')+'"></label><label>Motivo (pelo menos 10 letras)<input id="rt-mot" maxlength="200"></label></div><p style="margin:8px 0"><button class="bt" id="rt-ok">Salvar a anotação</button></p>';
  var guarda=function(){S.de=$('au-de').value||de;S.ate=$('au-ate').value||ate;S.usuario=$('au-u').value;S.evento=$('au-ev').value;S.regTab=$('hr-t').value;S.reg=$('hr-r').value.trim()};
  $('au-ver').onclick=function(){guarda();S.pag=0;c.desenha()};
  $('au-u').onchange=$('au-ev').onchange=function(){guarda();S.pag=0;c.desenha()};
  if($('au-ant'))$('au-ant').onclick=function(){guarda();S.pag=pag-1;c.desenha()};
  if($('au-prox'))$('au-prox').onclick=function(){guarda();S.pag=pag+1;c.desenha()};
  $('hr-ok').onclick=function(){guarda();if(!S.reg){c.aviso('Informe o número ou o código do registro.',true);return}c.desenha()};
  $('au-csv').onclick=function(){c.ok(async function(){guarda();var t=await AU.todas(c.EMP,{de:S.de,ate:S.ate,usuario:S.usuario||null,evento:S.evento||null});
    baixa('auditoria-'+S.de+'-a-'+S.ate+'.csv',U.csvAuditoria(t.linhas,quem));
    await AU.registrarConsulta(c.EMP,'auditoria','exportou',{de:S.de,ate:S.ate,usuario:S.usuario||null,evento:S.evento||null},t.linhas.length).catch(function(){});
    c.aviso('Arquivo baixado: '+t.linhas.length+' linha(s)'+(t.cortado?' (cortado em 5.000; reduza o período para ver o resto)':'')+'.')})};
  $('rt-ok').onclick=function(){c.ok(async function(){var m=$('rt-m').value.trim();if(m!==''&&!(+m>=1))throw c.avisoTela('Informe 1 mês ou mais, ou deixe vazio para guardar sempre.');
    await AU.definirRetencao(c.EMP,m===''?null:+m,$('rt-mot').value);c.aviso('Anotação salva. Nada é apagado por ela.');c.desenha()})};
});
})();
