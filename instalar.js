// 29/11/2026: o aviso "Instale o app no celular" foi retirado a pedido do Demerval. Fica só o registro do service worker (o app abre sem internet).
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
