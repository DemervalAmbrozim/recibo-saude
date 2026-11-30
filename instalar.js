// Botão para criar o ícone do app na tela inicial (28/10; refeito em 29/11, pedido do Demerval: "acertar direito"). É página instalável, não APK.
// Some quando já está aberto pelo ícone ou quando a pessoa diz "agora não".
// Android: usa o pedido de instalação do navegador; se ele não aparecer ou falhar, mostra o caminho. iPhone: só pelo Safari, pelo Compartilhar.
(function(){const CH='rs-instalar-nao';
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
  const instalado=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(instalado||le(CH))return;
  const ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),cel=ios||/android/i.test(ua);
  // navegador de dentro de outro aplicativo: não cria ícone
  const dentro=/Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|; wv\)/.test(ua)||(ios&&/CriOS|FxiOS|EdgiOS|GSA\//.test(ua));
  const box=document.createElement('section');box.className='card';box.id='instalar';box.hidden=true;
  box.innerHTML=`<div class="head"><h2>Ponha o app na tela do celular</h2><button type="button" class="small" id="ins-nao">Agora não</button></div>
    <div class="sub" id="ins-txt">Cria o ícone da Lado a Lado Saúde na tela inicial. Depois é só tocar nele.</div>
    <button type="button" class="pri" id="ins-sim" hidden>Criar o ícone</button>`;
  const cab=document.querySelector('main>header');(cab?cab.after(box):document.body.prepend(box));
  const txt=box.querySelector('#ins-txt'),sim=box.querySelector('#ins-sim');let pedido=null,explicou=false;
  const explica=h=>{if(explicou)return;explicou=true;txt.innerHTML+='<br><br>'+h;box.hidden=false};
  const A_MAO='No Chrome: toque nos <b>3 pontinhos</b> (⋮), no alto à direita, e depois em <b>Adicionar à tela inicial</b>. Se a opção não aparecer, escolha primeiro <b>Abrir no Chrome</b>.';
  box.querySelector('#ins-nao').onclick=()=>{try{localStorage.setItem(CH,'1')}catch(e){console.warn('[rs] instalar',e)}box.remove()};
  addEventListener('appinstalled',()=>{txt.textContent='Pronto: o ícone aparece na tela inicial em alguns segundos.';sim.hidden=true});
  if(dentro){explica(ios?'Esta tela abriu dentro de outro aplicativo. Abra o mesmo endereço no <b>Safari</b> para criar o ícone.'
      :'Esta tela abriu dentro de outro aplicativo. Toque nos <b>3 pontinhos</b> (⋮) e em <b>Abrir no Chrome</b> para criar o ícone.');return}
  if(ios){sim.hidden=false;box.hidden=false;sim.textContent='Ver como criar o ícone';
    sim.onclick=()=>{
      // No iPhone o ícone não herda o que o Safari guardou: quem entra por link precisa levar o acesso no endereço do ícone.
      const tok=le('rs_tok');
      if(tok&&/lancar\.html$/.test(location.pathname)){const m=document.querySelector('link[rel="manifest"]');if(m)m.remove();history.replaceState(null,'',location.pathname+'#t='+encodeURIComponent(tok))}
      sim.hidden=true;explica('1) No Safari, toque em <b>Compartilhar</b> (quadrado com seta). 2) Toque em <b>Adicionar à Tela de Início</b>. 3) Toque em <b>Adicionar</b>.'+(tok?'':'<br>Na primeira vez pelo ícone, entre com o seu e-mail.'))};return}
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e;sim.hidden=false;box.hidden=false});
  sim.onclick=async()=>{if(!pedido){explica(A_MAO);return}
    try{pedido.prompt();const r=await pedido.userChoice;pedido=null;
      if(r.outcome==='accepted'){sim.hidden=true;txt.textContent='Pronto: o ícone aparece na tela inicial em alguns segundos. Se não aparecer, toque nos 3 pontinhos (⋮) e em Adicionar à tela inicial.'}else explica(A_MAO)}
    catch(e){console.warn('[rs] instalar',e);pedido=null;explica(A_MAO)}};
  // Sem o pedido do navegador depois de 2,5 s: mostra o caminho à mão, só no celular
  setTimeout(()=>{if(pedido||!cel||!document.getElementById('instalar'))return;explica(A_MAO)},2500)})();
