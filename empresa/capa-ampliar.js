// 29/11: no celular não dava para ler as 3 telas da capa. Ficam maiores (CSS) e, ao tocar, abrem em tela cheia.
(function(){'use strict';
  const imgs=[...document.querySelectorAll('.simples .par img')];if(!imgs.length)return;
  const d=document.createElement('dialog');d.id='tela-cheia';d.setAttribute('aria-label','Tela ampliada');
  d.innerHTML='<button type="button" id="tc-fecha">Fechar ✕</button><img id="tc-img" alt=""><p id="tc-leg"></p>';document.body.appendChild(d);
  const alvo=d.querySelector('#tc-img'),leg=d.querySelector('#tc-leg');
  function abre(i){alvo.src=i.currentSrc||i.src;alvo.alt=i.alt;const c=i.closest('figure').querySelector('figcaption');leg.textContent=c?c.textContent.trim():'';
    if(d.showModal)d.showModal();else d.setAttribute('open','');d.scrollTop=0}
  const fecha=()=>{if(d.close)d.close();else d.removeAttribute('open')};
  imgs.forEach(i=>{i.tabIndex=0;i.setAttribute('role','button');i.setAttribute('aria-haspopup','dialog');
    i.addEventListener('click',()=>abre(i));i.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abre(i)}})});
  d.addEventListener('click',fecha);
})();
