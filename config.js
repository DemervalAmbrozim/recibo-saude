// Endereço do banco e chave PÚBLICA (anon). A chave pública pode ficar aqui: quem protege os dados são as regras RLS do banco.
// Nunca colocar aqui a service_role / secret key.
const CONFIG = { url: 'https://yfcogdqahsmaynyggqnk.supabase.co', chave: 'sb_publishable_w0frgqle8xVbblN7SWJteg_tKsaVAmq',
  // true quando o e-mail de entrada sai pelo Resend no domínio e traz o código de 6 números (ferramentas/resend-configurar.sh liga)
  codigo: true,
  // frente "Minha empresa" (17/11/2026): ligada em 18/11/2026 com o "pode publicar" dele. Com false, os blocos e links da empresa ficam escondidos.
  empresa: true };

// 17/12/2026: a sessao do PAINEL da equipe vive em sessionStorage (app.js, Lote 15 de 13/12) e o 2o fator so existe la; as telas de /empresa/ liam so o localStorage e a equipe ficava sem sessao
// valida (GPS, Painel de auditoria e modulos diziam "Nao consegui carregar"). Este armazenamento le o sessionStorage primeiro e o localStorage depois (cliente da empresa entra por la), e grava onde a chave ja estava.
// Usar nas telas de /empresa/: supabase.createClient(CONFIG.url,CONFIG.chave,{auth:{storage:CONFIG.armazenamento}}). O painel (app.js) e a entrada do cliente (entrar.js) NAO mudam.
CONFIG.armazenamento = {
  getItem: function(k){ try{ var v = window.sessionStorage.getItem(k); if(v !== null) return v }catch(e){} try{ return window.localStorage.getItem(k) }catch(e){ return null } },
  setItem: function(k,v){ try{ if(window.sessionStorage.getItem(k) !== null){ window.sessionStorage.setItem(k,v); return } }catch(e){} try{ window.localStorage.setItem(k,v) }catch(e){} },
  removeItem: function(k){ try{ window.sessionStorage.removeItem(k) }catch(e){} try{ window.localStorage.removeItem(k) }catch(e){} }
};

// Firefox + supabase-js 2.49: a 2ª tentativa de pegar o trava de login (Navigator LockManager) falha na hora e vira erro solto, sem efeito no login. Silenciado só esse caso (18/11/2026).
addEventListener('unhandledrejection',function(e){var m=e&&e.reason&&e.reason.message;if(m&&/LockManager lock/.test(m))e.preventDefault()});
