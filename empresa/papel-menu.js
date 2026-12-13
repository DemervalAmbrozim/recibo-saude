// Esconde abas e trava botões conforme o PAPEL de quem está logado (Sprint 03, 12/12/2026). Só a camada de TELA: quem manda é o banco (RLS e funções pj_*);
// aqui a pessoa simplesmente não vê o que não é dela. Usa as funções que já existem: pj_meu_papel e pj_minha_matriz (143), pelo papeis-db.js.
(function(g){
'use strict';
// aba do livro -> área da matriz de papéis (143)
var AREA={honorarios:'honorarios',tempo:'tempo',rastro:'auditoria',excecoes:'auditoria',gestor:'auditoria',acessos:'auditoria',
  folhalivro:'folha',pessoas:'folha',rubricas:'folha',notas:'fiscal',simples:'fiscal',apuracao:'fiscal',declopt:'fiscal',pagar:'conciliacao',conferencia:'conciliacao',auditoria:'auditoria',
  lancar:'livro',livro:'livro',meses:'livro',plano:'livro',lucros:'livro',bens:'livro',abertura:'livro',extrato:'conciliacao',conciliar:'conciliacao',reproc:'livro',baixabens:'livro',virada:'livro','regras-extrato':'conciliacao',recorrentes:'conciliacao'};
// abas que o auxiliar nunca vê (decisão do projeto: sem honorários, sem trilha de auditoria, sem painel do gestor), mesmo que a matriz mude
var SO_ADMIN_CONTADOR=['gestor','honorarios','rastro','acessos','auditoria'];
function chavesOcultas(papel,matriz){
  var ver={};(matriz||[]).forEach(function(m){ver[m.area]=!!m.ver});
  var out=[];Object.keys(AREA).forEach(function(k){if(matriz&&matriz.length&&ver[AREA[k]]===false)out.push(k)});
  if(papel==='auxiliar'||papel==='somente_relatorios')SO_ADMIN_CONTADOR.forEach(function(k){if(out.indexOf(k)<0)out.push(k)});
  if(papel==='auditor'&&out.indexOf('gestor')<0)out.push('gestor');
  return out}
// botões que GRAVAM (pelo texto); consulta, paginação, impressão e CSV continuam ligados ao auditor
var ESCREVE=/^(conciliar|abrir conta|encerrar|trazer|gravar|lan[cç]ar|salvar|estornar|fechar|reabrir|importar|aprovar|cancelar|excluir|remover|apagar|criar|registrar|cadastrar|conceder|revogar|oficializar|pagar|desfazer|mudar|definir|dispensar|confirmar|enviar|adicionar|incluir|corrigir|alimentar|habilitar|designar|ativar|inativar|contabilizar|abrir o m)/i;
function soLeitura(papel){return papel==='auditor'||papel==='somente_relatorios'}
function aplica(doc,papel,matriz){
  var ocultas=chavesOcultas(papel,matriz);
  var ab=doc.getElementById('abas');
  if(ab)Array.prototype.forEach.call(ab.querySelectorAll('button[data-a]'),function(b){var o=ocultas.indexOf(b.getAttribute('data-a'))>=0;if(o)b.setAttribute('data-papel-oculta','1');else if(b.removeAttribute)b.removeAttribute('data-papel-oculta')});
  if(doc.head&&doc.createElement&&!doc.getElementById('papel-menu-css')){var st=doc.createElement('style');st.id='papel-menu-css';st.textContent='#abas button[data-papel-oculta]{display:none!important}';doc.head.appendChild(st)}
  doc.documentElement.setAttribute('data-abas-ocultas',ocultas.join(','));
  doc.documentElement.setAttribute('data-papel',papel||'');
  if(soLeitura(papel)){var t=doc.getElementById('tela');if(t)Array.prototype.forEach.call(t.querySelectorAll('button, input[type=file]'),function(e){if(e.tagName==='INPUT'||ESCREVE.test(String(e.textContent||'').trim())){e.disabled=true;e.title='Seu papel só consulta: não grava nada.'}})}
  return ocultas}
var cache={};
async function atualiza(doc,ctx){
  var c=ctx();if(!c||!c.EMP||!g.criaPapeisDB)return;
  try{var P=g.criaPapeisDB(c.sb,{});var k=c.EMP;
    if(!cache[k])cache[k]={papel:await P.meuPapel(k),matriz:await P.minhaMatriz(k)};
    aplica(doc,cache[k].papel,cache[k].matriz)}catch(e){/* sem banco ou sem a migração 143: a tela fica como está; o banco recusa do mesmo jeito */}}
function liga(doc){
  if(!g.LivroApi)return;var pend=false,run=function(){if(pend)return;pend=true;setTimeout(function(){pend=false;atualiza(doc,g.LivroApi.ctx)},30)};
  var ab=doc.getElementById('abas'),t=doc.getElementById('tela');
  if(g.MutationObserver){if(ab)new g.MutationObserver(run).observe(ab,{childList:true});if(t)new g.MutationObserver(run).observe(t,{childList:true})}
  run()}
g.PapelMenu={ESCREVE:ESCREVE,chavesOcultas:chavesOcultas,aplica:aplica,soLeitura:soLeitura,AREA:AREA};
if(typeof document!=='undefined'&&document.getElementById&&document.getElementById('abas')){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){liga(document)});else liga(document)}
if(typeof module!=='undefined')module.exports=g.PapelMenu;
})(typeof window!=='undefined'?window:globalThis);
