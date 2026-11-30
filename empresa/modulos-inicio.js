// Endereços antigos (modulos.html#aba) seguem abrindo a tela certa.
(function(){'use strict';
  const vai=()=>{if(/^#[a-z]{3,}$/.test(location.hash))location.replace('telas.html'+location.hash)};
  addEventListener('hashchange',vai);vai();
})();
