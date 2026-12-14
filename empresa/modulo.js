// Um módulo numa página só (pedido 29, 29/11/2026): Cadastros > Movimento do mês > Fechamento > Relatórios e envio.
// Não refaz cálculo nenhum: mostra aqui dentro as telas que já existiam, cada uma só com o pedaço escolhido (mesmo site, mesma sessão).
// A página diz qual módulo é em <body data-modulo="folha|fiscal|contabil|escritorio">.
(function(){
'use strict';
const $=i=>document.getElementById(i);
const FE=(id,nome,passo)=>({id,nome,pag:'folha-empresa.html',passo});
const MOD=(id,nome,aba,cartoes,banco)=>({id,nome,pag:'telas.html',aba,cartoes,banco});
const LIV=(id,nome,chave)=>({id,nome,pag:'livro.html',chave,banco:true});
const CAD=(id,nome)=>({id,nome,pag:'cadastros.html'});
const MODULOS={folha:{nome:'Folha',etapas:[
  {id:'cadastros',nome:'Cadastros',itens:[FE('empresa','Empresa',0),FE('pessoas','Funcionários e sócios',1),FE('rubricas','Rubricas',2),
    MOD('banco-empregado','Cadastrar empregado','folha',['Cadastrar empregado'],true),LIV('banco-pessoas','Pessoas e dependentes','pessoas'),LIV('banco-rubricas','Rubricas oficiais','rubricas'),MOD('banco-socios','Sócios','soc',['Sócios no banco'],true)]},
  {id:'movimento',nome:'Movimento do mês',itens:[FE('lancamentos','Lançamentos do mês',3),MOD('faltas','Faltas','folha',['Lançar falta']),MOD('escalas','Escalas e plantões','folha',['Escalas e plantões']),
    MOD('verbas','Férias, rescisão e outras verbas','vex'),MOD('simular','Simular uma folha','folha',['Simular folha']),
    MOD('banco-lancamentos','Lançamentos e competência','folha',['#bd-lc-card'],true),MOD('afastamentos','Afastamentos','pai',['#afast'],true)]},
  {id:'fechamento',nome:'Fechamento',itens:[FE('calcular','Calcular e holerite',4),FE('fechar','Fechar e apurar',5),MOD('lote','Folha em lote','pai',['#lote']),
    MOD('banco-guardar','Guardar folha do mês','folha',['Guardar folha do mês'],true)]},
  {id:'envio',nome:'Relatórios e envio',itens:[MOD('esocial','eSocial','esc'),MOD('guias','Vencimentos e guias','cal',['Vencimentos parametrizáveis','Guias do mês']),MOD('informe','Informe anual do sócio','soc',['Informe anual do sócio']),
    Object.assign(LIV('contabilidade','Folha na contabilidade','folhalivro'),{banco:false})]}]},
  contabil:{nome:'Contábil',etapas:[
  {id:'cadastros',nome:'Cadastros',itens:[LIV('plano','Plano de contas','plano'),LIV('bens','Bens e antecipadas','bens'),LIV('abertura','Balanço de abertura','abertura')]},
  {id:'movimento',nome:'Movimento do mês',itens:[MOD('conciliacao','Conciliação (exemplo)','conc'),LIV('lancar','Lançar','lancar'),LIV('extrato','Extrato do banco','extrato'),LIV('conciliar','Conciliar','conciliar'),LIV('pagar','Contas a pagar','pagar')]},
  {id:'fechamento',nome:'Fechamento',itens:[LIV('conferir','Conferir o livro','auditor'),LIV('excecoes','Por exceção','excecoes'),LIV('meses','Fechar os meses','meses'),LIV('virada-ano','Virada de ano (novo exercício)','virada'),LIV('reprocesso','Reprocesso e pessoas','reproc')]},
  {id:'envio',nome:'Relatórios e envio',itens:[MOD('resumo','Resumo do mês','res'),MOD('lucros-prolabore','Lucros e pró-labore','luc'),MOD('exportar','Exportar para outro sistema','cal',['#exp']),
    LIV('livro','Livro','livro'),LIV('relatorios','Balanço e resultado','rel'),LIV('lucros-ano','Lucros e ano','lucros'),LIV('rastro','Rastro','rastro'),LIV('auditor-acesso','Acesso do auditor','acessos')]}]},
  escritorio:{nome:'Escritório',etapas:[
  {id:'cadastros',nome:'Cadastros',itens:[MOD('importar','Importar a carteira (planilha)','cal',['#imp']),MOD('carteira','Carteira de clientes','pai',['Carteira no banco'],true),LIV('contrato','Contrato e solicitações','cliente')]},
  {id:'movimento',nome:'Movimento do mês',itens:[MOD('prioridades','Fila de prioridades','pai',['Painel do contador']),MOD('abertura','Abertura de empresa','abre'),MOD('entrada','Entrada com CNPJ','dia'),MOD('eventos','Eventos da empresa','eve'),
    MOD('mensagens','Mensagens e documentos','msg'),MOD('zap','Mensagens do WhatsApp','zap'),LIV('tarefas','Tarefas','tarefas'),LIV('ciclo','Ciclo do cliente','ciclo')]},
  {id:'fechamento',nome:'Fechamento',itens:[MOD('virada','Autônomo vira empresa · Baixa da empresa','vir'),LIV('distrato','Distrato','distrato')]},
  {id:'envio',nome:'Relatórios e envio',itens:[MOD('plano-ano','Plano do ano','pla'),MOD('simulacao','Simulação autônomo ou empresa','sim'),MOD('capacidade','Capacidade do escritório','pai',['#escala']),MOD('trilha','Trilha de auditoria','pai',['#audit'],true)]}]},
  fiscal:{nome:'Fiscal',etapas:[
  {id:'cadastros',nome:'Cadastros',itens:[MOD('cnae','CNAE e tributação','cna'),CAD('parceiros','Clientes, fornecedores e produtos')]},
  {id:'movimento',nome:'Movimento do mês',itens:[LIV('notas','Notas e serviços da empresa','notas'),MOD('retencao','Serviços tomados com retenção','cal',['#r2010'])]},
  {id:'fechamento',nome:'Fechamento',itens:[MOD('sem-movimento','Empresa sem movimento','cal',['Empresa sem movimento']),MOD('obrigacoes','Obrigações e fila do dia','cal',['Obrigações acessórias','Fila do dia']),
    LIV('apuracao','Apuração do Simples','apuracao'),LIV('reforma','Simples e reforma (IBS e CBS)','simples')]},
  {id:'envio',nome:'Relatórios e envio',itens:[MOD('vencimentos','Vencimentos','cal',['Vencimentos parametrizáveis','Calendário fiscal']),MOD('guias','Guias do mês','cal',['Guias do mês']),MOD('reinf','EFD-Reinf, ECD e ECF','cal',['#reinf']),
    MOD('monitor','Monitor fiscal','cal',['#monitor']),LIV('defis','Histórico e DEFIS','historico'),LIV('optante','Declaração de optante','declopt')]}]}};
const M=MODULOS[document.body.dataset.modulo]||MODULOS.folha,ETAPAS=M.etapas;
const TODOS=ETAPAS.flatMap(e=>e.itens.map(i=>Object.assign(i,{etapa:e.id})));
let atual=TODOS[0],vez=0;
const quadro=$('quadro');
// a tela de dentro só vale quando já é a página pedida (a anterior continua no quadro enquanto a nova carrega)
const certa=(d,pag)=>!!d&&!!d.body&&d.location.pathname.endsWith('/'+pag);
function aviso(t){$('nota').textContent=t||'';$('nota').hidden=!t}

function desenha(){
  $('etapas').innerHTML=ETAPAS.map(e=>'<button type="button" role="tab" data-etapa="'+e.id+'" aria-selected="'+(e.id===atual.etapa)+'">'+e.nome+'</button>').join('');
  const its=ETAPAS.find(e=>e.id===atual.etapa).itens,b=i=>'<button type="button" data-item="'+i.id+'" aria-current="'+(i===atual?'true':'false')+'">'+i.nome+'</button>',nb=its.filter(i=>i.banco);
  $('itens').innerHTML=(nb.length?'<p class="sub grupo"><b>Ensaio no seu navegador</b> (simulação: nada daqui vai para o banco oficial):</p>':'')+'<div class="chips">'+its.filter(i=>!i.banco).map(b).join('')+'</div>'+(nb.length?'<p class="sub grupo"><b>Banco oficial da empresa</b> (grava de verdade; pede entrada com o 2º fator'+(nb.length<its.length&&M===MODULOS.folha?'; ainda separado da folha acima':'')+'):</p><div class="chips">'+nb.map(b).join('')+'</div>':'')}

// espera a tela de dentro montar o que precisa (algumas montam depois de consultar o banco)
function espera(fn,ms,n){return new Promise(res=>{const fim=Date.now()+ms;(function olha(){if(n!==vez)return res(null);let r=null;try{r=fn()}catch(e){r=null}
  if(r)return res(r);if(Date.now()>fim)return res(null);setTimeout(olha,100)})()})}
const BASE='html.quadro body{padding:0 2px 16px!important;min-height:0!important}html.quadro main{max-width:none!important}';
const CSS={'telas.html':'html.quadro main>*:not(section.on):not(#cx){display:none!important}html.quadro section.on>*:not(.q-on){display:none!important}',
  'folha-empresa.html':'html.quadro header,html.quadro #passos{display:none!important}',
  'livro.html':'html.quadro header,html.quadro #abas{display:none!important}',
  'cadastros.html':'html.quadro header{display:none!important}'};
function ajustaAltura(d){const h=Math.ceil(d.body.getBoundingClientRect().height)+24;if(h>60&&Math.abs(h-parseInt(quadro.style.height||0,10))>2)quadro.style.height=h+'px'}
function prepara(d){if(d.getElementById('quadro-css'))return;d.documentElement.classList.add('quadro');
  const s=d.createElement('style');s.id='quadro-css';s.textContent=BASE+(CSS[atual.pag]||'');d.head.appendChild(s);
  if(d.defaultView.ResizeObserver)new d.defaultView.ResizeObserver(()=>ajustaAltura(d)).observe(d.body)}

async function mostra(item,n){const d=quadro.contentDocument;if(!certa(d,item.pag))return;prepara(d);
  if(item.passo!=null){const bt=await espera(()=>d.querySelector('#passos [data-p="'+item.passo+'"]'),5000,n);if(n!==vez)return;
    if(!bt)return aviso('Não consegui abrir este passo. Recarregue a página.');
    if(bt.getAttribute('aria-selected')!=='true')bt.click();
    if(!quadro.__segue){quadro.__segue=true;new d.defaultView.MutationObserver(()=>{const s=d.querySelector('#passos [aria-selected="true"]');if(!s||atual.passo==null)return;
      const alvo=TODOS.find(i=>i.passo===+s.dataset.p);if(alvo&&alvo!==atual){atual=alvo;desenha();grava()}}).observe(d.getElementById('passos'),{childList:true,subtree:true,attributes:true})}}
  else if(item.aba){const bt=await espera(()=>d.querySelector('#abas button[data-t="'+item.aba+'"]'),5000,n);if(n!==vez)return;if(!bt&&(d.documentElement.getAttribute('data-abas-ocultas')||'').split(',').indexOf(item.aba)>=0)return aviso('Seu papel não tem acesso a esta tela.');if(!bt)return aviso('Não consegui abrir esta tela. Recarregue a página.');bt.click();
    const sec=d.getElementById('t-'+item.aba);let achou=0,visivel=0;
    for(const c of sec.children){const h=c.querySelector('h2');const q=!item.cartoes||item.cartoes.some(k=>k[0]==='#'?'#'+c.id===k:(h&&h.textContent.trim().startsWith(k)));
      c.classList.toggle('q-on',q);if(q){achou++;if(!c.hidden)visivel++}}
    if(!achou)aviso('Não encontrei esta parte na tela. Avise o Hexa.');
    else if(!visivel)aviso('Esta parte aparece depois de entrar com o 2º fator e escolher a empresa.')}
  else if(item.chave){const bt=await espera(()=>d.querySelector('#abas button[data-a="'+item.chave+'"]'),6000,n);if(n!==vez)return;
    if(bt){await espera(()=>d.documentElement.getAttribute('data-papel')!==null||!(d.defaultView&&d.defaultView.PapelMenu),1500,n);if(n!==vez)return}   // 1ª carga do iframe: espera o menu por papel decidir o que esconde antes de clicar
    if(bt&&bt.hasAttribute('data-papel-oculta'))aviso('Seu papel não tem acesso a esta tela.');else if(bt)bt.click();else{aviso('Esta parte fica no livro da empresa. ');const l=document.createElement('a');l.href='../painel.html';l.textContent='Entre no painel com o 2º fator';$('nota').append(l,' e volte aqui.')}}
  quadro.style.visibility='visible';ajustaAltura(d)}

function grava(){try{history.replaceState(null,'','#'+atual.id)}catch(e){console.warn('[modulo]',e)}}
function abre(item){atual=item;const n=++vez;aviso('');desenha();grava();quadro.title=M.nome+': '+item.nome;
  const d=quadro.contentDocument;if(quadro.dataset.pag===item.pag&&certa(d,item.pag)&&d.getElementById('quadro-css')){mostra(item,n);return}
  quadro.dataset.pag=item.pag;quadro.style.visibility='hidden';quadro.__segue=false;quadro.src=item.pag}
quadro.addEventListener('load',()=>{if(quadro.dataset.pag)mostra(atual,vez)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.etapa)abre(ETAPAS.find(x=>x.id===b.dataset.etapa).itens[0]);
  else if(b.dataset.item)abre(TODOS.find(i=>i.id===b.dataset.item))});
window.addEventListener('hashchange',()=>{const i=TODOS.find(i=>i.id===location.hash.slice(1));if(i&&i!==atual)abre(i)});
abre(TODOS.find(i=>i.id===location.hash.slice(1))||TODOS[0]);
})();
