// Motivo por LISTA + explicação curta (D-10, decidida pelo Demerval em 12/12/2026). Sem mexer em cada tela: todo campo de motivo de ação de risco, identificado pelo id, ganha uma lista de categorias ao lado e passa a
// DEVOLVER "[codigo] explicacao" em .value. O banco (migração 212) confere: sem categoria válida e explicação (10 letras e 2 palavras; 30 em "outro"), a ação inteira é desfeita.
// A lista abaixo é a MESMA da tabela pj_motivo_categoria (testes/motivo-lista-212.test.js e navegador-motivo-lista conferem); o contador pode renomear no banco.
(function(){
'use strict';
var CATEGORIAS=[['erro_digitacao','Erro de digitação'],['valor_ou_data','Valor ou data errados'],['duplicidade','Lançamento ou nota em duplicidade'],['documento_corrigido','Cliente enviou documento corrigido'],['pedido_cliente','Pedido do cliente'],
 ['exigencia_fiscal','Exigência da Receita, do município ou do conselho'],['correcao_contador','Correção determinada pelo contador'],['mudanca_cadastro','Mudança de cadastro (regime, CNAE, sócio, endereço)'],['equipe','Troca ou saída de pessoa da equipe'],
 ['encerramento','Encerramento ou saída do cliente'],['outro','Outro motivo (explique bem)']];
// campos de motivo das ações de risco (id da tela -> mesma regra do banco)
var IDS=['m-mot','fa-mot','ce-mot','si-mot','e-mot','bd-ev-mot','h-fmt','bd-fc-motivo','bd-x-mot'];
var nat=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
function melhora(inp){
  if(!inp||inp.__motivoLista)return;inp.__motivoLista=true;
  var sel=document.createElement('select');sel.id=inp.id+'-cat';sel.setAttribute('aria-label','Motivo (escolha na lista)');sel.style.cssText='display:block;width:100%;margin-bottom:4px;min-height:44px';
  sel.innerHTML='<option value="">Escolha o motivo na lista…</option>'+CATEGORIAS.map(function(c){return '<option value="'+c[0]+'">'+c[1]+'</option>'}).join('');
  inp.parentNode.insertBefore(sel,inp);inp.placeholder='explique em poucas palavras (10 letras ou mais)';
  Object.defineProperty(inp,'value',{configurable:true,
    get:function(){var t=nat.get.call(this),c=sel.value,x=String(t).trim();return (c&&x)?'['+c+'] '+x:t},   // sem explicação, devolve só o texto (vazio): a tela recusa por tamanho, em vez de aceitar "[categoria] "
    set:function(v){if(v===''||v==null){sel.value=''}nat.set.call(this,v===''||v==null?'':String(v).replace(/^\[[a-z_]+\]\s*/,''))}});
}
function varre(){IDS.forEach(function(id){var e=document.getElementById(id);if(e&&e.tagName==='INPUT')melhora(e)})}
function inicia(){varre();new MutationObserver(varre).observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
window.MotivoLista={categorias:CATEGORIAS,ids:IDS};
})();
