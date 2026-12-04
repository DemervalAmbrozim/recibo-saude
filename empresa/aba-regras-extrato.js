// Aba "Regras do extrato" do livro do contador (04/12/2026, migração 138). RASCUNHO: a migração só existe no PC até o "pode rodar" do dono; sem ela a aba avisa que o módulo ainda não está ligado.
// O que faz: cadastrar, testar (sem gravar), editar e desativar regras do extrato; mostrar as PROPOSTAS (regra ou memória da própria empresa) para o contador confirmar uma a uma; e listar as conciliações com a ORIGEM
// (regra, correspondência, memória, manual). A regra só propõe: nada é lançado nem baixado até o contador clicar em Confirmar. Depende de regras-extrato.js (motor puro) e de LivroApi (livro.js).
(function(){
'use strict';
if(!window.LivroApi||!window.RegrasExtrato)return;
var A=window.LivroApi,RE=window.RegrasExtrato;
// Traduções das mensagens do banco (cópia de projeto/matriz-2026-12-04/traducoes-regras-extrato.json; o teste confere que as duas listas são iguais).
var ERROS_REGRAS={"a divisao nao pode repetir a conta":"A divisão não pode repetir a mesma conta.","a divisao por percentual precisa somar 100":"A divisão por percentual precisa somar exatamente 100%.","a divisao precisa de 2 a 10 contas":"A divisão precisa de 2 a 10 contas, cada uma com percentual maior que zero e até 2 casas decimais.","a memoria nao tem sugestao para este movimento":"A memória não tem sugestão para este movimento: nesta empresa, esse histórico ainda não foi classificado.","a origem regra pede a regra aplicada":"Quando a origem é \"regra\", é preciso informar a regra aplicada (e só nesse caso).","a regra combina as condicoes por todas ou por qualquer":"Escolha como combinar as condições: todas ou qualquer uma.","a regra informada nao existe ou esta desativada":"Essa regra não existe nesta empresa ou está desativada.","a regra informada nao se aplica a este movimento":"Essa regra não se aplica a este movimento do extrato.","a regra nao lanca em conta de banco ou caixa":"A regra não lança em conta de banco ou caixa. Para mover dinheiro entre contas suas, use a transferência entre contas.","a regra precisa de 1 a 10 condicoes de texto":"A regra precisa de 1 a 10 condições sobre o texto do histórico.","condicao de texto invalida":"Condição de texto inválida: escolha igual, contém ou começa com, e um texto de 3 a 80 caracteres.","este movimento ja tem conciliacao ativa":"Este movimento já está conciliado. Desfaça a conciliação (com motivo) antes de refazer.","este movimento ja tem lancamento no livro":"Este movimento já tem lançamento no livro. Estorne o lançamento antes de confirmar de novo, para não contar duas vezes.","informe a conta do banco para lancar o movimento":"Informe a conta do banco (1.1.1.xx) para lançar este movimento.","informe uma conta de destino ou a divisao por percentual":"Informe uma conta de destino ou a divisão por percentual, não os dois.","ja existe regra do extrato com este nome":"Já existe uma regra com este nome nesta empresa.","movimento do extrato nao encontrado nesta empresa":"Movimento do extrato não encontrado nesta empresa.","nome da regra: de 3 a 80 caracteres":"O nome da regra precisa ter de 3 a 80 caracteres.","origem da conciliacao invalida":"Origem da conciliação inválida (regra, correspondência, memória ou manual).","os destinos nao fecham o valor do movimento":"A soma dos destinos precisa fechar o valor do movimento, ao centavo.","prioridade da regra: de 1 a 9999":"A prioridade da regra vai de 1 a 9999 (número menor = a regra vale primeiro).","regra do extrato invalida":"Regra do extrato inválida.","regra do extrato ja desativada":"Esta regra já está desativada.","regra do extrato nao encontrada nesta empresa":"Regra não encontrada nesta empresa.","regra do extrato nao muda de empresa":"Uma regra não muda de empresa.","regra do extrato nao se apaga":"Regra do extrato não se apaga: desative.","sentido da regra: credito ou debito":"O sentido da regra é crédito (entrada) ou débito (saída).","so o contador gerencia as regras do extrato":"Só o contador da empresa cria, edita ou desativa regras do extrato.","valor minimo e maximo da regra invalidos":"Valor mínimo e máximo inválidos: o máximo não pode ser menor que o mínimo."};
function tr(e){var s=String((e&&e.message)||e||'');var k=Object.keys(ERROS_REGRAS).filter(function(x){return s.indexOf(x)>=0})[0];if(k)return ERROS_REGRAS[k];
  if(/Could not find the function|PGRST202|PGRST205|does not exist|schema cache|column .*origem/i.test(s))return 'O módulo de regras do extrato ainda não está ligado no servidor.';
  return window.traduzErroPj?window.traduzErroPj(e):s}
function num(v){var t=String(v==null?'':v).trim();if(!t)return null;t=t.replace(/R\$\s*/i,'').replace(/\./g,'').replace(',','.');var x=+t;return isFinite(x)?x:NaN}
var ORIGEM_TXT={regra:'Regra',correspondencia:'Correspondência',memoria:'Memória',manual:'Manual'};
var DATA=function(d){return String(d||'').slice(0,10).split('-').reverse().join('/')};

// Monta o HTML da aba (função pura: recebe o estado e o ambiente de apoio c = {esc, R, tabela}); testável sem navegador.
function html(st,c){var esc=c.esc,R=c.R,tabela=c.tabela,contas=st.contas||[],regras=st.regras||[];
  var optC=function(sel){return '<option value="">— escolha a conta —</option>'+contas.map(function(x){return '<option value="'+esc(x.codigo)+'"'+(sel===x.codigo?' selected':'')+'>'+esc(x.codigo+' '+x.nome)+'</option>'}).join('')};
  var nomeC={};contas.forEach(function(x){nomeC[x.codigo]=x.nome});
  var ed=st.editando||null,vd=function(k,pad){return ed&&ed[k]!=null?ed[k]:pad};
  var cs=(ed&&ed.condicoes)||[],dv=(ed&&ed.divisao)||[],mostraDiv=!!(ed&&ed.divisao&&ed.divisao.length);
  var linhaCond=function(i){var q=cs[i-1]||{};return '<div class="grid"><label>'+(i===1?'Condição 1: o histórico do banco…':'Condição '+i+' (opcional)')+'<select id="f-op'+i+'"><option value="contem"'+(q.op==='contem'||!q.op?' selected':'')+'>contém</option><option value="comeca"'+(q.op==='comeca'?' selected':'')+'>começa com</option><option value="igual"'+(q.op==='igual'?' selected':'')+'>é igual a</option></select></label><label>Texto (3 letras ou mais)<input id="f-tx'+i+'" value="'+esc(q.texto||'')+'" maxlength="80" autocomplete="off"></label></div>'};
  var linhaDiv=function(i){var q=dv[i-1]||{};return '<div class="grid"><label>Conta '+i+'<select id="f-dc'+i+'">'+optC(q.conta)+'</select></label><label>Percentual %<input id="f-dp'+i+'" inputmode="decimal" value="'+esc(q.percentual==null?'':String(q.percentual).replace('.',','))+'"></label></div>'};
  var h='<h2>Regras do extrato</h2><p class="sub">Uma regra diz: &quot;quando o texto do extrato for assim, sugira esta conta&quot;. Ela <b>só sugere</b>: nada é lançado nem baixado até você confirmar. Vale só para esta empresa. Só o contador cria, edita ou desativa.</p>';
  if(st.erro)return h+'<p class="msg erro" role="alert">'+esc(st.erro)+'</p>';
  h+='<h3 style="margin-top:12px">'+(ed?'Editar a regra':'Nova regra')+'</h3><div id="f-form">'
   +'<div class="grid"><label>Nome da regra<input id="f-nome" value="'+esc(vd('nome',''))+'" maxlength="80" autocomplete="off"></label><label>Prioridade (1 a 9999; número menor vale primeiro)<input id="f-prio" inputmode="numeric" value="'+esc(vd('prioridade',100))+'"></label>'
   +'<label>Combinar as condições<select id="f-modo"><option value="todas"'+(vd('modo','todas')==='todas'?' selected':'')+'>todas precisam valer</option><option value="qualquer"'+(vd('modo','todas')==='qualquer'?' selected':'')+'>basta uma valer</option></select></label></div>'
   +linhaCond(1)+linhaCond(2)+linhaCond(3)
   +'<div class="grid"><label>Valor mínimo (R$, opcional)<input id="f-vmin" inputmode="decimal" value="'+esc(vd('valor_min',''))+'"></label><label>Valor máximo (R$, opcional)<input id="f-vmax" inputmode="decimal" value="'+esc(vd('valor_max',''))+'"></label>'
   +'<label>Sentido<select id="f-sent"><option value="">entrada ou saída</option><option value="debito"'+(vd('sentido','')==='debito'?' selected':'')+'>só saída (débito)</option><option value="credito"'+(vd('sentido','')==='credito'?' selected':'')+'>só entrada (crédito)</option></select></label></div>'
   +'<div class="grid"><label>Destino<select id="f-dest"><option value="conta"'+(mostraDiv?'':' selected')+'>uma conta só</option><option value="divisao"'+(mostraDiv?' selected':'')+'>dividir por percentual</option></select></label><label>Conta de destino<select id="f-conta">'+optC(vd('conta_destino',''))+'</select></label></div>'
   +'<div id="f-divisao"><p class="sub">Se escolheu dividir: informe de 2 a 3 contas; os percentuais precisam somar 100.</p>'+linhaDiv(1)+linhaDiv(2)+linhaDiv(3)+'</div>'
   +'<p style="margin-top:10px"><button class="bt" id="f-testar" type="button">Testar sem salvar</button> <button class="bt pri" id="f-salvar" type="button">'+(ed?'Salvar alterações':'Salvar regra')+'</button>'+(ed?' <button class="bt" id="f-cancela" type="button">Cancelar edição</button>':'')+'</p><div id="f-teste" aria-live="polite"></div></div>';
  var quando=function(r){var q=(r.condicoes||[]).map(function(x){return RE.OPS[x.op]+' &quot;'+esc(x.texto)+'&quot;'}).join(r.modo==='qualquer'?' <b>ou</b> ':' <b>e</b> ');
    var ex=[];if(r.sentido)ex.push(r.sentido==='debito'?'saída':'entrada');if(r.valor_min!=null)ex.push('a partir de '+R(r.valor_min));if(r.valor_max!=null)ex.push('até '+R(r.valor_max));return q+(ex.length?' · '+ex.join(' · '):'')};
  var dest=function(r){return r.conta_destino?esc(r.conta_destino+' '+(nomeC[r.conta_destino]||'')):'dividir: '+(r.divisao||[]).map(function(x){return esc(x.percentual+'% '+x.conta)}).join(' / ')};
  h+='<h3 style="margin-top:16px">Regras desta empresa</h3>'+(regras.length?tabela(['Prioridade','Nome','Quando','Destino','Situação','Ações'],regras.map(function(r){return [esc(r.prioridade),esc(r.nome),quando(r),dest(r),r.ativa?'ativa':'<span class="sub">desativada</span>',
    '<button class="bt" type="button" data-ed="'+esc(r.id)+'">Editar</button> '+(r.ativa?'<button class="bt" type="button" data-off="'+esc(r.id)+'">Desativar</button>':'<button class="bt" type="button" data-on="'+esc(r.id)+'">Reativar</button>')]}),[0]):'<p class="sub">Nenhuma regra ainda.</p>');
  // propostas (regra ou memória): confirmar grava; nada é automático
  var ps=st.propostas||[];
  h+='<h3 style="margin-top:16px">Propostas para você confirmar</h3><p class="sub">Movimentos do extrato ainda sem conciliação. Confira o porquê de cada sugestão e confirme. Só ao confirmar o sistema lança no livro e concilia.</p>';
  if(ps.length){h+='<label style="max-width:420px">Conta do banco do lançamento<select id="p-banco">'+(st.bancos||[]).map(function(b){return '<option value="'+esc(b.codigo)+'">'+esc(b.codigo+' '+b.nome)+'</option>'}).join('')+'</select></label>'
    +tabela(['Data','Histórico do banco','Valor','Origem','Por quê','Destino','Confirmar'],ps.map(function(p,i){var o=p.origem;return [esc(DATA(p.linha.data)),esc(p.linha.descricao),R(p.linha.valor),'<span class="pill">'+esc(ORIGEM_TXT[o]||o)+'</span>',esc(p.explicacao),
      esc(p.destinos.map(function(d){return (p.destinos.length>1?d.percentual+'% · ':'')+d.conta+' '+(nomeC[d.conta]||'')+(p.destinos.length>1?' ('+R(d.valor)+')':'')}).join(' / ')),'<button class="bt pri" type="button" data-conf="'+i+'">Confirmar</button>']}),[2])}
  else h+='<p class="sub">Nenhuma proposta agora: ou não há movimento pendente, ou nenhuma regra nem memória se aplica. Use a aba Conciliar para os demais.</p>';
  if(st.semSugestao)h+='<p class="sub" style="margin-top:6px">'+esc(st.semSugestao)+' movimento(s) pendente(s) sem regra nem memória: concilie na aba Conciliar.</p>';
  // conciliações com a origem
  var cf=st.conciliacoes||[],fo=st.filtroOrigem||'';
  h+='<h3 style="margin-top:16px">Conciliações feitas, com a origem</h3><label style="max-width:320px">Mostrar<select id="o-filtro"><option value="">todas as origens</option>'+['regra','correspondencia','memoria','manual'].map(function(o){return '<option value="'+o+'"'+(fo===o?' selected':'')+'>'+ORIGEM_TXT[o]+'</option>'}).join('')+'</select></label>';
  var lista=cf.filter(function(x){return !fo||x.origem===fo});
  h+=lista.length?tabela(['Data','Histórico do banco','Valor','Origem','Regra aplicada','Situação'],lista.map(function(x){var it=x.pj_extrato_item||{},ra=x.regra_aplicada||null;
    return [esc(DATA(it.data)),esc(it.descricao||''),R(x.valor),'<span class="pill">'+esc(ORIGEM_TXT[x.origem]||x.origem||'Manual')+'</span>',ra&&ra.nome?esc(ra.nome+' (prioridade '+ra.prioridade+')'):ra&&ra.tipo==='memoria'?esc('memória: '+ra.conta+', '+ra.usos+' uso(s)'):'<span class="sub">—</span>',x.desfeita_em?'desfeita':'ativa']}),[2]):'<p class="sub">Nenhuma conciliação'+(fo?' com essa origem':'')+' ainda.</p>';
  return h}

// monta a regra a partir do formulário
function defDoForm($){var conds=[1,2,3].map(function(i){return {op:$('f-op'+i).value,texto:String($('f-tx'+i).value||'').trim()}}).filter(function(x){return x.texto});
  var d={nome:String($('f-nome').value||'').trim(),prioridade:num($('f-prio').value)||100,modo:$('f-modo').value,condicoes:conds,valor_min:num($('f-vmin').value),valor_max:num($('f-vmax').value),sentido:$('f-sent').value||null,conta_destino:null,divisao:null};
  if($('f-dest').value==='divisao'){d.divisao=[1,2,3].map(function(i){return {conta:$('f-dc'+i).value,percentual:num($('f-dp'+i).value)}}).filter(function(x){return x.conta||(x.percentual!=null)})}
  else d.conta_destino=$('f-conta').value||null;
  return d}

A.registra('regras-extrato','Regras do extrato',async function(){var c=A.ctx(),$=c.$,esc=c.esc,R=c.R,sb=c.sb,EMP=c.EMP,st={regras:[],contas:[],propostas:[],bancos:[],conciliacoes:[],editando:null,filtroOrigem:'',erro:''};
  var rpc=async function(nome,args){var r=await sb.rpc(nome,args);if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  var plano=await c.tenta(function(){return c.DB.planoDaEmpresa(EMP)},[]);
  var temFilha=function(cod){return plano.some(function(g){return g.codigo.indexOf(cod+'.')===0})};
  st.contas=plano.filter(function(x){return x.ativa&&!temFilha(x.codigo)&&x.codigo.indexOf('1.1.1.')!==0&&/^[1-3]\./.test(x.codigo)}).map(function(x){return {codigo:x.codigo,nome:x.nome}});
  st.bancos=plano.filter(function(x){return x.ativa&&!temFilha(x.codigo)&&x.codigo.indexOf('1.1.1.')===0}).map(function(x){return {codigo:x.codigo,nome:x.nome}});
  async function carrega(){try{var rr=await sb.from('pj_regra_extrato').select('*').eq('empresa_id',EMP).order('prioridade').order('criado_em');if(rr&&rr.error)throw new Error(rr.error.message);st.regras=(rr&&rr.data)||[];st.erro=''}
    catch(e){st.erro=tr(e);return}
    var mv=await c.tenta(function(){return c.DB.movimentosPendentes(EMP)},[]);
    var ap=RE.aplicarRegras(mv,st.regras,{nomeConta:Object.fromEntries(st.contas.map(function(x){return [x.codigo,x.nome]}))});st.propostas=ap.propostas;
    // memória da própria empresa para quem ficou sem regra (até 15 movimentos por vez, para não pesar)
    var sem=ap.semRegra.slice(0,15),usados=0;
    for(var i=0;i<sem.length;i++){var m=await c.tenta(function(){return rpc('pj_memoria_extrato',{emp:EMP,p_item:sem[i].id})},[]);m=Array.isArray(m)?m[0]:m;
      if(m&&m.conta){usados++;st.propostas.push({linha:sem[i],origem:'memoria',destinos:[{conta:m.conta,percentual:100,valor:Math.abs(+sem[i].valor)}],explicacao:m.explicacao+(m.confianca==='ambigua'?' Atenção: há mais de uma conta no passado, confira.':''),confirmar:true,baixa:false})}}
    st.semSugestao=ap.semRegra.length-usados;
    var cc=await c.tenta(function(){return sb.from('pj_conciliacao').select('id,valor,origem,regra_aplicada,desfeita_em,criado_em,pj_extrato_item(data,descricao)').eq('empresa_id',EMP).order('criado_em',{ascending:false}).limit(100).then(function(x){return x.data})},[]);st.conciliacoes=cc||[]}
  async function desenha(){$('tela').innerHTML=html(st,c);liga()}
  function aviso(t,erro){c.aviso(t,!!erro)}
  async function acao(f,okTxt){try{await f();if(okTxt)aviso(okTxt);await carrega();await desenha()}catch(e){aviso(tr(e),true)}}
  function liga(){if(st.erro)return;
    var dest=$('f-dest');if(dest)dest.onchange=function(){$('f-divisao').hidden=dest.value!=='divisao';$('f-conta').disabled=dest.value==='divisao'};if(dest)dest.onchange();
    if($('f-testar'))$('f-testar').onclick=async function(){var d=defDoForm($);if(st.editando)d.id=st.editando.id;try{var r=await rpc('pj_testar_regra_extrato',{emp:EMP,p_def:d,p_limite:10});r=r||[];
      var tot=r.length?+r[0].total_casam:0;$('f-teste').innerHTML='<p class="msg" role="status">Esta regra pegaria <b>'+tot+'</b> movimento(s) do extrato. Nada foi gravado.</p>'+(r.length?c.tabela(['Data','Histórico','Valor','Observação'],r.map(function(x){return [esc(DATA(x.item_data)),esc(x.item_descricao),R(x.item_valor),x.ja_conciliado?'já conciliado':x.regra_antes?'a regra "'+esc(x.regra_antes)+'" pega antes':'']}),[2]):'')}catch(e){$('f-teste').innerHTML='<p class="msg erro" role="alert">'+esc(tr(e))+'</p>'}};
    if($('f-salvar'))$('f-salvar').onclick=function(){var d=defDoForm($);acao(async function(){if(st.editando){await rpc('pj_editar_regra_extrato',{emp:EMP,p_id:st.editando.id,p_def:d});st.editando=null}else await rpc('pj_criar_regra_extrato',{emp:EMP,p_def:d})},'Regra salva.')};
    if($('f-cancela'))$('f-cancela').onclick=function(){st.editando=null;desenha()};
    var q=function(sel){return Array.prototype.slice.call($('tela').querySelectorAll(sel))};
    q('button[data-ed]').forEach(function(b){b.onclick=function(){st.editando=st.regras.filter(function(r){return r.id===b.getAttribute('data-ed')})[0]||null;desenha()}});
    q('button[data-off]').forEach(function(b){b.onclick=function(){acao(function(){return rpc('pj_desativar_regra_extrato',{emp:EMP,p_id:b.getAttribute('data-off')})},'Regra desativada.')}});
    q('button[data-on]').forEach(function(b){b.onclick=function(){var r=st.regras.filter(function(x){return x.id===b.getAttribute('data-on')})[0];acao(function(){return rpc('pj_editar_regra_extrato',{emp:EMP,p_id:r.id,p_def:Object.assign({},r,{ativa:true})})},'Regra reativada.')}});
    q('button[data-conf]').forEach(function(b){b.onclick=function(){var p=st.propostas[+b.getAttribute('data-conf')],banco=$('p-banco')&&$('p-banco').value;
      acao(function(){return rpc('pj_confirmar_proposta_extrato',{emp:EMP,p_item:p.linha.id,p_origem:p.origem,p_regra:p.origem==='regra'?p.regra.id:null,p_destinos:p.destinos.map(function(d){return {conta:d.conta,valor:d.valor}}),p_conta_banco:banco||null})},'Confirmado: lançado no livro e conciliado.')}});
    if($('o-filtro'))$('o-filtro').onchange=function(){st.filtroOrigem=$('o-filtro').value;desenha()}}
  await carrega();await desenha()});
window.AbaRegrasExtrato={html:html,defDoForm:defDoForm,tr:tr,ERROS_REGRAS:ERROS_REGRAS,num:num};
})();
