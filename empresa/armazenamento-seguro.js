// Armazenamento seguro dos dados do navegador (04/12/2026): cifra EM REPOUSO, com senha, os dados que o sistema local guarda no localStorage (CPF, salários, folha, cadastro).
// OPÇÃO LIGADA PELO USUÁRIO (padrão: desligada, nada muda). Ligada, o que fica no disco é cifrado (PBKDF2-SHA256 250.000 + AES-256-GCM, com o nome da chave como dado autenticado) e o texto aberto só vive na aba (sessionStorage), que some ao fechar a aba.
// Como funciona sem mudar os outros 8 arquivos: o localStorage.getItem/setItem/removeItem das chaves protegidas passa por aqui (SÍNCRONO, lendo a cópia da aba); a gravação cifrada no disco é logo em seguida (assíncrona).
// Se o sistema estiver trancado (opção ligada, aba sem senha), as chaves protegidas leem como vazias, gravar NÃO sobrescreve nada e a página vai para o desbloqueio (desbloquear.html).
// LIMITES DECLARADOS: quem tem a aba aberta e desbloqueada vê o texto aberto (proteção é contra o disco, o perfil copiado e o aparelho emprestado com a aba fechada); senha esquecida = dados perdidos (por isso a ativação exige a cópia de segurança); não protege o app com login (esse grava no banco).
(function(g){
'use strict';
const CHAVES_PROTEGIDAS=['fichaEmpresaEnsaio:v1','sistemaFolha:v1','sistemaModulos:v1','sistemaEnsaio:v1','roteiroJunta:v1','vx-param','folhaEmpresaEnsaio:v1','cadastrosEnsaio:v1','precosRegularizacao:v1'];
const META='lals:cifra',SSP='lals:p:',SSK='lals:chave',SUJO='lals:sujo',ITER=250000,VERIF='lals-ok';
const b64=u=>{const a=new Uint8Array(u);let t='';for(let i=0;i<a.length;i+=0x8000)t+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(t)},deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const enc=t=>new TextEncoder().encode(t),dec=b=>new TextDecoder().decode(b);
async function derivaBits(senha,sal,iter,c){const k=await c.subtle.importKey('raw',enc(senha),'PBKDF2',false,['deriveBits']);return new Uint8Array(await c.subtle.deriveBits({name:'PBKDF2',salt:sal,iterations:iter,hash:'SHA-256'},k,256))}
const chaveAes=(bits,c,usos)=>c.subtle.importKey('raw',bits,'AES-GCM',false,usos||['encrypt','decrypt']);
async function cifra(bits,nome,texto,c){const iv=c.getRandomValues(new Uint8Array(12)),ct=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(nome)},await chaveAes(bits,c,['encrypt']),enc(texto));return {'$cifrado':1,v:1,iv:b64(iv),ct:b64(ct)}}
async function decifra(bits,nome,env,c){const pt=await c.subtle.decrypt({name:'AES-GCM',iv:deb64(env.iv),additionalData:enc(nome)},await chaveAes(bits,c,['decrypt']),deb64(env.ct));return dec(pt)}
const ehEnv=t=>{try{const o=JSON.parse(t);return !!(o&&o['$cifrado']===1&&o.iv&&o.ct)}catch(e){return false}};
// env = {LS, SS, crypto, orig:{get,set,remove} (métodos originais do localStorage), protegidas}
function cria(env){
  const LS=env.LS,SS=env.SS,c=env.crypto,P=new Set(env.protegidas||CHAVES_PROTEGIDAS),o=env.orig;
  const raw={get:k=>o.get.call(LS,k),set:(k,v)=>o.set.call(LS,k,v),rem:k=>o.remove.call(LS,k)};
  const prot=k=>P.has(String(k));
  const ativo=()=>raw.get(META)!==null;
  const aberto=()=>SS.getItem(SSK)!==null;
  const bitsDaAba=()=>deb64(SS.getItem(SSK));
  let atual=null;   // a gravação em andamento; só é atribuída DEPOIS de a função assíncrona começar, e só é limpa por um .then (nunca de dentro dela), senão uma volta sem nada a gravar a deixaria presa para sempre
  const sujos=()=>{try{return JSON.parse(SS.getItem(SUJO)||'[]')}catch(e){return []}};
  const marca=(k,on)=>{const s=new Set(sujos());on?s.add(k):s.delete(k);SS.setItem(SUJO,JSON.stringify([...s]))};
  // grava no disco, cifrado, o que está sujo (a cópia aberta da aba é a fonte)
  function descarrega(){if(atual)return atual;
    const p=(async()=>{try{while(ativo()&&aberto()&&sujos().length){const k=sujos()[0],t=SS.getItem(SSP+k);
      if(t===null){raw.rem(k);marca(k,false);continue}
      const e=await cifra(bitsDaAba(),k,t,c);raw.set(k,JSON.stringify(e));marca(k,false)}}catch(e){if(env.aviso)env.aviso('Não consegui gravar os dados cifrados: '+e.message)}})();
    atual=p.then(()=>{atual=null;if(ativo()&&aberto()&&sujos().length)agenda()});return atual}
  const agenda=()=>{Promise.resolve().then(descarrega)};
  // ---- os métodos que substituem o localStorage das chaves protegidas
  function get(k){if(!prot(k)||!ativo())return raw.get(k);if(!aberto())return null;return SS.getItem(SSP+k)}
  function set(k,v){if(!prot(k)||!ativo()){raw.set(k,v);return}if(!aberto())return;SS.setItem(SSP+k,String(v));marca(k,true);agenda()}
  function rem(k){if(!prot(k)||!ativo()){raw.rem(k);return}if(!aberto())return;SS.removeItem(SSP+k);raw.rem(k);marca(k,false)}
  const lerDisco=k=>{const t=raw.get(k);return t};
  async function abreComBits(bits){for(const k of P){const t=lerDisco(k);if(t===null)continue;if(!ehEnv(t)){SS.setItem(SSP+k,t);continue}SS.setItem(SSP+k,await decifra(bits,k,JSON.parse(t),c))}SS.setItem(SSK,b64(bits))}
  async function bitsDaSenha(senha){const m=JSON.parse(raw.get(META));const bits=await derivaBits(senha,deb64(m.sal),m.iter,c);try{await decifra(bits,'verif',m.verif,c)}catch(e){throw new Error('Senha errada.')}return bits}
  async function desbloquear(senha){if(!ativo())throw new Error('A proteção por senha não está ligada.');const bits=await bitsDaSenha(String(senha||''));await abreComBits(bits);return true}
  function bloquear(){for(const k of P)SS.removeItem(SSP+k);SS.removeItem(SSK);SS.removeItem(SUJO)}
  // liga: cifra o que está no disco em texto aberto; só apaga o aberto depois de conferir que decifra; a marca (META) é a última coisa gravada
  async function ativar(senha){senha=String(senha||'');if(senha.length<8)throw new Error('A senha precisa de pelo menos 8 caracteres.');if(ativo())throw new Error('A proteção já está ligada.');
    const sal=c.getRandomValues(new Uint8Array(16)),bits=await derivaBits(senha,sal,ITER,c),abertos={},novos={};
    for(const k of P){const t=raw.get(k);if(t===null)continue;if(ehEnv(t))throw new Error('Há dado cifrado de outra proteção: desligue antes.');abertos[k]=t}
    for(const k of Object.keys(abertos)){novos[k]=JSON.stringify(await cifra(bits,k,abertos[k],c));if(await decifra(bits,k,JSON.parse(novos[k]),c)!==abertos[k])throw new Error('A conferência da cifra falhou: nada foi alterado.')}
    const verif=await cifra(bits,'verif',VERIF,c);
    try{for(const k of Object.keys(novos))raw.set(k,novos[k]);raw.set(META,JSON.stringify({v:1,sal:b64(sal),iter:ITER,verif}))}
    catch(e){for(const k of Object.keys(abertos))raw.set(k,abertos[k]);raw.rem(META);throw new Error('Não consegui gravar (espaço do navegador): nada foi alterado. '+e.message)}
    for(const k of Object.keys(abertos))SS.setItem(SSP+k,abertos[k]);SS.setItem(SSK,b64(bits));SS.setItem(SUJO,'[]');return Object.keys(abertos).length}
  // desliga: devolve tudo em texto aberto para o disco
  async function desativar(senha){if(!ativo())throw new Error('A proteção não está ligada.');const bits=await bitsDaSenha(String(senha||''));const abertos={};
    for(const k of P){const t=raw.get(k);if(t===null)continue;abertos[k]=ehEnv(t)?await decifra(bits,k,JSON.parse(t),c):t}
    for(const k of Object.keys(abertos))raw.set(k,abertos[k]);raw.rem(META);bloquear();return Object.keys(abertos).length}
  async function trocarSenha(velha,nova){nova=String(nova||'');if(nova.length<8)throw new Error('A nova senha precisa de pelo menos 8 caracteres.');const bits=await bitsDaSenha(String(velha||''));const abertos={};
    for(const k of P){const t=raw.get(k);if(t===null)continue;abertos[k]=ehEnv(t)?await decifra(bits,k,JSON.parse(t),c):t}
    const sal=c.getRandomValues(new Uint8Array(16)),nb=await derivaBits(nova,sal,ITER,c),novos={};
    for(const k of Object.keys(abertos))novos[k]=JSON.stringify(await cifra(nb,k,abertos[k],c));const verif=await cifra(nb,'verif',VERIF,c);
    const antes=JSON.stringify(Object.fromEntries(Object.keys(abertos).map(k=>[k,raw.get(k)])));
    try{for(const k of Object.keys(novos))raw.set(k,novos[k]);raw.set(META,JSON.stringify({v:1,sal:b64(sal),iter:ITER,verif}))}catch(e){const a=JSON.parse(antes);for(const k of Object.keys(a))raw.set(k,a[k]);throw new Error('Não consegui gravar: a senha antiga continua valendo. '+e.message)}
    SS.setItem(SSK,b64(nb));return true}
  // senha esquecida: não há como recuperar; só apagar os dados protegidos e a marca (para recomeçar ou restaurar uma cópia de segurança)
  function apagarProtegidos(){for(const k of P)raw.rem(k);raw.rem(META);bloquear()}
  return {get,set,rem,ativo,aberto,descarrega,agenda,desbloquear,bloquear,ativar,desativar,trocarSenha,apagarProtegidos,prot,CHAVES_PROTEGIDAS};
}
const api={cria,derivaBits,cifra,decifra,ehEnv,CHAVES_PROTEGIDAS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
// ---- no navegador: instala por cima de localStorage.getItem/setItem/removeItem (só para o localStorage e só para as chaves protegidas)
if(typeof window!=='undefined'&&g.localStorage&&g.sessionStorage&&g.crypto&&g.crypto.subtle&&typeof Storage!=='undefined'){
  const P0=Storage.prototype,orig={get:P0.getItem,set:P0.setItem,remove:P0.removeItem};
  let S;try{S=cria({LS:g.localStorage,SS:g.sessionStorage,crypto:g.crypto,orig,aviso:m=>console.warn(m)})}catch(e){S=null}
  if(S){
    P0.getItem=function(k){return this===g.localStorage?S.get(k):orig.get.call(this,k)};
    P0.setItem=function(k,v){if(this===g.localStorage)S.set(k,v);else orig.set.call(this,k,v)};
    P0.removeItem=function(k){if(this===g.localStorage)S.rem(k);else orig.remove.call(this,k)};
    g.ArmazenamentoSeguro={ativo:S.ativo,aberto:S.aberto,desbloquear:S.desbloquear,bloquear:S.bloquear,ativar:S.ativar,desativar:S.desativar,trocarSenha:S.trocarSenha,apagarProtegidos:S.apagarProtegidos,chaves:CHAVES_PROTEGIDAS};
    // trancado: manda para o desbloqueio (as páginas que ainda rodarem não leem nem apagam nada dos dados protegidos)
    if(S.ativo()&&!S.aberto()&&!/desbloquear\.html$/.test(location.pathname)){try{location.replace('desbloquear.html?volta='+encodeURIComponent(location.pathname.split('/').pop()+location.search+location.hash))}catch(e){console.warn('Não consegui ir ao desbloqueio:',e.message)}}
    else if(S.ativo()&&S.aberto())S.agenda();
    g.addEventListener('pagehide',()=>{S.agenda()});g.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')S.agenda()});
  }
}
})(typeof window!=='undefined'?window:globalThis);
