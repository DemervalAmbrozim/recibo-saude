// Aba "Equipe e papéis" do livro (migrações 143 e 144, 04/12/2026). Mostra quem é da equipe com NOME, o papel de cada um, a tabela do que cada papel pode (ver, criar, editar, excluir, aprovar),
// deixa a pessoa dizer o próprio nome e, para o administrador, dar e tirar papel, escolher o reserva e avisar ausência. O banco decide tudo: a tela só junta dados e mostra o erro em português.
(function(){
'use strict';
if(!window.LivroApi||!window.criaPapeisDB)return;
var A=window.LivroApi,L=function(){return A.ctx()};
A.registra('equipepapeis','Equipe e papéis',async function(){
  var c=L(),$=c.$,esc=c.esc,P=window.criaPapeisDB(c.sb,{}),rot=function(p){return window.ROTULO_PAPEL[p]||p},sim=function(v){return v?'<b>sim</b>':'não'};
  var eq=null,msgEq='';
  try{eq=await P.equipe(c.EMP)}catch(e){msgEq=e.message}
  if(eq===null){$('tela').innerHTML='<h2>Equipe e papéis</h2><p class="msg">'+esc(msgEq||'Esta tela é da equipe da Assessoria.')+'</p><p class="sub">A equipe interna não aparece para o cliente. O nome do contador que cuida da empresa fica no painel da empresa.</p>';return}
  var meu=await c.tenta(function(){return P.meuPapel(c.EMP)},null),mx=await c.tenta(function(){return P.minhaMatriz(c.EMP)},[]),pap=await c.tenta(function(){return P.papeis()},[]),
      gm=await c.tenta(function(){return P.matriz()},[]),av=await P.aviso(),adm=meu==='administrador',atrib=pap.filter(function(x){return x.atribuivel}),
      pessoas=eq.filter(function(x){return !x.voce});
  var porPapel={};gm.forEach(function(m){(porPapel[m.papel]=porPapel[m.papel]||{})[m.area]=m});
  var texto=function(m){if(!m)return '—';var l=window.ACOES_PAPEL.filter(function(a){return m[a[0]]}).map(function(a){return a[1]});return l.length?esc(l.join(', ')):'—'};
  var areas=Object.keys(window.ROTULO_AREA);
  var minha=mx.length?c.tabela(['Área'].concat(window.ACOES_PAPEL.map(function(a){return a[1]})),mx.map(function(m){return [esc(window.ROTULO_AREA[m.area]||m.area)].concat(window.ACOES_PAPEL.map(function(a){return sim(m[a[0]])}))}),[1,2,3,4,5]):'<p class="sub">Você ainda não tem papel nesta empresa. Peça ao administrador.</p>';
  var geral=pap.length?c.tabela(['Área'].concat(pap.map(function(p){return p.nome})),areas.map(function(a){return [esc(window.ROTULO_AREA[a])].concat(pap.map(function(p){return texto((porPapel[p.codigo]||{})[a])}))})):'';
  $('tela').innerHTML='<h2>Equipe e papéis</h2><p class="sub">Quem trabalha nesta empresa, com o papel de cada um e o que cada papel pode fazer. O cliente não vê esta tela.</p>'
   +'<p class="msg">'+esc(av)+'</p>'
   +'<h3>Seu papel aqui: '+esc(meu?rot(meu):'nenhum')+'</h3>'+minha
   +'<h3 style="margin-top:14px">Seu nome na equipe</h3><p class="sub">É o nome que os colegas veem nas tarefas e no tempo. Escreva nome e sobrenome. Não use e-mail.</p><div class="grid"><label>Seu nome<input id="eq-nome" maxlength="60" autocomplete="name"></label></div><button class="bt" id="eq-nome-ok">Salvar meu nome</button>'
   +'<h3 style="margin-top:14px">Equipe desta empresa</h3>'+c.tabela(['Nome','Papel','Situação'],eq.map(function(x){return [esc(x.nome)+(x.voce?' (você)':'')+(x.tem_nome?'':' <span class="sub">(ainda sem nome)</span>'),esc(rot(x.papel)),x.ativo?'Ativo':'Sem acesso hoje']}))
   +'<h3 style="margin-top:14px">O que cada papel pode</h3>'+geral+'<p class="sub">Auditor entra por convite com prazo e vê CPF e PIS mascarados. O papel Somente relatórios não vê folha nem dados pessoais de empregados.</p>'
   +(adm?'<h3 style="margin-top:14px">Dar ou tirar papel</h3><div class="grid"><label>Pessoa<select id="eq-p">'+pessoas.map(function(x){return '<option value="'+esc(x.user_id)+'">'+esc(x.nome)+' ('+esc(rot(x.papel))+')</option>'}).join('')+'</select></label><label>Papel<select id="eq-papel">'+atrib.map(function(x){return '<option value="'+esc(x.codigo)+'">'+esc(x.nome)+'</option>'}).join('')+'</select></label></div><button class="bt" id="eq-dar">Dar este papel</button> <button class="bt" id="eq-tirar">Tirar o papel da pessoa</button><p class="sub">Papel de contador exige que a pessoa já tenha ligado o segundo fator. Tudo fica registrado na trilha.</p>'
     +'<h3 style="margin-top:14px">Nome de outra pessoa</h3><div class="grid"><label>Pessoa<select id="eq-n-p">'+pessoas.map(function(x){return '<option value="'+esc(x.user_id)+'">'+esc(x.nome)+'</option>'}).join('')+'</select></label><label>Nome<input id="eq-n-nome" maxlength="60"></label></div><button class="bt" id="eq-n-ok">Salvar o nome</button>'
     +'<h3 style="margin-top:14px">Administrador reserva</h3><p class="sub">O reserva não tem poder nenhum enquanto o titular está ativo. Se o titular avisar que vai se ausentar, o reserva assume até a data final.</p><div class="grid"><label>Reserva<select id="eq-r">'+pessoas.map(function(x){return '<option value="'+esc(x.user_id)+'">'+esc(x.nome)+'</option>'}).join('')+'</select></label></div><button class="bt" id="eq-r-ok">Definir como reserva</button> <button class="bt" id="eq-r-no">Tirar o reserva</button>'
     +'<div class="grid" style="margin-top:8px"><label>Vou me ausentar até<input type="date" id="eq-a-ate"></label><label>Motivo<input id="eq-a-m" maxlength="120"></label></div><button class="bt" id="eq-a-ok">Avisar ausência</button> <button class="bt" id="eq-a-fim">Encerrar ausência</button>':'');
  var bt=function(id,f){if($(id))$(id).onclick=function(){c.ok(async function(){await f();c.desenha()})}};
  bt('eq-nome-ok',async function(){await P.definirMeuNome($('eq-nome').value);c.aviso('Nome salvo.')});
  bt('eq-dar',async function(){if(!$('eq-p').value)throw c.avisoTela('Escolha a pessoa.');await P.conceder(c.EMP,$('eq-p').value,$('eq-papel').value);c.aviso('Papel concedido.')});
  bt('eq-tirar',async function(){if(!$('eq-p').value)throw c.avisoTela('Escolha a pessoa.');var n=await P.revogar(c.EMP,$('eq-p').value);c.aviso(+n>0?'Papel retirado.':'Essa pessoa não tinha papel gravado.')});
  bt('eq-n-ok',async function(){if(!$('eq-n-p').value)throw c.avisoTela('Escolha a pessoa.');await P.definirNomeEquipe($('eq-n-p').value,$('eq-n-nome').value);c.aviso('Nome salvo.')});
  bt('eq-r-ok',async function(){if(!$('eq-r').value)throw c.avisoTela('Escolha a pessoa.');await P.definirReserva($('eq-r').value);c.aviso('Administrador reserva definido.')});
  bt('eq-r-no',async function(){var n=await P.removerReserva();c.aviso(+n>0?'Reserva retirado.':'Não havia reserva definido.')});
  bt('eq-a-ok',async function(){if(!$('eq-a-ate').value)throw c.avisoTela('Informe até quando vai se ausentar.');await P.declararAusencia($('eq-a-ate').value,$('eq-a-m').value);c.aviso('Ausência registrada. O reserva assume até essa data.')});
  bt('eq-a-fim',async function(){var n=await P.encerrarAusencia();c.aviso(+n>0?'Ausência encerrada.':'Não havia ausência aberta.')});
});
})();
