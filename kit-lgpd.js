// 29/11: copia o texto de um modelo do kit de proteção de dados.
(function(){'use strict';
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-copia]');if(!b)return;
    const d=document.getElementById(b.dataset.copia),txt=d.querySelector('summary').textContent+'\n\n'+d.querySelector('.modelo').innerText,ok=b.parentElement.querySelector('.ok');
    try{await navigator.clipboard.writeText(txt);ok.textContent='Copiado.'}
    catch(x){console.warn('[rs] kit',x);const r=document.createRange();r.selectNodeContents(d.querySelector('.modelo'));const s=getSelection();s.removeAllRanges();s.addRange(r);ok.textContent='Texto selecionado: use Copiar do celular.'}});
})();
