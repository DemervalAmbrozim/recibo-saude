// Tela de desbloqueio (armazenamento-seguro.js). Só deixa voltar para uma página do próprio sistema (nome de arquivo simples), nunca para endereço externo.
(function(){
'use strict';
const $=i=>document.getElementById(i),A=window.ArmazenamentoSeguro;
const volta=()=>{const v=new URLSearchParams(location.search).get('volta')||'sistema.html';return /^[A-Za-z0-9._-]+\.html(\?[^#]*)?(#.*)?$/.test(v)&&!/^desbloquear/i.test(v)?v:'sistema.html'};
const msg=t=>{$('d-msg').innerHTML=t?'<div class="erro">'+String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</div>':''};
if(!A||!A.ativo()){location.replace(volta())}
else{
  if(A.aberto())location.replace(volta());
  $('d-form').onsubmit=async e=>{e.preventDefault();msg('');const b=e.target.querySelector('button');b.disabled=true;b.textContent='Abrindo…';
    try{await A.desbloquear($('d-senha').value);location.replace(volta())}catch(x){msg(x.message||'Não consegui abrir.');b.disabled=false;b.textContent='Abrir';$('d-senha').select()}};
  $('d-apaga').onclick=()=>{if(!window.confirmouApagar){window.confirmouApagar=true;msg('Isto apaga os dados protegidos deste aparelho e não tem volta. Clique de novo para confirmar.');setTimeout(()=>{window.confirmouApagar=false},15000);return}
    A.apagarProtegidos();location.replace('sistema.html')};
}
})();
