// Roteiro de registro pelo portal do estado (29/11/2026, pedido 24). Um estado por item de ROTEIROS: acrescentar UF = acrescentar dados.
// ES: Manual de Registro de Sociedade Empresária LTDA (constituição) da JUCEES, arquivo de 03/2023, lido em 29/11/2026. Conferir se há versão mais nova.
// Vale para ABERTURA de LTDA na Junta. Sociedade simples em cartório, alteração e baixa ainda não estão aqui.
(function(){
const ROTEIROS={ES:{nome:'Espírito Santo: Simplifica/ES, abertura de LTDA na Junta (JUCEES)',
 fonte:'Manual de Registro de Sociedade Empresária LTDA, JUCEES (arquivo de março de 2023), lido em 29/11/2026',
 passos:[
  {id:'viab',nome:'Consulta de viabilidade (Junta e Prefeitura)',prova:'protocolo da consulta',obs:'Abertura de Empresa > Abertura de Matriz > Junta Comercial. Dá para seguir sem esperar a resposta, mas o processo fica em análise.'},
  {id:'dbe',nome:'DBE na Receita, somente se o sistema pedir',prova:'número do DBE, ou "dispensado (Balcão Único)"',obs:'No Balcão Único o próprio portal dispensa o DBE.'},
  {id:'fcn',nome:'Preencher e transmitir a FCN',prova:'protocolo',obs:'O contador dá ciência à declaração de responsabilidade. Depois de transmitida, a FCN não pode ser alterada.'},
  {id:'taxa',nome:'Gerar e pagar a taxa (DUA)',prova:'comprovante de pagamento',obs:'O portal traz o valor.'},
  {id:'contrato',nome:'Gerar o contrato social',prova:'contrato gerado ou anexado',obs:'Modelo padrão pode ter deferimento automático; contrato próprio vai para análise.'},
  {id:'assina',nome:'Assinar os documentos',prova:'quem assinou e quando',obs:'gov.br, e-CPF ou certificado em nuvem.'},
  {id:'defere',nome:'Aguardar o deferimento (ou responder a exigência)',prova:'data do deferimento',obs:'Com exigência: corrigir, assinar e protocolar de novo. Aprovado, o documento fica 30 dias no portal; depois vêm Prefeitura e demais órgãos.'}]}};
// feitos: {idPasso: prova}. Um passo só libera quando o anterior tem prova.
function situacaoRoteiro(uf,feitos){const r=ROTEIROS[uf];if(!r)return {ok:false,erro:'roteiro deste estado ainda não cadastrado'};let aberto=true;
  const passos=r.passos.map((p,i)=>{const prova=String((feitos||{})[p.id]||'').trim(),feito=aberto&&!!prova,situacao=feito?'feito':aberto?'atual':'aguarda';if(!feito)aberto=false;return {...p,n:i+1,provaDada:feito?prova:'',situacao}});
  return {ok:true,nome:r.nome,fonte:r.fonte,passos,feitos:passos.filter(p=>p.situacao==='feito').length,total:passos.length}}
const apiRot={ROTEIROS,situacaoRoteiro};
if(typeof module!=='undefined')module.exports=apiRot;
if(typeof window!=='undefined')Object.assign(window,apiRot);
const Q=i=>typeof document==='undefined'?null:document.getElementById(i);
if(Q('rj-out')){const CH='roteiroJunta:v1',ESC=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let E={};try{E=JSON.parse(localStorage.getItem(CH)||'{}')||{}}catch(e){E={}}
  const grava=()=>{try{localStorage.setItem(CH,JSON.stringify(E))}catch(e){Q('rj-msg').textContent='Este navegador não está guardando o andamento.'}};
  const tela=()=>{const uf=Q('rj-uf').value,r=situacaoRoteiro(uf,E[uf]);Q('rj-out').innerHTML='<p><b>'+ESC(r.nome)+'</b>: '+r.feitos+' de '+r.total+'</p>'+r.passos.map(p=>'<div class="passo'+(p.situacao==='aguarda'?' bloq':'')+'"><b>'+p.n+'</b><div>'+ESC(p.nome)+'<div class="mini">'+ESC(p.obs)+'</div>'+(p.situacao==='feito'?'<div class="mini">Prova: '+ESC(p.provaDada)+'</div>':p.situacao==='atual'?'<input data-rj="'+p.id+'" placeholder="Prova: '+ESC(p.prova)+'" aria-label="Prova do passo '+p.n+'">':'')+'</div><div>'+(p.situacao==='feito'?'<button type="button" data-rjx="'+p.id+'">Desfazer</button>':p.situacao==='atual'?'<button type="button" data-rjok="'+p.id+'">Concluir</button>':'')+'</div></div>').join('')+'<p class="sub">Fonte: '+ESC(r.fonte)+'. O preenchimento continua sendo feito no portal.</p>'};
  Q('rj-uf').innerHTML=Object.keys(ROTEIROS).map(u=>'<option value="'+u+'">'+u+'</option>').join('');Q('rj-uf').addEventListener('change',tela);
  Q('rj-out').addEventListener('click',e=>{const uf=Q('rj-uf').value,ok=e.target.getAttribute('data-rjok'),x=e.target.getAttribute('data-rjx');if(!ok&&!x)return;E[uf]=E[uf]||{};
    if(ok){const v=Q('rj-out').querySelector('[data-rj="'+ok+'"]').value.trim();if(v.length<3){Q('rj-msg').textContent='Escreva a prova do passo.';return}E[uf][ok]=v}else{const L=ROTEIROS[uf].passos.map(p=>p.id);L.slice(L.indexOf(x)).forEach(i=>delete E[uf][i])}
    Q('rj-msg').textContent='';grava();tela()});tela()}
})();
