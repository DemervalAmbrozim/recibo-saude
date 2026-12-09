// Tela da procuração (autônomo/PF): instrução padronizada + situação da homologação (supabase/167).
// Entrar por link (#t=...) ou pela conta; as funções resolvem a profissional pelo token ou pelo login (mesmo padrão do app).
(function(){
const sb=supabase.createClient(CONFIG.url,CONFIG.chave);
const $=id=>document.getElementById(id);
const guarda={get(){try{return localStorage.getItem('rs_tok')||''}catch(e){return ''}}};
const TOK=location.hash.slice(1).replace(/^t=/,'')||guarda.get();
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dbr=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:''};
const erro=t=>{const e=$('p-erro');e.textContent=t;e.hidden=!t};
let S=null;

function desenha(s){
  S=s;const st=s.status,box=$('p-status');
  $('p-serv').textContent=s.servicos;
  let h='',mostraAcao=true,mostraInstr=true;
  if(st==='aprovada'){h=`<div class="ok">Procuração validada pela Assessoria${s.validade?' · vale até '+dbr(s.validade):''}.</div><p class="sub">Você já pode pedir os recibos. A gente avisa antes do vencimento.</p>`;mostraAcao=false;mostraInstr=false}
  else if(st==='aguardando_validacao'){h=`<div class="aviso"><b>Aguardando validação da Assessoria.</b> A emissão dos recibos fica bloqueada até a conferência no e-CAC (em até 1 dia útil).</div>`;mostraAcao=false}
  else if(st==='correcao_solicitada'){h=`<div class="alerta">Precisamos de um ajuste na sua procuração.</div><p><b>${esc(s.motivo||'')}</b></p>${s.orientacao?`<pre>${esc(s.orientacao)}</pre>`:''}`}
  else if(st==='vencida'){h=`<div class="alerta">Sua procuração venceu. Cadastre uma nova com os dados abaixo.</div>`}
  else{h=`<div class="aviso">Ainda não recebemos o seu aviso. Cadastre a procuração com os dados abaixo.</div>`}
  box.innerHTML=h;$('p-instr').hidden=!mostraInstr;$('p-acao').hidden=!mostraAcao;
  $('b-informar').textContent=st==='correcao_solicitada'||st==='vencida'?'Já corrigi a procuração':'Já cadastrei a procuração';
}
async function carrega(){
  erro('');
  const r=await sb.rpc('link_status_procuracao',{tok:TOK});
  if(r.error){erro(/link invalido/.test(r.error.message)?'Abra esta página pelo seu link da Lado a Lado Saúde ou entre na sua conta.':'Não consegui carregar agora. Tente de novo em instantes.');$('p-instr').hidden=true;$('p-acao').hidden=true;return}
  desenha(r.data);
}
/* 09/12: sem botão de copiar (o procurador é o CPF do responsável, que o bot manda; não fica no código público) */
const bc=$('b-copiar');if(bc)bc.onclick=async()=>{
  const cnpj=(S&&S.cnpj_formatado)||$('p-cnpj').textContent;let ok=false;
  try{await navigator.clipboard.writeText(cnpj);ok=true}catch(e){
    try{const t=document.createElement('textarea');t.value=cnpj;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();ok=document.execCommand('copy');t.remove()}catch(x){console.warn('[rs] copiar cnpj',x)}}
  const c=$('p-copiado');c.textContent=ok?'CNPJ copiado. Cole no campo "outorgado" do e-CAC.':'Não consegui copiar sozinho: toque e segure no número para copiar.';c.hidden=false;
};
$('b-informar').onclick=async()=>{
  if(!confirm('Você cadastrou a procuração no e-CAC para o CPF do responsável pela Assessoria, com o serviço IRPF – Carnê Leão Web?'))return;
  const b=$('b-informar');b.disabled=true;
  const r=await sb.rpc('link_informar_procuracao',{tok:TOK});b.disabled=false;
  if(r.error){erro('Não consegui enviar o aviso. Tente de novo.');return}
  desenha(r.data);
};
carrega();
})();
