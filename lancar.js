try{void window.top.location.href}catch(e){if(window.top){document.documentElement.innerHTML='';throw new Error('emoldurada por outro site')}}  // 04/12 (due diligence): sem frame-ancestors no GitHub Pages, bloqueia moldura de OUTRO site (a do mesmo domínio segue valendo)
const fetchTL=(u,o={})=>{if(o.signal)return fetch(u,o);const ac=new AbortController(),t=setTimeout(()=>ac.abort(),20000);return fetch(u,{...o,signal:ac.signal}).finally(()=>clearTimeout(t))}; // 04/12: limite de 20 s em toda chamada; 05/12: AbortController com setTimeout (o atalho de timeout do AbortSignal não existe no Safari/iOS < 16)
// 05/12: impressão a partir da janela aberta (a CSP bloqueia <script> dentro dela). Tenta imprimir sozinho e deixa um botão (alvo de 44 px, some na impressão) para quando o navegador do celular recusar o print automático.
// 05/12: o botão fica no fluxo normal, no topo (antes era position:fixed e o título cobria o botão no iPhone)
function imprimeJanela(w){try{const d=w.document,st=d.createElement('style'),b=d.createElement('button');st.textContent='@media print{.noprint{display:none}}';d.head.appendChild(st);
  b.className='noprint';b.textContent='Imprimir / salvar em PDF';b.style.cssText='display:block;margin:0 0 14px;font:600 16px system-ui,sans-serif;padding:12px 16px;min-height:44px;width:100%;border:1px solid #888;border-radius:10px;background:#fff;color:#000;cursor:pointer';
  b.addEventListener('click',()=>{w.focus();w.print()});d.body.insertBefore(b,d.body.firstChild)}catch(e){console.warn('[rs] botão de imprimir',e)}
  setTimeout(()=>{try{w.focus();w.print()}catch(e){console.warn('[rs] print automático recusado',e)}},400)}
// App da profissional, aberto pelo link do WhatsApp (lancar.html#<código>) e instalável no celular.
// Sem login: tudo passa pelas funções link_* do banco. O código fica guardado no aparelho para o app instalado abrir sozinho.
// Com login (entrar.html, desde 27/10/2026): TOK fica vazio e as mesmas funções resolvem a profissional pela conta logada.
const sb = supabase.createClient(CONFIG.url, CONFIG.chave);
const ZAP = '5527995253255'; // WhatsApp da Lado a Lado Saúde até o produto ir ao mercado (decisão de 17/10/2026)
const guarda={get(){try{return localStorage.getItem('rs_tok')||''}catch(e){return ''}},set(t){try{localStorage.setItem('rs_tok',t)}catch(e){}}};
let TOK = location.hash.slice(1).replace(/^t=/, '') || guarda.get();
let ABRE_NOVO=/[?&]novo(=|&|$)/.test(location.search);
const $=id=>document.getElementById(id);
const so=s=>String(s||'').replace(/\D/g,'');
const brl=n=>(+n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dBR=iso=>iso.split('-').reverse().join('/');
const iso=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const hojeISO=()=>iso(new Date());
const num=v=>{try{return Dinheiro.centavosDeDigitado(String(v==null?'':v))/100}catch(e){return NaN}};   // 05/12: dinheiro digitado sem float; ambíguo ("1.250") ou 3+ casas = NaN, e as telas já tratam !(v>0)
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function cpfOk(c){c=so(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;
  for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true}
const telLimpo=t=>so(t).replace(/^55(?=\d{10,11}$)/,'');
const telOk=t=>/^\d{10,11}$/.test(telLimpo(t));
const fmtTel=t=>{t=so(t);return t.length===11?t.replace(/(\d{2})(\d{5})(\d{4})/,'($1) $2-$3'):t.replace(/(\d{2})(\d{4})(\d{4})/,'($1) $2-$3')};
const mailOk=m=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m);
// 04/12/2026 (SQL 148): exportar dados dos pacientes pede o PIN na hora quando o acesso é pela chave do aparelho (conta logada com 2º fator não pede).
function pedePinExporta(){return new Promise(res=>{const d=document.createElement('dialog');d.setAttribute('aria-labelledby','pe-t');d.style.cssText='border:1px solid #bbb;border-radius:14px;padding:20px;max-width:340px;width:calc(100% - 32px)';
  d.innerHTML='<form><h2 id="pe-t" style="margin:0 0 8px;font-size:18px">Confirme com o seu PIN</h2><p style="margin:0 0 12px;font-size:14px">Para baixar os dados dos seus pacientes, digite o PIN de 4 números.</p><label style="display:block;font-size:14px">PIN<input id="pe-pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required style="display:block;width:100%;min-height:44px;font-size:18px;margin-top:4px"></label><p id="pe-er" role="alert" style="color:#b00020;font-size:14px;min-height:20px;margin:8px 0 0"></p><p style="margin:10px 0 0;display:flex;gap:8px;justify-content:flex-end"><button type="button" id="pe-no" style="min-height:44px;padding:0 16px">Cancelar</button><button type="submit" style="min-height:44px;padding:0 16px">Confirmar</button></p></form>';
  document.body.appendChild(d);const fim=v=>{try{d.close()}catch(e){console.warn('[rs] lancar.js: fecha PIN',e)}d.remove();res(v)};
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=d.querySelector('#pe-pin').value;if(!/^\d{4}$/.test(v)){d.querySelector('#pe-er').textContent='O PIN tem 4 números.';return}fim(v)};
  d.querySelector('#pe-no').onclick=()=>fim(null);d.addEventListener('cancel',e=>{e.preventDefault();fim(null)});d.showModal();d.querySelector('#pe-pin').focus()})}
async function exporta(fn){let p=null;if(TOK){p=await pedePinExporta();if(p===null)return{error:{message:'cancelado'},cancelado:true}}
  exporta.ultimoPin=p;   // 12/12: o mesmo PIN vale para a lista de PDFs do zap, na mesma exportação
  const r=await sb.rpc(fn,{tok:TOK,p_pin:p});if(!r.error&&r.data&&r.data.erro==='pin_incorreto')return{error:{message:'pin errado'},pinErrado:true};return r}
function msgExporta(r,padrao){const m=(r.error&&r.error.message)||'';if(r.cancelado)return 'Exportação cancelada.';if(r.pinErrado)return 'PIN errado. Confira os 4 números e tente de novo.';const b=m.match(/bloqueado ate (\S+)/);if(b)return 'Muitas tentativas. Tente de novo às '+b[1]+'.';if(/muitas exportacoes/.test(m))return 'Você já baixou 3 vezes na última hora. Tente de novo mais tarde.';if(/pede o PIN/.test(m))return 'Feche e abra o app de novo para atualizar, e tente outra vez.';return padrao}
function avisa(t,err,ms){const a=$('aviso');a.textContent=t;a.className='msg'+(err?' err':'');a.hidden=false;clearTimeout(avisa.t);avisa.t=setTimeout(()=>a.hidden=true,ms||5000)}
try{if(localStorage.getItem('rs_sair_aviso')){localStorage.removeItem('rs_sair_aviso');setTimeout(()=>avisa('Seus dados saíram deste aparelho. O servidor não confirmou o encerramento do link: se perdeu o aparelho, peça para bloquear o acesso.',true),300)}}catch(e){}

// Regras fiscais (contas, locais, Carnê-Leão, sobra de despesa, reforma) ficam em regras.js, igual para o painel
const mesDe=(a,m)=>`${a}-${String(m+1).padStart(2,'0')}`;
const NOMES_MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

let D=null;
const localDe=id=>D.locais.find(l=>l.id===id);
const opLocais=(soDedutiveis,vazio)=>(vazio?`<option value="">${vazio}</option>`:'')+D.locais.filter(l=>!soDedutiveis||TIPOS[l.tipo][1]>0)
  .map(l=>`<option value="${l.id}">${esc(l.nome)} (${TIPOS[l.tipo][0]})</option>`).join('');
const totMes=m=>D.atendimentos.filter(a=>a.pago!==false&&a.data.startsWith(m)).reduce((s,a)=>s+ +a.valor,0);
const SEL_PED=new Set(); // 17/12: recibos que a pessoa marcou para pedir
const pagos=()=>D.atendimentos.filter(a=>a.pago!==false); // regime de caixa: só o que já entrou
const despMes=m=>D.despesas.filter(d=>d.data.startsWith(m));

// ---------- Sem internet (8h, 28/10: "dar opção para qd não tiver internet... descarregado quando tiver internet") ----------
// O app guarda a última cópia dos dados e uma fila de lançamentos (atendimento e despesa) no aparelho; com a internet de volta, envia sozinho.
// Paciente nova, pacote e exclusão de lançamento já enviado precisam de internet (o banco cria o código). Sair do aparelho apaga cópia e fila.
const CACHE_D='rs-dados',FILA='rs-fila';
const tokId=t=>{let h=5381;for(const ch of String(t||''))h=((h<<5)+h+ch.charCodeAt(0))>>>0;return h.toString(36)}; // 12/12: o cache offline guarda só uma marca curta do link (não o link); serve para saber se a cópia é desta pessoa
const semRede=e=>!navigator.onLine||/fetch|network|load failed|timed? ?out/i.test(String(e&&e.message||e||''));
const fila={get(){try{return JSON.parse(localStorage.getItem(FILA)||'[]')}catch(e){return []}},set(l){try{localStorage.setItem(FILA,JSON.stringify(l));return true}catch(e){return false}}};   // 13/12/2026: devolve se REALMENTE gravou (aparelho sem espaço não pode fingir que guardou)
// 12/12 (Sublote 6A): cada lançamento ganha uma CHAVE DE IDEMPOTÊNCIA (p_chave) na 1ª tentativa; se a rede cair no meio e a fila reenviar, o banco devolve o MESMO registro em vez de criar outro.
// O link (tok) NUNCA fica gravado na fila do aparelho: é recolocado na hora de enviar (envia()).
const COM_CHAVE=new Set(['link_atendimento','link_atendimento_dias','link_despesa']);
const novaChave=()=>'ch-'+Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b=>b.toString(16).padStart(2,'0')).join('');
async function grava(fn,args,extra){if(COM_CHAVE.has(fn)&&!args.p_chave)args={...args,p_chave:novaChave()};if(navigator.onLine){const r=await sb.rpc(fn,args);if(!r.error||!(semRede(r.error)||transitorio(r.error,r.status)))return r}   // 13/12/2026: servidor instável (5xx/429) também vai para a fila (com a mesma chave), em vez de perder o lançamento na tela
  const {tok:_semTok,...semTok}=args;
  const guardou=fila.set(fila.get().concat({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),fn,args:semTok,...extra,quando:new Date().toISOString()}));
  if(!guardou)return {error:{message:'Sem espaço no aparelho para guardar este lançamento sem internet. Libere espaço ou tente de novo quando a internet voltar.'}};
  return {fila:true}}
const ehAtend=x=>x.fn==='link_atendimento'||x.fn==='link_atendimento_dias'; // 08/12 (agy): atendimento com 2+ sessões também é atendimento (antes virava despesa na fila)
// 13/12/2026 (Lote 10B): erro TRANSITÓRIO (5xx, 429, 408, timeout) NUNCA descarta o lançamento: continua na fila com espera crescente; só sai da fila no sucesso ou em erro definitivo 4xx (validação).
const transitorio=(e,st)=>{const t=[e&&e.message,e&&e.code,e&&e.details,typeof e==='string'?e:''].join(' '),s=st||(e&&e.status)||0;return s>=500||s===429||s===408||/\b5\d\d\b|too many requests|rate.?limit|temporar|unavailable|bad gateway|gateway time/i.test(t)};
const esperaFila=n=>Math.min(300000,2000*Math.pow(2,Math.min(n,8)));
const sessaoExpirou=(e,st)=>{const t=[e&&e.message,e&&e.code,e&&e.details,typeof e==='string'?e:''].join(' ');return /jwt|expired|not authenticated|unauthori[sz]ed|invalid.{0,12}(token|jwt)|link invalido|PGRST30/i.test(t)||st===401||st===403||(e&&(e.status===401||e.status===403))};
// 08/12: ignora as cópias da própria fila (fila:true) que filaAplica põe na tela; sem isso o lançamento 'tentado' casava com a sua própria cópia e era APAGADO da fila sem ser enviado.
const naFila=(x,D)=>ehAtend(x)?D.atendimentos.some(a=>!a.fila&&a.paciente===x.nome&&a.data===x.args.p_data&&+a.valor===x.args.p_valor)
  :D.despesas.some(d=>!d.fila&&d.codigo===x.args.p_codigo&&d.data===x.args.p_data&&+d.valor===x.args.p_valor);
// 14/12/2026 (Lote 17): o erro 4xx de um lancamento guardado aparece legivel (nunca a mensagem crua do banco)
const motivoFila=e=>{const m=String(e&&e.message||'');return /conta so para consulta/i.test(m)?' (conta só para consulta)':/data invalida/i.test(m)?' (data inválida)':/valor invalido/i.test(m)?' (valor inválido)':/ja emitido/i.test(m)?' (já emitido)':''};
async function envia(){if(envia.rodando||!navigator.onLine||!fila.get().length)return;envia.rodando=true;let ok=0,sessao=false,espera=false,transit=0;const ruim=[];
  try{for(const x of fila.get()){
      if(x.tentou&&!x.args.p_chave&&naFila(x,D)){fila.set(fila.get().filter(y=>y.id!==x.id));ok++;continue} // caiu a rede no meio do envio, mas chegou
      if(x.ate&&x.ate>Date.now()){espera=true;continue}
      fila.set(fila.get().map(y=>y.id===x.id?{...y,tentou:true}:y));
      const r=await sb.rpc(x.fn,{...x.args,tok:TOK||''}); // 12/12: o tok nunca é guardado na fila; usa sempre o link/sessão ATUAL
      if(r.error&&semRede(r.error))break;
      if(r.error&&sessaoExpirou(r.error,r.status)){sessao=true;fila.set(fila.get().map(y=>y.id===x.id?{...y,tentou:false}:y));break} // rejeição explícita: não chegou, então 'tentou' volta a falso // 08/12 (agy): sessão vencida NÃO descarta o lançamento: continua guardado
      if(r.error&&transitorio(r.error,r.status)){transit++;fila.set(fila.get().map(y=>y.id===x.id?{...y,tentou:false,tent:(y.tent||0)+1,ate:Date.now()+esperaFila(y.tent||0)}:y));continue}   // fica na fila; tenta de novo depois da espera
      fila.set(fila.get().filter(y=>y.id!==x.id));r.error?ruim.push(`${x.nome||nomeCod(x.args.p_codigo)} ${dBR(x.args.p_data)}${motivoFila(r.error)}`):ok++}}
  finally{envia.rodando=false}
  filaSessao=sessao;
  if(transit||espera){const prox=Math.min(...fila.get().map(y=>y.ate||0).filter(a=>a>Date.now()),Date.now()+esperaFila(1));setTimeout(()=>{envia().catch(e=>console.warn('[rs] lancar.js:fila',e))},Math.max(2000,prox-Date.now()))}
  if(ok||ruim.length||sessao||transit){const n=fila.get().length;await carrega();avisa((ok?`${ok} lançamento${ok>1?'s':''} feito${ok>1?'s':''} sem internet ${ok>1?'foram enviados':'foi enviado'}.`:'')
    +(ruim.length?` Não entrou: ${ruim.join(', ')}. Confira e lance de novo.`:'')
    +(transit?` ${transit} lançamento${transit>1?'s':''} continua${transit>1?'m':''} na fila: o servidor está instável e o app tenta de novo sozinho.`:'')
    +(sessao?` Sua sessão venceu ou o link mudou. ${n} lançamento${n>1?'s':''} continua${n>1?'m':''} guardado${n>1?'s':''} no celular: abra o seu link de novo para enviar.`:''),!!ruim.length||sessao)}}
// O que está na fila aparece nas listas e nas contas, marcado "aguardando internet"
function filaAplica(){for(const x of fila.get()){const a=x.args;
  if(ehAtend(x))D.atendimentos.unshift({id:'fila-'+x.id,data:a.p_data,valor:a.p_valor,forma:a.p_forma,local_id:a.p_local,paciente:x.nome,emitido:false,pago:a.p_pago,fila:true});
  else D.despesas.unshift({id:'fila-'+x.id,data:a.p_data,codigo:a.p_codigo,valor:a.p_valor,local_id:a.p_local,fixa_id:a.p_fixa,obs:a.p_obs,competencia:a.p_competencia,fila:true})}}
let filaSessao=false; // true quando a fila parou por sessão vencida: o banner não fica em 'Enviando...'
function redeTela(off,em){const n=fila.get().length,el=$('semrede');el.hidden=!off&&!n;
  el.textContent=off?`Sem internet. Dados de ${new Date(em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}. Pode lançar: fica guardado no celular e vai sozinho quando a internet voltar.${n?` Aguardando envio: ${n}.`:''}`
    :filaSessao?`${n} lançamento${n>1?'s':''} guardado${n>1?'s':''} no celular: sua sessão venceu ou o link mudou. Abra o seu link de novo para enviar.`:`Enviando ${n} lançamento${n>1?'s':''} feito${n>1?'s':''} sem internet...`}
addEventListener('online',()=>{filaSessao=false;if(D)carrega()});   // 14/12/2026 (Lote 17): voltou a rede = tenta de novo mesmo que a fila tenha parado por sessao vencida
addEventListener('offline',()=>{if(D)redeTela(true,D.em||new Date())});

async function carrega(){
  let r=await sb.rpc('link_dados',{tok:TOK}),off=false;
  if(r.error&&semRede(r.error)){let c=null;try{c=JSON.parse(localStorage.getItem(CACHE_D)||'null')}catch(e){}
    if(c&&c.tid===tokId(TOK)){r={data:{...c.D,em:c.em,cache:true}};off=true}}
  if(r.error&&!TOK){location.replace('entrar.html');return} // logada sem cadastro: termina o cadastro
  if(r.error){$('ruim').hidden=false;['t-ini','t-lan','t-desp','t-ag','t-aj','nav'].forEach(i=>$(i).hidden=true);return}
  recStatus();retroCarrega();
  D=r.data;D.locais=D.locais||[];D.fixas=D.fixas||[];D.despesas=D.despesas||[];
  // 08/12 (decisão do Demerval 06/12, LGPD): a cópia offline NÃO guarda CPF, telefone nem e-mail de paciente; só id e nome (o resto volta quando a internet volta)
  if(!off)try{const Dc={...D,pacientes:(D.pacientes||[]).map(x=>({id:x.id,nome:x.nome}))};localStorage.setItem(CACHE_D,JSON.stringify({em:new Date().toISOString(),tid:tokId(TOK),D:Dc}))}catch(e){}   // 12/12: o link (tok) não é mais copiado para o cache offline
  filaAplica();redeTela(off,D.em);
  if(TOK)guarda.set(TOK);if(location.hash)history.replaceState(null,'',location.pathname);
  if(!off){contaTela();histEstado()}
  $('nome').textContent=D.nome||'Lado a Lado Saúde';$('nav').hidden=false;
  if(ABRE_NOVO){ABRE_NOVO=false;setTimeout(()=>document.querySelector('nav button[data-t=t-lan]').click())} // 29/11: botão "Abrir formulário" do WhatsApp
  if(!document.querySelector('section:not([hidden])'))mostra('t-ini');
  telaIni();telaLan();telaDesp();telaAg();pacotesTela();indTela();irAnos();pacsTela();
  if(!off&&!window.__planoNuvem){window.__planoNuvem=1;planoNuvem()}
  if(!off){if(!filaSessao)envia();cvCarrega()} // 08/12: com a fila parada por sessão vencida não reenvia em ciclo (envia -> carrega -> envia)
}
// Pacotes (supabase/018): saldo por paciente e "+1 sessão hoje"; sem a função no banco, o cartão fica escondido
async function pacotesTela(){const r=await sb.rpc('link_pacotes',{tok:TOK});const l=r.error?[]:r.data||[];
  $('pacotes-card').hidden=!l.length;
  $('pacotes').innerHTML=l.map(k=>`<div class="item"><div><b>${esc(k.paciente)}</b><div class="meta">${k.sessoes-k.usadas} de ${k.sessoes} sessões · pago ${dBR(k.data)} · ${brl(+k.valor)}</div></div>
    <div><button class="small" type="button" data-sess="${k.paciente_id}">+1 sessão hoje</button></div></div>`).join('')}
document.addEventListener('click',async e=>{const id=e.target.dataset&&e.target.dataset.sess;if(!id)return;e.target.disabled=true;
  const r=await sb.rpc('link_sessao',{tok:TOK,p_paciente:id,p_data:new Date().toLocaleDateString('sv')});
  if(r.error){e.target.disabled=false;avisa('Não consegui marcar a sessão. Tente de novo.',true);return}
  avisa(r.data.restam?`Sessão marcada. Restam ${r.data.restam}.`:'Sessão marcada. Pacote encerrado.');pacotesTela()});
// Situação da conta (supabase/010): teste com prazo, só leitura quando vence; sem a função no banco, segue como antes
async function contaTela(){
  cliTela();
  const r=await sb.rpc('minha_conta',{tok:TOK});if(r.error||!r.data){if(EXST===null){EXST='falhou';try{proximaAcao()}catch(e){console.warn('[rs] lancar.js:conta',e)}}return}planoTela();extrasTela(r.data.plano);$('aj-kit').hidden=!(r.data.plano&&r.data.situacao==='ativa');
  CONTA=r.data;const c=r.data, leitura=['leitura','cancelada','pausada'].includes(c.situacao),pausada=c.situacao==='pausada', teste=c.situacao==='teste'&&c.teste_ate;
  const dias=teste?Math.round((new Date(c.teste_ate)-new Date(hojeISO()))/864e5):0;
  document.body.classList.toggle('leitura',leitura);
  $('conta').hidden=!(leitura||teste);$('conta').className='msg'+(leitura?' err':'');
  $('conta').textContent=pausada?'Seu plano está pausado: nada foi apagado e você pode consultar tudo. Ao fim da pausa (até 60 dias) o suporte retoma a conta e a cobrança com você; para voltar antes, peça em Ajuda > Pausar meu plano.':leitura?'Sua conta está só para consulta: nada foi apagado e você pode ver tudo, mas não lançar. Para continuar, escolha seu plano em Ajuda > Seu plano.'
    :teste?`Teste grátis: ${dias>1?`faltam ${dias} dias`:dias===1?'termina amanhã':'termina hoje'} (até ${dBR(c.teste_ate)}).${c.conselho_ok?'':' Seu registro no conselho está em conferência pela Lado a Lado Saúde.'}`:'';
  $('b-sair').hidden=!c.logada&&!TOK;$('aj-seg').hidden=!c.logada||!!TOK;$('aj-pessoas').hidden=!c.logada||!!TOK;if(c.logada&&!TOK)pessoasTela();
}
// 8i: clínica do grupo. A secretária (ou a Lado a Lado Saúde) emite por procuração para o CPF de quem emite; sem o 025, o cartão fica escondido.
async function cliTela(){const r=await sb.rpc('minha_clinica',{tok:TOK}),l=r.error?[]:r.data||[];$('aj-cli').hidden=!l.length;
  $('aj-cli').innerHTML=l.map(c=>{const s=c.secretaria,quem=c.emissao==='secretaria'&&s&&s.cpf
      ?`a secretária ${esc(s.nome||'')} (CPF ${esc(s.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'))})`:'a Lado a Lado Saúde (veja o CPF em Ajuda > Procuração)';
    return `<h2>Clínica ${esc(c.nome)}</h2><div class="sub">Seus atendimentos desta clínica entram pelo relatório da secretária. Quem emite seus recibos no Receita Saúde: ${quem}.${c.procuracao_ok?' Procuração conferida.':' Falta a procuração no e-CAC para esse CPF, com o serviço IRPF - Carnê Leão Web.'}</div>
      <button type="button" class="small" data-sair-cli="${esc(c.id)}">Sair desta clínica</button>`}).join('<hr>')}
$('aj-cli').onclick=async e=>{const id=e.target.dataset.sairCli;if(!id)return;
  if(!confirm('Sair desta clínica? A secretária deixa de ver e lançar seus atendimentos. O que já foi lançado continua seu.'))return;
  const r=await sb.rpc('sair_clinica',{tok:TOK,p_clinica:id});if(r.error){console.warn('[rs] lancar.js:sair_clinica',r.error);avisa('Não foi possível sair agora. Tente de novo ou escreva *suporte* no WhatsApp.',true);return}
  avisa('Você saiu da clínica.');cliTela()};

// Quem tem acesso à conta (supabase/058): secretária ou assistente do consultório. Só o dono, com a conta de e-mail.
const PAPEL_NOME={assistente:'Secretária ou assistente',assessor:'Contador ou assessor',secretaria:'Secretária da clínica',socio:'Sócio (só leitura)'};
const ERROS_PE={'essa pessoa ainda nao tem conta':'Essa pessoa ainda não entrou no app. Peça que ela entre em entrar.html com este e-mail e tente de novo.','voce ja tem acesso':'Esse é o seu próprio e-mail.','outro acesso':'Essa pessoa já tem outro tipo de acesso à sua conta.','segundo fator':'Confirme o código do 2º fator e tente de novo.','so o dono':'Só o dono da conta dá acesso.'};
const traduzPe=m=>Object.entries(ERROS_PE).find(([k])=>String(m).includes(k))?.[1]||'Não consegui. Confira a internet e tente de novo.';
let PROF_ID=null;
async function pessoasTela(){
  const m=await sb.rpc('minha_profissional');if(m.error||!m.data){$('aj-pessoas').hidden=true;return}PROF_ID=m.data;
  const r=await sb.rpc('pessoas_com_acesso',{prof:PROF_ID});if(r.error){$('pe-lista').innerHTML='<div class="sub">Não consegui carregar a lista agora.</div>';return}
  const l=(r.data||[]);
  $('pe-lista').innerHTML=l.length?l.map(x=>`<div class="item" style="grid-template-columns:1fr auto;gap:8px"><div><b>${esc(x.email)}</b><div class="sub">${esc(PAPEL_NOME[x.papel]||x.papel)}${x.empresa?' · '+esc(x.empresa):''} · desde ${esc(String(x.desde).slice(0,10).split('-').reverse().join('/'))}</div></div>
    ${x.papel==='secretaria'?'':`<button type="button" class="small" data-tira="${esc(x.user_id)}" data-emp="${esc(x.empresa_id||'')}">Tirar acesso</button>`}</div>`).join(''):'<div class="sub">Ninguém além de você.</div>';
  $('pe-lista').querySelectorAll('[data-tira]').forEach(b=>b.onclick=async()=>{b.disabled=true;
    const a={prof:PROF_ID,p_user:b.dataset.tira};if(b.dataset.emp)a.emp=b.dataset.emp;
    const q=await sb.rpc('tirar_acesso',a);if(q.error){b.disabled=false;avisa(traduzPe(q.error.message),true);return}avisa('Acesso retirado.');pessoasTela()})}
$('b-pe-dar').onclick=async()=>{const e=$('pe-email').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){avisa('Escreva o e-mail completo.',true);return}
  if(!PROF_ID){avisa('Entre com o seu e-mail para dar acesso.',true);return}
  const b=$('b-pe-dar');b.disabled=true;const r=await sb.rpc('dar_acesso_assistente',{prof:PROF_ID,p_email:e});b.disabled=false;
  if(r.error){avisa(traduzPe(r.error.message),true);return}$('pe-email').value='';avisa('Acesso dado. Ela entra pelo painel com o e-mail dela.');pessoasTela()};
// Histórico de cobranças (supabase/058)
async function historicoCobrancas(){const r=await sb.rpc('minhas_cobrancas',{tok:TOK});if(r.error)return;const l=r.data||[];
  const ST={paga:'Paga',pendente:'Em aberto',vencida:'Vencida'};
  $('pl-hist-lista').innerHTML=l.length?l.map(c=>`<div class="item" style="grid-template-columns:1fr auto;gap:8px"><div><b>${esc(dBR(c.vencimento))}</b> · ${esc(c.plano)}<div class="sub">${esc(ST[c.status]||c.status)}${c.pago_em?' em '+esc(dBR(String(c.pago_em).slice(0,10))):''}${c.link?` · <a href="${esc(c.link)}" target="_blank" rel="noopener">Pagar</a>`:''}</div></div><b class="num">${brl(c.valor)}</b></div>`).join(''):'<div class="sub">Nenhuma cobrança ainda.</div>'}
// Plano e cobrança (supabase/013 + função cobranca). Sem a função no banco, o cartão fica escondido.
let PL=null;
async function planoTela(){const r=await sb.rpc('minha_cobranca',{tok:TOK});if(r.error||!r.data)return;PL=r.data;$('aj-plano').hidden=false;historicoCobrancas();
  const c=PL.cobranca,nome=k=>(PL.planos.find(x=>x.codigo===k)||{}).nome||k;
  $('pl-sit').innerHTML=c&&c.status!=='paga'?`Cobrança ${c.status==='vencida'?'<b>vencida</b>':'em aberto'}: ${brl(c.valor)}, vencimento ${dBR(c.vencimento)}. <a href="${esc(c.link||'#')}" target="_blank" rel="noopener">Pagar agora</a>`
    :PL.plano&&PL.situacao==='ativa'?`Plano ${esc(nome(PL.plano))}${PL.ciclo?` (${PL.ciclo})`:''}, em dia.`
    :PL.situacao==='teste'?`Teste grátis até ${dBR(PL.teste_ate)}. Escolha o plano agora e a 1ª cobrança vence só no fim do teste.`
    :'Escolha um plano para voltar a lançar. Nada foi apagado.';
  if(PL.fundadora)$('pl-sit').innerHTML+=' <b>Fundadora: 30% de desconto.</b>';
  const ciclo=(document.querySelector('[name=pl-ciclo]:checked')||{}).value||'mensal';
  $('as-lista').innerHTML=PL.planos.filter(p=>!['empresa','clinica'].includes(p.codigo)).map(p=>{const atual=PL.situacao==='ativa'&&PL.plano===p.codigo,v=ciclo==='anual'?p.anual:p.mensal;
    return `<div class="item" style="grid-template-columns:1fr;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(p.nome)}</b><b class="num">${p.codigo==='contador'?'<span class="sub">a partir de </span>':''}${brl(v)}<span class="sub">/${ciclo==='anual'?'ano':'mês'}</span></b></div>
      <div class="sub">${esc(p.resumo)}</div>${atual?'<div class="sub"><b>Seu plano atual</b></div>':p.codigo==='contador'?'<div class="sub"><b>Sob consulta pelo WhatsApp.</b> Depende de contador habilitado no CRC. Sem cobrança agora; a equipe combina com você antes de começar.</div>':`<button type="button" data-plano="${p.codigo}">${PL.plano_pedido===p.codigo&&c&&c.status!=='paga'?'Ver cobrança':'Quero este'}</button>`}</div>`}).join('')}
document.querySelectorAll('[name=pl-ciclo]').forEach(r=>r.onchange=planoTela);
document.addEventListener('click',async e=>{const k=e.target.dataset&&e.target.dataset.plano;if(!k)return;
  const ciclo=document.querySelector('[name=pl-ciclo]:checked').value,p=PL.planos.find(x=>x.codigo===k);
  if(!confirm(`Plano ${p.nome}, ${ciclo}: ${brl(ciclo==='anual'?p.anual:p.mensal)}. Abrir a página de pagamento?`))return;
  e.target.disabled=true;const w=window.open('about:blank','_blank');
  try{const {data}=await sb.auth.getSession(),h={'Content-Type':'application/json',apikey:CONFIG.chave};if(data.session)h.Authorization='Bearer '+data.session.access_token;
    const r=await fetchTL(CONFIG.url+'/functions/v1/cobranca',{method:'POST',headers:h,body:JSON.stringify({acao:'assinar',tok:TOK,plano:k,ciclo})});
    const j=await r.json();if(!r.ok||!j.link)throw new Error(j.erro||r.status);
    if(j.ensaio){if(w)w.close();avisa(`Modo de teste: nenhuma cobrança real foi criada (${brl(j.valor)}, vencimento ${dBR(j.vencimento)}).`)}
    else if(w)w.location=j.link;else location.href=j.link;
    await planoTela()}
  catch(err){if(w)w.close();avisa(/sob consulta|lista de espera/i.test(String(err&&err.message))?String(err.message):'Não consegui abrir o pagamento agora. Tente de novo ou fale com a Lado a Lado Saúde.',true,10000)}
  e.target.disabled=false});

// ---------- Procuração, pacote Vire CNPJ e preferências (supabase/016; revisão de 28/10/2026) ----------
let EX=null,CONTA=null,PROC_CORR=false,EXST=null,PROC_DIAS=null,PROC_ST=null;   // EXST: null=carregando, 'ok', 'falhou' (auditor frio 14/12: trilha e cartao so desenham depois de saber o estado da procuracao)
const TIT_PROC='Falta a sua procuração no e-CAC';   // titulo UNICO da procuracao (cartao do Início e secao)
const guardaLocal={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
async function extrasTela(plano,tent){let r;try{r=await sb.rpc('meus_extras',{tok:TOK})}catch(e){r={error:e}}
  if(r.error||!r.data){if(!EX){EXST='falhou';try{trilhaTela();proximaAcao()}catch(e){console.warn('[rs] lancar.js:extras',e)}if(!tent)setTimeout(()=>extrasTela(plano,1),5000)}return}   // auditor frio 14/12: falha de meus_extras nao deixa a trilha congelada; desenha sem a procuracao e tenta de novo 1 vez
  EX=r.data;EXST='ok';if(EX.drive_contas)$('drive-url').value=EX.drive_contas;empTela();
  // Procuração: todo plano precisa (nós emitimos); conferida some
  // 13/12/2026 (Lote 12): a conferência da Assessoria (167) pode PEDIR CORREÇÃO ou marcar como VENCIDA: o Início mostra o motivo e a orientação (antes só a tela procuracao.html mostrava)
  let ps=null;try{const q=await sb.rpc('link_status_procuracao',{tok:TOK});if(!q.error)ps=q.data}catch(e){console.warn('[rs] lancar.js:proc',e)}
  const corr0=!!ps&&(ps.status==='correcao_solicitada'||ps.status==='vencida');
  // 17/12 (Fernanda): a validade da procuração aparece no Início para sempre (não só nos 30 primeiros dias): verde = válida, amarelo = vence em até 30 dias, vermelho = venceu.
  PROC_ST=ps?ps.status:'nao_informada';
  PROC_DIAS=ps&&ps.status==='aprovada'&&ps.validade?Math.round((new Date(ps.validade+'T12:00:00')-new Date(hojeISO()+'T12:00:00'))/864e5):null;
  const avencer=PROC_DIAS!==null&&PROC_DIAS>=0&&PROC_DIAS<=30,corr=corr0||avencer;
  {const ok=$('i-procok');if(ok){const v=PROC_DIAS!==null&&PROC_DIAS>30;ok.hidden=!v;if(v)$('procok-t').textContent='✓ Procuração válida até '+dBR(ps.validade)+'. Quando faltar 30 dias, avisamos aqui para você renovar.'}}
  $('i-proc').hidden=EX.procuracao==='conferida'&&!corr;
  const env=EX.procuracao==='enviada'&&!corr;$('b-proc').hidden=env;$('proc-passos').open=(!env&&!$('proc-passos').dataset.visto)||corr;
  $('proc-sit').textContent=avencer?`A sua procuração vence ${PROC_DIAS===0?'hoje':PROC_DIAS===1?'amanhã':'em '+PROC_DIAS+' dias'} (${dBR(ps.validade)}). Depois dessa data não conseguimos emitir os seus recibos. Faça uma nova no e-CAC com o passo a passo abaixo e toque em "Já fiz a procuração".`:corr?(ps.status==='vencida'?'A sua procuração venceu. Cadastre uma nova no e-CAC e toque em "Já fiz a procuração".':'Precisamos de um ajuste na sua procuração'+(ps.motivo?': '+ps.motivo+'.':'.')+(ps.orientacao?' '+ps.orientacao:'')+' Depois de corrigir, toque em "Já fiz a procuração".'):env?`Recebemos o seu aviso${EX.procuracao_em?' em '+new Date(EX.procuracao_em).toLocaleDateString('pt-BR'):''}. A Lado a Lado Saúde confere no e-CAC em até 1 dia útil.`
    :'Com ela a Lado a Lado Saúde emite os seus recibos no Receita Saúde. Leva 5 minutos.';
  $('i-proc').querySelector('h2').textContent=avencer?'Sua procuração vai vencer':corr?(ps.status==='vencida'?'Sua procuração venceu':'Ajuste na sua procuração'):env?'Procuração em conferência':TIT_PROC;
  $('pf-novidades').checked=!!EX.aceita_novidades;$('pf-recpac').checked=!!EX.recibo_paciente;if(D)cnpjTela($('i-mes').value);
  PROC_CORR=corr;try{trilhaTela();proximaAcao();if(D)telaIni()}catch(e){console.warn('[rs] lancar.js:165',e)}}   // 21/12: telaIni() também aqui, senão #ped-aviso-proc só aparecia depois de um clique (corrida com carrega())   // 14/12/2026 (Lote 16): so DEPOIS de resolver link_status_procuracao (antes rodava com o Início ainda desatualizado)
$('proc-passos').ontoggle=()=>$('proc-passos').dataset.visto=1;
$('b-proc').onclick=async()=>{if(!confirm('Você cadastrou a procuração no e-CAC para o CPF do responsável pela Lado a Lado Saúde, com o serviço IRPF - Carnê Leão Web?'))return;
  const r=await sb.rpc('link_pedido',{tok:TOK,p_tipo:'procuracao',p_media:null,p_economia:null,p_origem:'app'});
  if(r.error){avisa('Não consegui avisar agora. Tente de novo ou fale com a Lado a Lado Saúde.',true);return}
  avisa('Obrigado pelo aviso! A Lado a Lado Saúde confere no e-CAC.');extrasTela(PL&&PL.plano)};
// Aviso de CNPJ: Quero conversar (pedido no Admin) · Ver a conta · Agora não (some por 30 dias)
let CJ=null;
function cnpjTela(m){CJ=cnpjAviso(pagos(),D.despesas,m,guardaLocal.get('rs_inss20')==='1');const ate=+guardaLocal.get('rs_cnpj_nao')||0,pedido=EX&&EX.pedido_cnpj;
  $('i-cnpj').hidden=!(CJ?.mostra||pedido)||(!pedido&&Date.now()<ate);if($('i-cnpj').hidden)return;
  $('cj-txt').textContent=pedido?'Seu pedido de CNPJ está sob consulta: a equipe fala com você no WhatsApp para combinar o escopo (depende de contador habilitado no CRC). Sem cobrança agora.'
    :`Talvez compense virar empresa em 2027. Pela sua média dos últimos 3 meses (${brl(CJ.R)}), como CNPJ no Simples você pagaria cerca de ${brl(CJ.eco)} a menos por mês, já contando o contador. É uma estimativa: quem decide é você, com um contador. A abertura do CNPJ é sob consulta pelo WhatsApp e depende de contador habilitado no CRC.`;
  $('cj-btns').hidden=!!pedido;$('cj-conta').textContent=CJ?CJ.txt+' Quando a abertura estiver disponível, quem abre o CNPJ antes da virada do ano pode escolher o Simples já na abertura (a equipe confirma o prazo na época).':''}
$('b-cj-conta').onclick=()=>$('cj-conta').hidden=!$('cj-conta').hidden;
$('b-cj-nao').onclick=()=>{guardaLocal.set('rs_cnpj_nao',String(Date.now()+30*864e5));$('i-cnpj').hidden=true};
$('b-cj-quero').onclick=async()=>{$('b-cj-quero').disabled=true;
  const r=await sb.rpc('link_pedido',{tok:TOK,p_tipo:'cnpj',p_media:CJ?Math.round(CJ.R):null,p_economia:CJ?CJ.eco:null,p_origem:'app'});
  $('b-cj-quero').disabled=false;if(r.error){avisa('Não consegui mandar o pedido. Tente de novo ou fale com a Lado a Lado Saúde.',true);return}
  if(EX)EX.pedido_cnpj='novo';cnpjTela($('i-mes').value);avisa('Pedido enviado. A Lado a Lado Saúde chama você no WhatsApp.')};
// Desbloqueio sem pessoa (reunião o contador consultor 31/10, item 42, supabase/032): só com a conta logada pelo e-mail (código de 6 números)
$('b-meu-link').onclick=async()=>{if(!confirm('Gerar link novo? Os aparelhos e o PIN antigos param de funcionar.'))return;
  const r=await sb.rpc('meu_link_novo');if(r.error){avisa('Não consegui. Saia e entre de novo com o e-mail.',true);return}
  const u=new URL('lancar.html#'+r.data,location.href).href;$('meu-link').innerHTML=`Link novo: <a href="${esc(u)}">abrir e criar o PIN</a>. Salve no seu WhatsApp; não repasse.`;avisa('Link novo gerado.')};
$('b-meu-zap').onclick=async()=>{const r=await sb.rpc('meu_whatsapp',{p_fone:$('meu-zap').value});
  if(r.error){const m=r.error.message||'';avisa(/invalido/.test(m)?'WhatsApp com DDD, ex.: 27 99999-9999.':/entre com o e-mail/.test(m)?'Para trocar o WhatsApp, entre com o e-mail da conta (e confirme o 2º fator, se tiver).':'Não consegui salvar. Esse número pode já estar em outra conta.',true);return}
  $('meu-zap').value='';avisa('Número salvo: o zap já reconhece. A Lado a Lado Saúde confere a troca por segurança.')};
// Próxima ação (18/11/2026): um único recado no topo do Início, na ordem de importância
function proximaAcao(){const t=$('px-t'),sub=$('px-s'),b=$('px-b');if(!t)return;if(EXST===null)return;   // ainda carregando a procuracao: mantem 'Carregando...' em vez de piscar um passo que muda
  const tProc=()=>($('i-proc')&&$('i-proc').querySelector('h2')?$('i-proc').querySelector('h2').textContent:TIT_PROC);
  const pend=(typeof pagos==='function'?pagos().filter(x=>!x.emitido&&!x.em_pedido):[]),proc=$('i-proc')&&!$('i-proc').hidden&&EX&&(PROC_CORR||(EX.procuracao!=='enviada'&&EX.procuracao!=='conferida'));   // procuracao conferida mas com correcao pedida/vencida TAMBEM e a proxima acao
  const mes=new Date().toISOString().slice(0,7),dosMes=(typeof pagos==='function'?pagos():[]).filter(x=>String(x.data||'').startsWith(mes));
  const vai=(titulo,texto,rot,fn)=>{t.textContent=titulo;sub.textContent=texto;b.hidden=!rot;if(rot){b.textContent=rot;b.onclick=fn}};
  // 14/12/2026 (re-APROVO do agy): com a trilha visivel, o cartao mostra o MESMO passo que ela (lancar, zap, procuracao): uma fonte so de ordem. Correcao de procuracao pedida passa na frente de tudo.
  if(!PROC_CORR){const tr=$('i-trilha');if(tr&&!tr.hidden&&typeof trilhaPassos==='function'){const x=trilhaPassos().find(y=>!y.ok&&!y.opc);if(x&&['lancar','proc'].includes(x.id))return vai(x.id==='proc'?tProc():x.t,x.d,x.rot,x.fn)}}
  // 14/12/2026 (alinhado com o agy): a ordem e a da trilha. Conta sem nenhum atendimento lancado: LANCAR vem antes da procuracao (resultado em 1 minuto); a procuracao sobe antes so quando ha atendimento ou correcao pedida
  const totalPag=(typeof pagos==='function'?pagos().length:0);
  if(proc&&(PROC_CORR||totalPag>0))return vai(tProc(),'É o que permite à Lado a Lado Saúde emitir os recibos em seu nome. Leva poucos minutos e você cancela quando quiser.','Ver o passo a passo',()=>{$('i-proc').scrollIntoView({behavior:'smooth',block:'start'});const d=$('proc-passos');if(d)d.open=true});
  if(pend.length)return vai(`${pend.length} atendimento${pend.length>1?'s':''} ainda sem pedido de recibo`,`Total de ${brl(pend.reduce((s,x)=>s+ +x.valor,0))}. Peça o recibo e você recebe em até 1 dia útil.`,'Pedir o recibo agora',()=>$('i-pendcard').scrollIntoView({behavior:'smooth',block:'start'}));
  if(!dosMes.length)return vai(totalPag===0?'Lance o seu primeiro atendimento':'Lance o primeiro atendimento do mês','É rápido: paciente, valor e forma de pagamento. O resto a gente organiza.','Lançar agora',()=>document.querySelector('nav button[data-t=t-lan]').click());
  vai('Tudo em dia por aqui ✅','Seus atendimentos do mês estão lançados e sem recibo pendente. Veja abaixo o seu mês.','',null)}
// Meus recibos (18/11/2026): lista os PDFs já emitidos, por mês, com os links de 1 hora que a função zap devolve (os mesmos do "baixar tudo")
$('b-meus-rec').onclick=async()=>{const box=$('meus-rec'),b=$('b-meus-rec');b.disabled=true;
  let pinMR=null;if(TOK){pinMR=await pedePinExporta();if(pinMR===null){b.disabled=false;return}}   // 12/12: com o link do aparelho o PIN é pedido na hora (a função zap confere no banco)
  box.textContent='Procurando seus recibos...';
  try{const {data}=await sb.auth.getSession(),h={'Content-Type':'application/json',apikey:CONFIG.chave};if(data.session)h.Authorization='Bearer '+data.session.access_token;
    const f=await fetchTL(CONFIG.url+'/functions/v1/zap',{method:'POST',headers:h,body:JSON.stringify({acao:'exportar',tok:TOK,pin:pinMR})});
    const pdfs=f.ok?((await f.json()).pdfs||[]):null;
    if(pdfs===null&&f.status===429){box.textContent='Você já fez 3 exportações na última hora. Tente de novo daqui a pouco.'}
    else if(pdfs===null&&f.status===403){box.textContent='PIN errado ou link inválido. Confira os 4 números do PIN e tente de novo (5 erros seguidos bloqueiam por 15 minutos).'}
    else if(pdfs===null){box.textContent='Não consegui abrir agora. Tente de novo daqui a pouco ou escreva "recibos" no WhatsApp.'}
    else if(!pdfs.length){box.textContent='Ainda não há recibos emitidos. Quando houver, eles aparecem aqui.'}
    else{const por={};pdfs.forEach(p=>{const m=(String(p.nome).replace(/_+/g,' ').match(/ - (\d{2})-(\d{4}) - /)||[]);const k=m[2]?m[2]+'-'+m[1]:'0000-00';(por[k]=por[k]||[]).push(p)});
      box.innerHTML=Object.keys(por).sort().reverse().map(k=>`<div class="item"><b>${k==='0000-00'?'Outros':k.split('-').reverse().join('/')}</b></div>`+por[k].map(p=>`<div class="item"><div>${esc(String(p.nome).replace(/\.pdf$/i,'').replace(/^recibos?\/.*\//i,''))}</div><a class="small" href="${esc(p.url)}" target="_blank" rel="noopener" download>Baixar</a></div>`).join('')).join('')}}
  catch(e){box.textContent='Não consegui abrir agora. Tente de novo.'}
  b.disabled=false};
// Índice da Ajuda (18/11/2026): rola até o bloco, sem mexer na URL (o # guarda o código do link)
document.querySelectorAll('#aj-indice [data-vai]').forEach(b=>b.onclick=()=>{const e=$(b.dataset.vai);if(e){e.scrollIntoView({behavior:'smooth',block:'start'});const d=e.querySelector&&e.querySelector('details');if(d)d.open=true}});
// Início: blocos de apoio recolhíveis (abertos só se tiver algo a fazer); "Seu mês" e "Recibos para pedir" ficam sempre abertos
(function(){const alvo=['i-recibos'];alvo.forEach(id=>{const c=$(id);if(!c)return;const h=c.querySelector('h2');if(!h)return;
  const corpo=[...c.children].filter(x=>x!==h);const b=document.createElement('button');b.type='button';b.className='small recolhe-b';b.setAttribute('aria-expanded','false');b.textContent='Abrir';
  const fecha=v=>{corpo.forEach(x=>x.style.display=v?'none':'');b.textContent=v?'Abrir':'Fechar';b.setAttribute('aria-expanded',String(!v))};
  h.dataset.recolhe='1';h.appendChild(b);fecha(true);b.onclick=()=>fecha(b.getAttribute('aria-expanded')==='true')})})();
// Agenda: baixar as datas (.ics, funciona no Google, Apple e Outlook); sem servidor, sem dado do paciente
$('b-ics').onclick=()=>{const it=agenda(),z=n=>String(n).padStart(2,'0'),dia=d=>`${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}`,agora=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const linhas=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Lado a Lado Saude//Agenda fiscal//PT-BR','CALSCALE:GREGORIAN'];
  it.forEach((x,i)=>{const fim=new Date(x.d);fim.setDate(fim.getDate()+1);const tx=t=>String(t).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
    linhas.push('BEGIN:VEVENT',`UID:lls-${dia(x.d)}-${i}@ladoaladosaude.com.br`,`DTSTAMP:${agora}`,`DTSTART;VALUE=DATE:${dia(x.d)}`,`DTEND;VALUE=DATE:${dia(fim)}`,`SUMMARY:${tx(x.t)}`,`DESCRIPTION:${tx(x.s)}`,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Amanhã: '+tx(x.t),'END:VALARM','END:VEVENT')});
  linhas.push('END:VCALENDAR');const u=URL.createObjectURL(new Blob([linhas.join('\r\n')],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download='agenda-fiscal-lado-a-lado-saude.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
// Área da empresa (frente Empresa ligada no config.js): atalho na Ajuda para quem tem ou vai abrir CNPJ
if(typeof CONFIG!=='undefined'&&CONFIG.empresa){$('aj-empresa').hidden=false;$('b-empresa').onclick=()=>{location.href='empresa/cliente.html'}}
// Direitos do titular (LGPD art. 18, SQL 054): arquivo do cadastro e pedido de exclusão (2 toques, sem janela de confirmação do navegador)
$('b-lgpd-json').onclick=async()=>{const r=await exporta('link_exportar_dados');
  if(r.error){$('lgpd-st').textContent=msgExporta(r,'Não consegui gerar agora. Tente de novo daqui a pouco ou escreva *suporte* no WhatsApp.');return}
  const b=new Blob([JSON.stringify(r.data,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download='meus-dados-lado-a-lado-saude.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  $('lgpd-st').textContent='Arquivo gerado e baixado. Guarde em lugar seguro: ele tem dados dos seus pacientes.'};
$('b-lgpd-excluir').onclick=async()=>{const b=$('b-lgpd-excluir');
  if(!b.dataset.ok){b.dataset.ok='1';b.textContent='Confirmar o pedido de exclusão';$('lgpd-st').textContent='Atenção: a conta deixa de funcionar quando a exclusão for feita. Toque de novo para confirmar.';return}
  const r=await sb.rpc('link_pedir_exclusao',{tok:TOK,p_motivo:$('lgpd-motivo').value});delete b.dataset.ok;b.textContent='Pedir a exclusão da minha conta';
  if(r.error){$('lgpd-st').textContent=/em andamento/.test(r.error.message)?'Você já tem um pedido de exclusão em andamento.':'Não consegui registrar agora. Escreva *suporte* no WhatsApp.';return}
  $('lgpd-st').textContent='Pedido registrado. A equipe responde até '+new Date(r.data.prazo_ate).toLocaleDateString('pt-BR')+'. '+r.data.aviso};
$('pf-recpac').onchange=async e=>{const r=await sb.rpc('link_recibo_paciente',{tok:TOK,p_ok:e.target.checked});  // reunião o contador consultor 31/10, item 50
  if(r.error){e.target.checked=!e.target.checked;avisa('Não consegui salvar.',true);return}EX.recibo_paciente=e.target.checked;   // marcar = declaração de consentimento (223): o banco grava a data; desmarcar revoga
  avisa(e.target.checked?'Declaração registrada: o recibo vai aos números que você cadastrar na ficha de cada paciente (com PARAR permanente). Confira os números: o que for digitado errado chega a outra pessoa.':'Desligado: os recibos voltam a vir só para você.')};
// 18/12 (Termos v1.9): a cl. 4.5 só vale para quem já era usuário a partir de 02/01/2027 (aviso de 15 dias, cl. 12.1); até lá a caixa não aparece
const HIST_DESDE='2027-01-02';if(new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})<HIST_DESDE){const l=$('pf-hist').closest('label');if(l)l.hidden=true}
$('pf-hist').onchange=async e=>{const r=await sb.rpc('link_historico_receita',{tok:TOK,p_ok:e.target.checked});   // 17/12: cl. 4.5 (opt-in expresso, desmarcado por padrão; o banco grava data, versão e período)
  if(r.error){e.target.checked=!e.target.checked;avisa('Não consegui salvar a sua escolha. Tente de novo.',true);return}
  $('pf-hist-st').textContent=r.data&&r.data.consentido?'Autorização registrada em '+new Date(r.data.em).toLocaleDateString('pt-BR')+' (últimos '+r.data.periodo_meses+' meses). A equipe avisa quando os pacientes estiverem cadastrados.':'Sem autorização.';
  avisa(e.target.checked?'Autorização registrada. Assim que a sua procuração estiver ativa, a equipe cadastra os seus pacientes e avisa.':'Autorização desfeita. Para eliminar o que já foi cadastrado, peça pela aba Ajuda.')};
// 21/12/2026 (Prontidão 05:20): antes rodava no carregamento do script, ANTES da sessão/TOK existirem; agora é chamada por carrega() depois que os dados chegam
async function histEstado(){try{const r=await sb.rpc('link_historico_receita_estado',{tok:TOK});if(!r.error&&r.data){$('pf-hist').checked=!!r.data.consentido;$('pf-hist-st').textContent=r.data.consentido?'Autorização registrada em '+new Date(r.data.em).toLocaleDateString('pt-BR')+' (últimos '+r.data.periodo_meses+' meses).':''}}catch(e){console.warn('[rs] estado do historico',e)}}
$('pf-inss20').checked=guardaLocal.get('rs_inss20')==='1';$('pf-inss20').onchange=e=>{guardaLocal.set('rs_inss20',e.target.checked?'1':'0');if(D)cnpjTela($('i-mes').value)};
$('pf-novidades').onchange=async e=>{const r=await sb.rpc('link_preferencias',{tok:TOK,p_cnpj:null,p_novidades:e.target.checked});
  if(r.error){e.target.checked=!e.target.checked;avisa('Não consegui salvar a preferência.',true);return}avisa(e.target.checked?'Combinado: avisamos as novidades no WhatsApp.':'Pronto: sem avisos de novidades.')};

// ---------- Levar os dados (revisão item 7): planilhas + PDFs num .zip, montado aqui no aparelho ----------
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zip(arqs){const enc=new TextEncoder(),partes=[],dir=[];let pos=0;
  const u16=v=>[v&255,(v>>8)&255],u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255];
  for(const a of arqs){const nome=enc.encode(a.nome),d=a.dados,c=crc32(d);
    const cab=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nome.length),...u16(0)]);
    partes.push(cab,nome,d);
    dir.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nome.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(pos)]),nome);
    pos+=cab.length+nome.length+d.length}
  const tam=dir.reduce((s,x)=>s+x.length,0);
  return new Blob([...partes,...dir,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(arqs.length),...u16(arqs.length),...u32(tam),...u32(pos),...u16(0)])],{type:'application/zip'})}
// CSV para o Excel em português: ponto e vírgula, vírgula decimal, acentos (BOM)
const csv=(cab,linhas)=>new TextEncoder().encode('﻿'+[cab,...linhas].map(l=>l.map(v=>{v=v==null?'':typeof v==='number'?(Number.isFinite(v)?Dinheiro.decimalParaPostgres(Dinheiro.centavosDeCalculo(v)).replace('.',','):''):String(v);v=csvCell(v);
  return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';')).join('\r\n'));
// ---------- Relatório do ano para o IR (revisão item 8): planilha e PDF (página de impressão do aparelho) ----------
// Andamento da declaração do IR (SQL 066, jornada J6): a equipe registra; aqui a cliente vê o estado e o recibo. Sem registro da equipe, não mostra nada.
async function irStatusTela(){const e=$('ir-status'),s=$('ir-ano');if(!e||!s)return;e.hidden=true;   // 13/12/2026 (Lote 12): também no login por e-mail (TOK vazio; o banco resolve pela sessão)
  try{const r=await sb.rpc('link_ir_status',{tok:TOK||'',p_ano:+s.value});if(r.error||!r.data)return;
    const T={nao_iniciada:'ainda não foi iniciada pelo contador.',em_andamento:'está em andamento com o contador.',transmitida:'foi transmitida à Receita.'};
    e.textContent=`Sua declaração de ${r.data.ano}: ${T[r.data.estado]||''}${r.data.estado==='transmitida'&&r.data.recibo?' Número do recibo: '+r.data.recibo+'.':''}`;e.hidden=false}catch(x){console.warn('[rs] status do IR',x)}}
function irAnos(){const as=[...new Set(D.atendimentos.map(a=>a.data.slice(0,4)))].sort().reverse(),s=$('ir-ano');if(!s)return;
  const v=s.value;s.innerHTML=(as.length?as:[hojeISO().slice(0,4)]).map(a=>`<option>${a}</option>`).join('');if(as.includes(v))s.value=v;if(!s.dataset.irs){s.dataset.irs='1';s.addEventListener('change',irStatusTela)}irStatusTela()}
const irDados=()=>relatorioIR(D.atendimentos.map(a=>({...a,valor:+a.valor})),D.despesas.map(d=>({...d,valor:+d.valor})),$('ir-ano').value,D.darfs||[]);
const mesBR=m=>m.split('-').reverse().join('/');
// Convênios no relatório do IR (item 28): rendimento de PJ, fora do Carnê-Leão
const irConv=ano=>{const L=cvAno(CV.lancs,CV.convenios,ano);return L.length?[[],['Convênios: rendimentos recebidos de pessoa jurídica (fora do Carnê-Leão)','CNPJ','Rendimento pago','IR retido','INSS retido'],...L.map(c=>[c.nome,c.cnpj||'falta o CNPJ',c.pago,c.irrf,c.inss])]:[]};
$('b-ir-csv').onclick=()=>{const R=irDados(),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv(['Mês','Recebido de pessoas físicas','Pacientes','Livro-caixa usado','INSS','Carnê-Leão devido','DARF a pagar','DARF pago','Pago em'],
    [...R.meses.map(x=>[mesBR(x.mes),x.rec,String(x.pacientes),x.lc,x.inss,x.devido,x.darf,x.pago?+x.pago.valor:'',x.pago?dBR(x.pago.pago_em):'']),['Total',R.tot.rec,'',R.tot.lc,R.tot.inss,R.tot.devido,R.tot.darf,R.tot.pago,''],[],['Despesas do ano por conta','Valor','Conta ITG 1000 (sugestão; o contador confirma)'],
    ...Object.entries(R.porConta).map(([n,v])=>[n,v,R.itgConta[n]||'']),[],['Receita',R.tot.rec,ITG_RECEITA],...irConv(R.ano)])],{type:'text/csv'}));a.download=`relatorio-ir-${R.ano}.csv`;document.body.appendChild(a);a.click();a.remove()};
// Prévia do IR para ela validar (ensaio 29/10, obs. 38): relatório × gov.br, com a validação registrada como pedido de prioridade
function irPrevTela(){const R=irDados(),gov={};document.querySelectorAll('[data-irg]').forEach(i=>{if(i.value.trim())gov[i.dataset.irg]=+i.value.replace(/\./g,'').replace(',','.')});
  const L=irPrevia(R,gov);$('ir-prev-l').innerHTML=L.map(x=>`<div class="item" style="grid-template-columns:1fr auto;align-items:center"><span>${x.nome}<br><b>${brl(x.nosso)}</b> aqui${x.ok===null?'':x.ok?' · <span style="color:#0b7a55">confere com o gov.br ✓</span>':` · <span style="color:#b3261e">diferença de ${brl(x.dif)}</span>`}</span>
    <input data-irg="${x.k}" inputmode="decimal" placeholder="no gov.br" value="${x.gov===null?'':String(x.gov).replace('.',',')}" style="width:110px"></div>`).join('');
  document.querySelectorAll('[data-irg]').forEach(i=>i.onchange=irPrevTela);return L}
$('b-ir-prev').onclick=()=>{$('ir-prev').hidden=false;irPrevTela()};
$('b-ir-ok').onclick=async()=>{const L=irPrevTela(),ano=$('ir-ano').value,falta=L.filter(x=>x.ok===null).length,cks=[...document.querySelectorAll('.ir-ck')].filter(c=>c.checked).length;
  if(falta){avisa(`Digite os ${falta} número${falta>1?'s':''} do gov.br antes de validar.`,true);return}
  const t=`[Imposto · PRIORIDADE] Prévia do IR ${ano} validada no app. `+L.map(x=>`${x.nome}: ${brl(x.nosso)} (gov.br ${brl(x.gov)}${x.ok?', confere':', DIFERENÇA '+brl(x.dif)})`).join('; ')+`. Itens do gov.br marcados: ${cks} de 3.`+($('ir-obs').value.trim()?' Obs.: '+$('ir-obs').value.trim():'');
  const r=await sb.rpc('link_suporte',{tok:TOK,p_texto:t.slice(0,1900)});if(r.error){avisa('Não consegui enviar. Tente de novo.',true);return}
  avisa(L.every(x=>x.ok)?'Prévia validada e enviada. A Lado a Lado Saúde fecha a declaração e avisa você.':'Enviada com as diferenças. A Lado a Lado Saúde confere com você antes de fechar.')};
$('b-ir-pdf').onclick=()=>{const R=irDados(),w=window.open('','_blank');if(!w){avisa('Libere a janela nova para gerar o PDF.',true);return}
  const td=v=>`<td style="text-align:right">${brl(v)}</td>`;
  w.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relatório IR ${R.ano}</title><style>body{font:13px system-ui,sans-serif;margin:24px;color:#1b2b26}
    h1{font-size:18px;color:#0f6b55}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border-bottom:1px solid #d6e2dd;padding:5px 6px;text-align:left}tfoot td{font-weight:700}.s{color:#5b6b66;font-size:12px}</style>
    <h1>Relatório do ano ${R.ano} para a declaração do IR</h1><div>${esc(D.nome||'')}</div><div class="s">Gerado em ${new Date().toLocaleDateString('pt-BR')} pela Lado a Lado Saúde</div>
    <table><thead><tr><th>Mês</th><th style="text-align:right">Recebido (PF)</th><th style="text-align:right">Pacientes</th><th style="text-align:right">Livro-caixa usado</th><th style="text-align:right">INSS</th><th style="text-align:right">Carnê-Leão devido</th><th style="text-align:right">DARF a pagar</th><th style="text-align:right">DARF pago</th></tr></thead>
    <tbody>${R.meses.map(x=>`<tr><td>${mesBR(x.mes)}</td>${td(x.rec)}<td style="text-align:right">${x.pacientes}</td>${td(x.lc)}${td(x.inss)}${td(x.devido)}${td(x.darf)}<td style="text-align:right">${x.pago?brl(+x.pago.valor)+' em '+dBR(x.pago.pago_em):x.darf?'não marcado':''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total</td>${td(R.tot.rec)}<td></td>${td(R.tot.lc)}${td(R.tot.inss)}${td(R.tot.devido)}${td(R.tot.darf)}${td(R.tot.pago)}</tr></tfoot></table>
    ${Object.keys(R.porConta).length?`<h1>Despesas do ano por conta</h1><table>${Object.entries(R.porConta).map(([n,v])=>`<tr><td>${esc(n)}<br><small>ITG 1000: ${esc(R.itgConta[n]||'')}</small></td>${td(v)}</tr>`).join('')}</table>`:''}
    ${(CV_A=>CV_A.length?`<h1>Convênios: rendimentos recebidos de pessoa jurídica</h1><p class="s">Não entram no Carnê-Leão. Na declaração, ficha "Rendimentos tributáveis recebidos de pessoa jurídica", um por convênio, com o CNPJ e o IR retido. Confira com o informe de rendimentos que o convênio manda até o fim de fevereiro.</p>
    <table><thead><tr><th>Convênio</th><th>CNPJ</th><th style="text-align:right">Rendimento pago</th><th style="text-align:right">IR retido</th><th style="text-align:right">INSS retido</th></tr></thead><tbody>${CV_A.map(c=>`<tr><td>${esc(c.nome)}</td><td>${c.cnpj?esc(c.cnpj):'<b>falta o CNPJ</b>'}</td>${td(c.pago)}${td(c.irrf)}${td(c.inss)}</tr>`).join('')}</tbody></table>`:'')(cvAno(CV.lancs,CV.convenios,R.ano))}
    <h1>Conferir mês a mês no Carnê-Leão Web</h1><p class="s">No gov.br, Meu Imposto de Renda &gt; Carnê-Leão &gt; Demonstrativo de Apuração, escolha o mês e compare linha a linha (ensaio 29/10, obs. 39):</p>
    <table><tr><th>No Carnê-Leão Web</th><th>Neste relatório</th></tr><tr><td>Rendimentos: Trabalho não assalariado</td><td>Recebido (PF)</td></tr><tr><td>Deduções: Previdência Oficial</td><td>INSS</td></tr>
    <tr><td>Deduções: Livro Caixa</td><td>Livro-caixa usado (limitado ao recebido do mês)</td></tr><tr><td>Base de cálculo</td><td>Recebido − INSS − Livro-caixa (− dependentes e pensão, se você lançou lá)</td></tr>
    <tr><td>Imposto devido / a pagar</td><td>Carnê-Leão devido / DARF a pagar</td></tr><tr><td>Pagamentos</td><td>DARF pago</td></tr></table>
    <p class="s">Diferença em algum mês? Use "Prévia para validar" no app ou mande <b>suporte</b> no WhatsApp.</p>
    <p class="s">Na declaração: importe os dados do Carnê-Leão Web (menu Declaração), que levam os rendimentos, o livro-caixa e o imposto de cada mês. Os recibos do Receita Saúde já aparecem na declaração pré-preenchida. "DARF a pagar" é o calculado; "DARF pago" é o que você marcou como pago no app ou no WhatsApp. O comprovante oficial fica no e-CAC (Pagamentos). Valores a conferir com o seu contador.</p>`);w.document.close();imprimeJanela(w)};   // 05/12: o <script> inline era bloqueado pela CSP; o print parte do opener
// K5 e K6 (09/11): relatório de um mês em PDF e conferência com o Demonstrativo do Carnê-Leão Web
const MESES_PT=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const rmMes=()=>{const m=$('rm-mes').value;if(m)return m;const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return iso(d).slice(0,7)};
const rmApura=()=>{const m=rmMes();return {m,ap:apura(D.atendimentos.filter(a=>a.pago!==false).map(a=>({...a,valor:+a.valor})),D.despesas.map(d=>({...d,valor:+d.valor})),m)}};
$('rm-mes').value=rmMes();
function rmClTela(){const {ap}=rmApura(),gov={};document.querySelectorAll('[data-rmg]').forEach(i=>{if(i.value.trim())gov[i.dataset.rmg]=+i.value.replace(/\./g,'').replace(',','.')});
  const L=confereCL(ap,gov);$('rm-cl-l').innerHTML=L.map(x=>`<div class="item" style="grid-template-columns:1fr auto;align-items:center"><span>${x.nome}<br><b>${brl(x.nosso)}</b> aqui${x.ok===null?'':x.ok?' · <span style="color:#0b7a55">confere ✓</span>':` · <span style="color:#b3261e">diferença de ${brl(x.dif)}</span>`}</span>
    <input data-rmg="${x.k}" inputmode="decimal" placeholder="no gov.br" value="${x.gov===null?'':String(x.gov).replace('.',',')}" style="width:110px"></div>`).join('')
    +(L.some(x=>x.ok===false)?'<div class="msg err">Há diferença. Confira se todos os recebimentos do mês têm recibo emitido e se o INSS e as despesas estão lançados no mês certo. Se persistir, mande <b>suporte</b> no WhatsApp.</div>':L.every(x=>x.ok)?'<div class="msg ok">Tudo confere com o Carnê-Leão Web.</div>':'');
  document.querySelectorAll('[data-rmg]').forEach(i=>i.onchange=rmClTela)}
$('b-rm-cl').onclick=()=>{$('rm-cl').hidden=false;rmClTela()};
$('rm-mes').onchange=()=>{if(!$('rm-cl').hidden)rmClTela()};
$('b-rm-pdf').onclick=()=>{const {m,ap}=rmApura(),w=window.open('','_blank');if(!w){avisa('Libere a janela nova para gerar o PDF.',true);return}
  const nome=`${MESES_PT[+m.slice(5)-1]}/${m.slice(0,4)}`,no=D.atendimentos.filter(a=>a.pago!==false&&a.data.startsWith(m)),dm=D.despesas.filter(d=>d.data.startsWith(m)&&d.codigo!==INSS),pg=(D.darfs||[]).find(x=>x.mes===m);
  const L=(a,b)=>`<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`,porConta={};dm.forEach(d=>{const k=nomeCod(d.codigo);porConta[k]=(porConta[k]||0)+ +d.valor});
  w.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fechamento ${nome}</title><style>body{font:13px system-ui,sans-serif;margin:24px;color:#1b2b26;max-width:720px}
    h1{font-size:18px;color:#0f6b55}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border-bottom:1px solid #d6e2dd;padding:5px 6px;text-align:left}.s{color:#5b6b66;font-size:12px}</style>
    <h1>Fechamento de ${nome}</h1><div>${esc(D.nome||'')}</div><div class="s">Gerado em ${new Date().toLocaleDateString('pt-BR')} pela Lado a Lado Saúde</div>
    <table>${L('Recebido de pessoas físicas ('+no.length+' recebimento'+(no.length===1?'':'s')+')',brl(ap.rec))+L('Livro-caixa usado',brl(ap.usado))+L('INSS',brl(ap.inss))+(ap.sobra?L('Despesa que passa para o mês seguinte',brl(ap.sobra)):'')
      +L('Carnê-Leão devido',brl(ap.cl.devido))+L('DARF a pagar',brl(ap.darf.pagar)+(ap.darf.adia?' (abaixo de R$ 10: soma ao mês seguinte)':''))+L('DARF pago',pg?brl(+pg.valor)+' em '+dBR(pg.pago_em):ap.darf.pagar?'não marcado':'—')}</table>
    ${Object.keys(porConta).length?`<h1>Despesas do mês por conta</h1><table>${Object.entries(porConta).map(([n,v])=>L(esc(n),brl(v))).join('')}</table>`:''}
    <p class="s">Estimativa para conferência: a apuração oficial é a do Demonstrativo do Carnê-Leão Web (gov.br). Valores a confirmar com o seu contador.</p>`);w.document.close();imprimeJanela(w)};   // 05/12: o <script> inline era bloqueado pela CSP; o print parte do opener
$('b-exportar').onclick=async()=>{const st=$('exp-st'),b=$('b-exportar');b.disabled=true;st.textContent='Juntando os seus dados...';
  try{const r=await exporta('link_exportar');if(r.error){const er=new Error(msgExporta(r,'Não consegui juntar os dados agora. Tente de novo.'));er.exporta=true;throw er}const X=r.data,pr=X.profissional||{};
    const loc=id=>(X.locais.find(l=>l.id===id)||{}).nome||'',sim=v=>v?'sim':'não',n=v=>v==null?null:+v;
    const ats=X.atendimentos.map(a=>({...a,valor:+a.valor})),pg=ats.filter(a=>a.pago!==false),ds=X.despesas.map(d=>({...d,valor:+d.valor}));
    const meses=[...new Set([...pg.map(a=>a.data.slice(0,7)),...ds.map(d=>d.data.slice(0,7))])].sort();
    const arqs=[
      {nome:'LEIA-ME.txt',dados:new TextEncoder().encode(`Lado a Lado Saúde: dados de ${pr.nome||''} (CPF ${pr.cpf||''}), baixados em ${new Date().toLocaleString('pt-BR')}.\r\n\r\nAs planilhas (.csv) abrem no Excel ou no Google Planilhas.\r\n- atendimentos.csv: cada atendimento, com o paciente, o valor e o recibo.\r\n- livro-caixa-mensal.csv: o que entrou, as despesas que abatem e o Carnê-Leão de cada mês.\r\n- pacientes.csv, despesas.csv e recibos-emitidos.csv.\r\n- recibos/ e posts/: os PDFs guardados pela Lado a Lado Saúde.\r\n\r\nGuarde os comprovantes por 5 anos. O livro-caixa oficial é o do Carnê-Leão Web (gov.br).`)},
      {nome:'pacientes.csv',dados:csv(['Nome','CPF','CPF de quem paga','WhatsApp','2º WhatsApp','E-mail','Ativo'],X.pacientes.map(p=>[p.nome,p.cpf,p.cpf_pagador,p.telefone,p.telefone2,p.email,sim(p.ativo)]))},
      {nome:'atendimentos.csv',dados:csv(['Data','Paciente','CPF','CPF de quem paga','Valor','Forma','Recebido','Local','Recibo do mês','Recibo confirmado na Receita'],
        ats.map(a=>[dBR(a.data),a.paciente,a.cpf,a.cpf_pagador,a.valor,a.forma,sim(a.pago!==false),loc(a.local_id),a.recibo_mes||'',sim(a.recibo_confirmado)]))},
      {nome:'despesas.csv',dados:csv(['Data','Conta','Conta ITG 1000','Valor que abate','Valor da conta','Local','Competência','Observação'],
        ds.map(d=>[dBR(d.data),nomeCod(d.codigo),itgDe(d.codigo),d.valor,n(d.valor_pago),loc(d.local_id),d.competencia,d.obs]))},
      {nome:'livro-caixa-mensal.csv',dados:csv(['Mês','Recebido','Despesas usadas','INSS','Carnê-Leão devido','DARF a pagar','Sobra para os meses seguintes'],
        meses.map(m=>{const ap=apura(pg,ds,m);return [m.split('-').reverse().join('/'),ap.rec,ap.usado,ap.inss,ap.darf.total,ap.darf.pagar,ap.sobra]}))},
      {nome:'recibos-emitidos.csv',dados:csv(['Tipo','Mês','Linhas','Gerado em','Confirmado na Receita em','Números dos recibos'],
        X.lotes.map(l=>[l.tipo,l.mes,l.linhas,l.gerado_em&&new Date(l.gerado_em).toLocaleDateString('pt-BR'),l.confirmado_em&&new Date(l.confirmado_em).toLocaleDateString('pt-BR'),(l.recibos||[]).join(' ')]))}];
    if(CV.lancs.length){const cn=id=>CV.convenios.find(c=>c.id===id)||{};arqs.push({nome:'convenios.csv',dados:csv(['Convênio','CNPJ','Data do atendimento','Data do pagamento','Paciente','Guia','Apresentado','Pago','Glosa','IR retido','INSS retido'],
      CV.lancs.map(x=>[cn(x.convenio_id).nome,cn(x.convenio_id).cnpj,x.data_atend&&dBR(x.data_atend),x.data_pag&&dBR(x.data_pag),x.paciente,x.guia,+x.apresentado,+x.pago,+x.glosa,+x.irrf,+x.inss]))})}
    // PDFs: links de 1 h da função zap; sem a função (ou sem PDFs), seguem só as planilhas
    let pdfFalhas=0;let pdfs=[];let semPdfsMotivo=null;   // 13/12/2026 (Lote 8): se a lista de PDFs falhar (PIN errado ou erro), o ZIP sai SEM os PDFs e a cliente é avisada com clareza
    try{const {data}=await sb.auth.getSession(),h={'Content-Type':'application/json',apikey:CONFIG.chave};if(data.session)h.Authorization='Bearer '+data.session.access_token;
      const f=await fetchTL(CONFIG.url+'/functions/v1/zap',{method:'POST',headers:h,body:JSON.stringify({acao:'exportar',tok:TOK,pin:exporta.ultimoPin||null})});exporta.ultimoPin=null;if(f.ok)pdfs=(await f.json()).pdfs||[];else semPdfsMotivo=f.status===403?'pin':f.status===429?'teto':'erro'}catch(e){semPdfsMotivo='erro';console.warn('[rs] exportar: lista de PDFs',e)}
    let k=0;for(const p of pdfs){st.textContent=`Baixando os PDFs: ${++k} de ${pdfs.length}...`;
      try{const f=await fetchTL(p.url);if(f.ok)arqs.push({nome:p.nome,dados:new Uint8Array(await f.arrayBuffer())});else pdfFalhas++}catch(e){pdfFalhas++;console.warn('[rs] exportar: PDF',e)}}
    const a=document.createElement('a');a.href=URL.createObjectURL(zip(arqs));a.download=`lado-a-lado-saude-${hojeISO()}.zip`;document.body.appendChild(a);a.click();a.remove();if(semPdfsMotivo)avisa(semPdfsMotivo==='teto'?'O arquivo foi baixado SEM os seus recibos em PDF: você já fez 3 exportações na última hora. Os dados (planilhas) estão no arquivo; tente de novo daqui a pouco para incluir os PDFs.':semPdfsMotivo==='pin'?'O arquivo foi baixado SEM os seus recibos em PDF, porque o PIN não foi aceito para essa parte. Os dados (planilhas) estão no arquivo. Para receber os PDFs, repita a exportação com o PIN certo.':'O arquivo foi baixado SEM os seus recibos em PDF: não consegui buscar a lista agora. Os dados (planilhas) estão no arquivo; tente de novo mais tarde para incluir os PDFs.',true,14000);else if(pdfFalhas>0)avisa(`O arquivo foi baixado, mas ${pdfFalhas} PDF(s) não puderam ser incluídos. Tente de novo mais tarde para receber todos.`,true);
    st.textContent=`Pronto: ${ats.length} atendimentos, ${ds.length} despesas e ${arqs.filter(x=>/\.pdf$/i.test(x.nome)).length} PDF(s).`}
  catch(e){console.error(e);st.textContent='';avisa(e&&e.exporta?e.message:'Não consegui juntar os dados agora. Tente de novo.',true)}
  b.disabled=false};

// Botão Voltar do celular/navegador (vistoria 19/11): cada aba aberta vira um passo do histórico; Voltar leva à aba anterior (e, na primeira, sai do app), em vez de sair de uma vez

// ---------- Plano do ano (20/11/2026): orçado × realizado + projeção (app/plano.js). O orçado fica neste aparelho (localStorage). ----------
const orcLer=ano=>{try{const o=JSON.parse(guardaLocal.get('rs_orc_'+ano)||'null');return o&&typeof o==='object'?{pad:o.pad||{rec:'',desp:''},rec:o.rec||{},desp:o.desp||{}}:{pad:{rec:'',desp:''},rec:{},desp:{}}}catch(e){return {pad:{rec:'',desp:''},rec:{},desp:{}}}};
// O orçado fica no aparelho (rápido e funciona sem internet) E na conta (SQL 062): trocou de celular, ele vem junto.
let PL_T=null;
const orcSujo=ano=>guardaLocal.get('rs_orc_sujo_'+ano)==='1';
const orcTem=o=>[o.pad.rec,o.pad.desp].some(v=>v!==''&&v!==undefined)||['rec','desp'].some(c=>Object.values(o[c]).some(v=>v!==''&&v!==undefined));
function planoSync(est){const e=$('pl-sync');if(!e)return;if(!orcTem(orcLer(String(new Date().getFullYear())))){e.textContent='';return}e.textContent=est==='conta'?'Guardado na sua conta: aparece em qualquer aparelho.':est==='gravando'?'Guardando…':'Guardado neste aparelho. Sobe para a sua conta quando tiver internet.'}
async function planoPush(ano){try{const r=await sb.rpc('link_plano_gravar',{tok:TOK,p_ano:+ano,p_dados:orcLer(ano)});if(r.error)throw r.error;guardaLocal.set('rs_orc_sujo_'+ano,'0');planoSync('conta')}catch(e){guardaLocal.set('rs_orc_sujo_'+ano,'1');planoSync('aparelho')}}
function orcGrava(ano,o){guardaLocal.set('rs_orc_'+ano,JSON.stringify(o));guardaLocal.set('rs_orc_sujo_'+ano,'1');clearTimeout(PL_T);PL_T=setTimeout(()=>planoPush(ano),500);planoSync('gravando')}
async function planoNuvem(){const ano=String(new Date().getFullYear());
  try{ if(orcSujo(ano)){await planoPush(ano);return}                       // mudou aqui e ainda não subiu: sobe
    const r=await sb.rpc('link_plano_ler',{tok:TOK,p_ano:+ano});if(r.error)throw r.error;
    if(r.data){const o=r.data;guardaLocal.set('rs_orc_'+ano,JSON.stringify({pad:o.pad||{rec:'',desp:''},rec:o.rec||{},desp:o.desp||{}}));guardaLocal.set('rs_orc_sujo_'+ano,'0');telaPlano();planoSync('conta')}   // a conta manda (outro aparelho pode ter mudado)
    else if(orcTem(orcLer(ano)))await planoPush(ano);                       // só existia neste aparelho: leva para a conta
    else planoSync('conta')
  }catch(e){planoSync('aparelho')}}
const numOuVazio=v=>{if(String(v==null?'':v).trim()==='')return '';const x=num(v);return isNaN(x)||x<0?'':x};   // 27/12: ponto decimal colado ("5000.50") não vira 500050
function orcEfetivo(o){const e={rec:{},desp:{}};for(let n=1;n<=12;n++)for(const c of['rec','desp']){const i=o[c][n];e[c][n]=i!==undefined&&i!==''?+i:(o.pad[c]!==''&&o.pad[c]!==undefined?+o.pad[c]:null)}return e}
function planoResumo(){
  const d=new Date(),ano=String(d.getFullYear()),o=orcLer(ano),P=planoAno(pagos(),D.despesas,ano,dISO(d),orcEfetivo(o));
  $('pl-ano').textContent=ano;
  $('pl-rec').textContent=brl(P.recAte);$('pl-orc').textContent=P.temOrc?brl(P.orcAno):'defina';$('pl-proj').textContent=P.projAno?brl(P.projAno.rec):'em 3 meses';
  const mt=$('pl-meter'),tx=$('pl-meter-txt'),alvo=P.temOrc&&P.orcAno>0?P.orcAno:(P.projAno?P.projAno.rec:0);
  mt.hidden=tx.hidden=!(alvo>0);
  if(alvo>0){const pc=P.recAte/alvo*100;mt.className='meter';mt.firstElementChild.style.width=Math.min(100,pc)+'%';
    tx.textContent=P.temOrc?`Você já recebeu ${Math.round(pc)}% do orçado do ano.`:`Você já recebeu ${Math.round(pc)}% do que a projeção indica para o ano.`;
    if(P.temOrc&&P.orcFech>0){const dif=P.recFech-P.orcFech;tx.textContent+=` Nos meses fechados: ${brl(P.recFech)} recebidos para ${brl(P.orcFech)} orçados (${dif>=0?'+':''}${brl(dif)}).`}}
  $('pl-txt').innerHTML=planoTexto(P).map((x,i)=>`<div class="${i===0?'msg':'sub'}">${esc(x)}</div>`).join('');
  const L=['<div class="r" role="row"><span class="h m" role="columnheader">Mês</span><span class="h" role="columnheader">Orçado</span><span class="h" role="columnheader">Realizado</span><span class="h" role="columnheader">Projeção</span></div>'];
  const b0=n=>(+n).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});   // na tabela, sem centavos e sem quebra de linha
  P.meses.forEach(m=>{const ap=m.atual,prj=m.proj?b0(m.proj.rec):'–',re=m.real?b0(m.real.rec):'–',orc=m.orc.rec!==null?b0(m.orc.rec):'–';
    L.push(`<div class="r" role="row"><span class="m${ap?' atual':''}" role="rowheader">${m.nome}${ap?' · agora':''}</span><span role="cell">${orc}</span><span role="cell">${re}</span><span class="proj" role="cell">${m.fechado?'':prj}</span></div>`)});
  $('pl-lista').innerHTML=L.join('');
  planoGrafico(P);
}
// Gráfico do plano (21/11/2026): barras de receita (azul = recebido, cinza = projeção) e traço do orçado; texto alternativo resume o ano.
function planoGrafico(P){const el=$('pl-graf');if(!el)return;
  const v=P.meses.map(m=>m.real&&(m.fechado||m.atual)?m.real.rec:(m.proj?m.proj.rec:0)),o=P.meses.map(m=>m.orc.rec||0),max=Math.max(1,...v,...o)*1.12;
  if(!v.some(x=>x>0)){el.innerHTML='';return}
  const W=320,H=120,pad=6,bw=(W-pad*2)/12;let s=`<svg viewBox="0 0 ${W} ${H+18}" width="100%" role="img" aria-label="Receita mês a mês: ${P.meses.map((m,i)=>m.nome+' '+Math.round(v[i])).join(', ')} reais" style="max-width:520px">`;
  P.meses.forEach((m,i)=>{const x=pad+i*bw+2,real=m.real&&(m.fechado||m.atual),hh=Math.max(v[i]>0?2:0,v[i]/max*H),y=H-hh;
    s+=`<rect x="${x}" y="${y}" width="${bw-4}" height="${hh}" rx="2" fill="${real?'#1d6fd8':'#9aa7b8'}"${real?'':' opacity=".65"'}/>`;
    if(o[i]>0){const yo=H-o[i]/max*H;s+=`<line x1="${x-1}" x2="${x+bw-3}" y1="${yo}" y2="${yo}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2"/>`}
    s+=`<text x="${x+(bw-4)/2}" y="${H+14}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".8">${m.nome}</text>`});
  el.innerHTML=s+'</svg><div class="sub">Azul: recebido. Cinza: projeção. Traço: orçado.</div>'}
function telaPlano(){
  const ano=String(new Date().getFullYear()),o=orcLer(ano);
  const ae=document.activeElement;if(ae&&$('i-plano').contains(ae)&&ae.tagName==='INPUT'){planoResumo();return}   // não refaz os campos enquanto ela digita
  $('pl-pad-rec').value=fmtDin(String(o.pad.rec==null?'':o.pad.rec));$('pl-pad-desp').value=fmtDin(String(o.pad.desp==null?'':o.pad.desp));
  const A=['<span class="m">Mês</span><span class="h">Receita</span><span class="h">Despesas</span>'];
  for(let n=1;n<=12;n++)A.push(`<span class="m">${MES3[n-1]}</span><input data-c="rec" data-n="${n}" inputmode="decimal" aria-label="Receita orçada de ${MESN[n-1]}" value="${o.rec[n]??''}" placeholder="padrão"><input data-c="desp" data-n="${n}" inputmode="decimal" aria-label="Despesas orçadas de ${MESN[n-1]}" value="${o.desp[n]??''}" placeholder="padrão">`);
  $('pl-aj').innerHTML=A.join('');
  $('pl-aj').querySelectorAll('input').forEach(i=>i.onchange=()=>{const v=numOuVazio(i.value),a=orcLer(ano);a[i.dataset.c][i.dataset.n]=v;orcGrava(ano,a);planoResumo()});
  planoResumo();
}
$('pl-pad-rec').onchange=$('pl-pad-desp').onchange=()=>{const ano=String(new Date().getFullYear()),a=orcLer(ano);a.pad={rec:numOuVazio($('pl-pad-rec').value),desp:numOuVazio($('pl-pad-desp').value)};orcGrava(ano,a);planoResumo()};
$('pl-sug').onclick=()=>{const d=new Date(),ano=String(d.getFullYear()),P=planoAno(pagos(),D.despesas,ano,dISO(d),{rec:{},desp:{}});
  if(!P.suficiente){avisa('Preciso de 3 meses fechados com recebimentos para sugerir.',true);return}
  const a=orcLer(ano);a.pad={rec:Math.round(P.base.rec),desp:Math.round(P.base.desp)};orcGrava(ano,a);$('pl-pad-rec').value=fmtDin(String(a.pad.rec));$('pl-pad-desp').value=fmtDin(String(a.pad.desp));planoResumo()};
$('pl-limpa').onclick=()=>{const ano=String(new Date().getFullYear());orcGrava(ano,{pad:{rec:'',desp:''},rec:{},desp:{}});telaPlano()};

// ---------- Primeiros passos (20/11/2026, pedido do Demerval: "bem rápido, intuitivo, para a pessoa não cancelar em 7 dias") ----------
// Cada passo se marca SOZINHO com o que o app já sabe (atendimento lançado, procuração, recibo, orçado, plano); só o "mandar oi" é manual.
// Aparece no Início para conta nova (até 30 dias) e some quando tudo está feito ou quando ela esconde.
const tPrTrilha=()=>($('i-proc')&&$('i-proc').querySelector('h2')?$('i-proc').querySelector('h2').textContent:'Procuração');
function trilhaPassos(){
  const pg=pagos(),ano=String(new Date().getFullYear()),emite=true; // 29/11: em todos os planos nós emitimos
  const temRecibo=D.atendimentos.some(x=>x.emitido||x.em_pedido),   // 14/12 (auditor frio): recibo ja PEDIDO conta como passo feito (o cartao ja exclui em_pedido)
   procOk=!PROC_CORR&&EX&&(EX.procuracao==='enviada'||EX.procuracao==='conferida');   // 14/12/2026: correcao pedida ou procuracao vencida NAO conta como feita
  const teste=CONTA&&CONTA.situacao==='teste';
  const L=[
   {id:'lancar',t:'Lance o seu primeiro atendimento',d:'Paciente, valor e forma de pagamento. Leva 1 minuto e você já vê o seu mês.',ok:pg.length>0,rot:'Lançar agora',fn:()=>document.querySelector('nav button[data-t=t-lan]').click()},
   {id:'zap',t:'Salve o nosso número no WhatsApp',d:'Leva 10 segundos. É por ele que você lança, pede o recibo e recebe os avisos.',ok:guardaLocal.get('rs_trilha_zap')==='1',opc:true,rot:'Mandar oi',fn:()=>{guardaLocal.set('rs_trilha_zap','1');window.open('https://wa.me/5527995253255?text='+encodeURIComponent('Oi! Acabei de criar a minha conta.'),'_blank','noopener');setTimeout(()=>{trilhaTela();proximaAcao()},300)}}];
  if(emite&&EXST==="ok")L.push({id:'proc',t:PROC_CORR?tPrTrilha():'Dê a procuração para a gente emitir os seus recibos',d:PROC_CORR?($('proc-sit')?$('proc-sit').textContent:''):'Leva 5 minutos e você cancela quando quiser.',ok:!!procOk,rot:'Ver o passo a passo',fn:()=>{const e=$('i-proc');if(e){e.hidden=false;e.scrollIntoView({behavior:'smooth',block:'start'});const d=$('proc-passos');if(d)d.open=true}}});
  L.push({id:'recibo',t:emite?'Peça o seu primeiro recibo':'Veja o arquivo dos seus recibos para importar',d:emite?'Você recebe o recibo, ou o motivo de não termos conseguido, em até 1 dia útil.':'O seu plano inclui o arquivo pronto para importar no Receita Saúde.',ok:temRecibo,rot:emite?'Pedir o recibo':'Ver',fn:()=>{const e=$('i-pendcard');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}});
  L.push({id:'ano',t:'Defina o seu plano do ano',d:'Quanto você pretende receber por mês. Você acompanha o orçado e o realizado.',ok:orcTem(orcLer(ano)),rot:'Definir',fn:()=>{const e=$('i-plano');if(e){e.scrollIntoView({behavior:'smooth',block:'start'});const d=$('pl-ajuste');if(d)d.open=true}}});
  if(teste)L.push({id:'plano',t:'Escolha o seu plano',d:'A primeira cobrança só vence no fim do teste. Você pausa ou cancela quando quiser.',ok:!!(PL&&PL.plano&&PL.situacao!=='teste'),rot:'Escolher',fn:()=>{const b=document.querySelector('nav button[data-t=t-aj]');if(b)b.click();setTimeout(()=>{const e=$('aj-plano')||document.querySelector('[id*=plano-escolha]');if(e)e.scrollIntoView({behavior:'smooth'})},200)}});
  return L}
function trilhaTela(){
  const c=$('i-trilha');if(!c||!D||!CONTA)return;
  if(EXST===null)return;   // espera saber o estado da procuracao: evita a trilha aparecer e mudar
  const L=trilhaPassos(),feitos=L.filter(x=>x.ok).length,fim=guardaLocal.get('rs_trilha_fim')==='1';
  if(!guardaLocal.get('rs_trilha_ini'))guardaLocal.set('rs_trilha_ini',hojeISO());   // dia em que este aparelho viu a conta pela primeira vez (conta nova = até 30 dias)
  const criada=Math.floor((new Date(hojeISO())-new Date(guardaLocal.get('rs_trilha_ini')))/864e5);
  const mostra=!fim&&feitos<L.length&&['teste','ativa','ativo'].includes(CONTA.situacao||'teste')&&criada<=30;
  c.hidden=!mostra;if(!mostra)return;
  const teste=CONTA.situacao==='teste'&&CONTA.teste_ate,dias=teste?Math.max(0,Math.round((new Date(CONTA.teste_ate)-new Date(hojeISO()))/864e5)):null;
  $('tr-t').textContent=feitos===0?'Comece por aqui':feitos===L.length-1?'Falta só um passo':'Seus primeiros passos';
  $('tr-s').textContent=(teste?`Teste grátis: ${dias>1?`faltam ${dias} dias`:dias===1?'termina amanhã':'termina hoje'}. `:'')+`${feitos} de ${L.length} passos feitos. Em poucos minutos o app já trabalha para você.`;
  const m=$('tr-m');m.className='meter';m.firstElementChild.style.width=(feitos/L.length*100)+'%';
  let prox=L.findIndex(x=>!x.ok&&!x.opc);if(PROC_CORR){const ip=L.findIndex(x=>x.id==='proc');if(ip>=0)prox=ip}   // auditor frio 14/12 (item 4): correcao de procuracao pedida passa na frente tambem na trilha (conta com 0 atendimentos), igual ao cartao   // 14/12 (decisao do Hexa, delegada pelo Demerval): o passo do WhatsApp e opcional, fica na lista mas NAO trava o destaque nem o cartao (marca so neste aparelho)
  $('tr-l').innerHTML=L.map((x,i)=>x.ok?`<li class="feito"><span class="bola" aria-hidden="true">✓</span><div><b>${esc(x.t)}</b></div><span class="sub">Feito</span></li>`
    :i===prox?`<li class="agora"><span class="bola" aria-hidden="true">${i+1}</span><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div><button type="button" class="pri" data-tr="${x.id}">${esc(x.rot)}</button></li>`
    :`<li class="curta"><span class="bola" aria-hidden="true">${i+1}</span><button type="button" class="linha" data-tr="${x.id}">${esc(x.t)}</button></li>`).join('');
  $('tr-l').querySelectorAll('button[data-tr]').forEach(b=>b.onclick=()=>L.find(x=>x.id===b.dataset.tr).fn());
}
$('tr-fecha')&&($('tr-fecha').onclick=()=>{guardaLocal.set('rs_trilha_fim','1');$('i-trilha').hidden=true;proximaAcao()});   // 14/12/2026: o cartao 'proxima acao' deixa de seguir a trilha escondida
let ABA_ATUAL='t-ini';
addEventListener('popstate',e=>{mostra((e.state&&e.state.aba)||'t-ini',false)});
function mostra(t,hist){document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==t);
  if(hist!==false&&t!==ABA_ATUAL)history.pushState({aba:t},'');ABA_ATUAL=t;
  document.querySelectorAll('nav button').forEach(b=>b.dataset.t===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));scrollTo(0,0)}
$('nav').onclick=e=>{const t=e.target.dataset.t;if(t)mostra(t)};

// ---------- Início ----------
// DARF do mês passado (8f ressalva 2): vence no último dia útil deste mês; "Já paguei" grava o pago (relatório do IR e zap)
function telaDarf(){const h=new Date(),ant=new Date(h.getFullYear(),h.getMonth()-1,1),mes=mesDe(ant.getFullYear(),ant.getMonth()),el=$('i-darf');
  const dv=apura(pagos(),D.despesas,mes).darf,pg=(D.darfs||[]).find(x=>x.mes===mes),nome=NOMES_MES[ant.getMonth()];
  el.hidden=!(dv.pagar>0||pg);if(el.hidden)return;
  el.innerHTML=pg?`DARF de ${nome}: ${brl(+pg.valor)}, pago em ${dBR(pg.pago_em)} ✅ <button type="button" class="small" id="b-darf-x">Desfazer</button>`
    :`DARF de ${nome}: ${brl(dv.pagar)}, vence em ${ultimoDiaUtil(h.getFullYear(),h.getMonth()).toLocaleDateString('pt-BR')}. <button type="button" class="small" id="b-darf">Já paguei</button>`;
  const b=$('b-darf'),x=$('b-darf-x');
  if(b)b.onclick=async()=>{b.disabled=true;const r=await sb.rpc('link_darf_pago',{tok:TOK,p_mes:mes,p_valor:dv.pagar,p_pago_em:hojeISO()});
    if(r.error){b.disabled=false;avisa('Não consegui marcar. Tente de novo.',true);return}avisa('DARF marcado como pago. Guarde o comprovante do banco.');await carrega()};
  if(x)x.onclick=async()=>{x.disabled=true;const r=await sb.rpc('link_darf_desfazer',{tok:TOK,p_mes:mes});if(r.error){x.disabled=false;avisa('Não consegui desfazer.',true);return}await carrega()}}
function telaIni(){telaDarf();
  const m=$('i-mes').value, ap=apura(pagos(),D.despesas,m), tot=ap.rec, cl=ap.cl, desp=ap.usado+ap.inss;
  $('i-rec').textContent=brl(tot);$('i-desp').textContent=brl(desp);$('i-imp').textContent=brl(ap.darf.pagar);
  const me=$('i-meter');me.className='meter'+(tot>LIM2?' bad':tot>LIM*0.9?' warn':'');me.firstElementChild.style.width=Math.min(100,tot/LIM2*100)+'%';
  $('i-faixa').textContent=tot<=LIM?`Isenção de 2026: até ${brl(LIM)} no mês não paga Carnê-Leão. Faltam ${brl(LIM-tot)}.`
    :tot<=LIM2?`Passou de ${brl(LIM)}: o imposto tem desconto parcial em 2026.`:`Acima de ${brl(LIM2)}: imposto sem desconto.`;
  const [a,mm]=m.split('-').map(Number), venc=ultimoDiaUtil(a,mm);
  $('i-guardar').textContent=ap.darf.pagar>0?`Guarde ${brl(ap.darf.pagar)} para o Carnê-Leão deste mês. Vence em ${venc.toLocaleDateString('pt-BR')}; a Lado a Lado Saúde manda o DARF.`
    :ap.darf.adia?`Carnê-Leão de ${brl(ap.darf.total)}: abaixo de R$ 10 não tem DARF; o valor soma ao do mês seguinte.`
    :desp<SIMPL&&tot>LIM?`Suas despesas (${brl(desp)}) são menores que o desconto padrão de ${brl(SIMPL)}; o cálculo usa o desconto padrão.`
    :'Nada a guardar de imposto neste mês.';
  $('i-sobra').hidden=!(ap.sobra>0||ap.anterior>0);
  $('i-sobra').textContent=ap.sobra>0?`Suas despesas passaram do que entrou no mês: ${brl(ap.sobra)} ficam para abater nos próximos meses (até dezembro).`
    :`Este mês usou ${brl(Math.min(ap.anterior,ap.usado))} de despesas que sobraram de meses anteriores.`;
  const ano=m.slice(0,4), rf=reforma(pagos().filter(x=>x.data.startsWith(ano)).reduce((s,x)=>s+ +x.valor,0),ano);
  const mr=$('i-rmeter');mr.className='meter'+(rf.p>=1?' bad':rf.p>=0.8?' warn':'');mr.firstElementChild.style.width=Math.min(100,rf.p*100)+'%';const rr=reformaRitmo(pagos(),ano,+m.slice(5,7)-1);$('i-reforma').textContent=rf.txt+(rr&&rf.p<1?' '+rr.txt.replace(/ Mande \*reforma\*.*$/,''):'');
  cnpjTela(m);telaPlano();try{trilhaTela()}catch(e){console.warn('[rs] lancar.js:486',e)}
  const porLocal={};pagos().filter(x=>x.data.startsWith(m)).forEach(x=>{const k=x.local_id||'';porLocal[k]=(porLocal[k]||0)+ +x.valor});
  const ks=Object.keys(porLocal);
  $('i-locais').innerHTML=ks.length>1||(ks.length===1&&ks[0])?ks.map(k=>`<div class="item"><span>${k?esc(localDe(k)?.nome||'Local'):'Sem local'}</span><span class="num">${brl(porLocal[k])}</span></div>`).join(''):'';
  $('i-agenda').innerHTML=agenda().slice(0,3).map(itemAg).join('')||'<div class="sub">Nada nos próximos dias.</div>';
  const rec=D.atendimentos.filter(x=>x.pago===false);$('i-recebercard').hidden=!rec.length;
  $('receber').innerHTML=rec.map(x=>`<div class="item"><div><b>${esc(x.paciente)}</b><div class="meta">atendido em ${dBR(x.data)} · ${esc(x.forma)}</div></div>
    <div style="text-align:right"><div class="num">${brl(x.valor)}</div><button class="small" data-rec="${x.id}" type="button">Recebi</button> <button class="small" data-cor="${x.id}" type="button">Corrigir</button> <button class="small" data-del="${x.id}" type="button">Apagar</button></div></div>`).join('')
    +(rec.length?`<div class="item"><b>Total a receber</b><b class="num">${brl(rec.reduce((s,x)=>s+ +x.valor,0))}</b></div>`:'');
  const pend=pagos().filter(x=>!x.emitido&&!x.em_pedido);
  for(const id of [...SEL_PED])if(!pend.some(x=>x.id===id))SEL_PED.delete(id);   // 17/12: o que deixou de estar "para pedir" sai da marcação
  const todos=pend.length>0&&pend.every(x=>SEL_PED.has(x.id));
  $('pend').innerHTML=pend.length?`<label class="item" style="cursor:pointer"><span><input type="checkbox" id="ped-todos" ${todos?'checked':''} style="width:22px;height:22px;vertical-align:middle;margin-right:10px"> <b>Marcar todos</b></span><span class="meta">${pend.length} pagamento${pend.length>1?'s':''}</span></label>`
    +pend.map(x=>`<div class="item"><label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;flex:1"><input type="checkbox" data-sel="${x.id}" ${SEL_PED.has(x.id)?'checked':''} style="width:22px;height:22px;margin-top:2px" aria-label="Pedir recibo de ${esc(x.paciente)}"><span><b>${esc(x.paciente)}</b><div class="meta">pago em ${dBR(x.data)} · ${esc(x.forma)}</div></span></label>
    <div style="text-align:right"><div class="num">${brl(x.valor)}</div><button class="small" data-cor="${x.id}" type="button">Corrigir</button> <button class="small" data-del="${x.id}" type="button">Apagar</button></div></div>`).join('')
    +`<div class="item"><b>Total marcado</b><b class="num">${brl(pend.filter(x=>SEL_PED.has(x.id)).reduce((s,x)=>s+ +x.valor,0))}</b></div>`
    :'<div class="sub">Nenhum pagamento para pedir recibo agora. Lance os atendimentos na aba Lançar.</div>';
  {const n=pend.filter(x=>SEL_PED.has(x.id)).length,b=$('b-zap'),sem=EXST==='ok'&&PROC_ST!==null&&PROC_ST!=='aprovada',av=$('ped-aviso-proc');
   // 17/12 (Fernanda tocou várias vezes e nada foi pedido): o banco só aceita pedido de recibo com a procuração confirmada; o app avisa ANTES, na tela, em vez de deixar tocar e falhar
   av.hidden=!sem||!pend.length;av.textContent=PROC_ST==='vencida'?'Você já pode lançar os atendimentos, mas ainda não conseguimos receber o pedido de recibo: a sua procuração venceu. Faça uma nova (veja o cartão da procuração acima) e a gente libera.':'Você já pode lançar os atendimentos e marcá-los. O pedido de recibo só é liberado depois que a Lado a Lado Saúde confirmar a sua procuração (veja o cartão da procuração acima). Assim que confirmarmos, o botão libera.';
   b.disabled=!n||sem;b.textContent=sem?'Pedido libera quando a procuração for confirmada':n?`Pedir recibo de ${n} pagamento${n>1?'s':''}`:'Marque os recibos que quer pedir'}
  {const pg=pagos(),np=pg.filter(x=>!x.emitido&&!x.em_pedido).length,nq=pg.filter(x=>!x.emitido&&x.em_pedido).length,ne=pg.filter(x=>x.emitido).length;
   $('faixa3').innerHTML=`<span>① Lançado e ainda não pedido: ${np}</span> <span aria-hidden="true">→</span> <span>② Pedido enviado: ${nq}</span> <span aria-hidden="true">→</span> <span>③ Recibo emitido: ${ne}</span>`;
   const lp=$('l-primeira');if(lp)lp.hidden=!!guardaLocal.get('rs_primeira_ok')||D.atendimentos.some(x=>x.em_pedido||x.emitido)}   // 17/12: aviso da 1ª vez; some depois do 1º pedido ou do "Entendi"
  {const jp=pagos().filter(x=>!x.emitido&&x.em_pedido);$('ja-ped-t').hidden=$('ja-ped').hidden=!jp.length;
   $('ja-ped').innerHTML=jp.map(x=>`<div class="item"><div><b>${esc(x.paciente)}</b><div class="meta">pago em ${dBR(x.data)} · ${esc(x.forma)}</div></div><div style="text-align:right"><div class="num">${brl(x.valor)}</div><span class="pill">pedido enviado · você não precisa fazer nada</span></div></div>`).join('')}
  try{proximaAcao()}catch(e){console.warn('[rs] lancar.js:500',e)}
  $('b-zap').hidden=!pend.length;
  telaConc();
}
// Conciliação (reunião o contador consultor 31/10, itens 23-25, supabase/029): recebido sem comprovação = "pendente de recebimento".
// Só sinaliza (não bloqueia): mostra quantos, quanto, por local, e se está aumentando; ela marca como recebeu.
const CONC_FORMAS=[['pix','Pix'],['cartao','Cartão'],['dinheiro','Dinheiro'],['outro','Outra conta']];
function telaConc(){const h=hojeISO(),ini=new Date(h+'T12:00');ini.setDate(ini.getDate()-120);const de=dISO(ini),mes=h.slice(0,7),ant=dISO(new Date(+h.slice(0,4),+h.slice(5,7)-2,15)).slice(0,7);
  const l=pagos().filter(x=>!x.conferido&&!x.fila&&x.data>=de).sort((a,b)=>a.data<b.data?-1:1),ext=D.extrato_em,dias=ext?Math.round((new Date(h)-new Date(ext))/864e5):null;
  $('i-conccard').hidden=!l.length&&dias!==null&&dias<=35;if($('i-conccard').hidden)return;
  const nM=l.filter(x=>x.data.startsWith(mes)).length,nA=l.filter(x=>x.data.startsWith(ant)).length,porL={};l.forEach(x=>{const k=x.local_id||'';porL[k]=(porL[k]||0)+ +x.valor});
  const ks=Object.keys(porL);
  $('conc-res').innerHTML=(l.length?`<b>${l.length}</b> recebimento${l.length===1?'':'s'} pendente${l.length===1?'':'s'} de conferência: <b>${brl(l.reduce((s,x)=>s+ +x.valor,0))}</b>.`
      +(nM>nA&&nA?` ⚠️ A conciliação não está batendo e está aumentando (${nA} no mês passado, ${nM} neste).`:'')
      +(ks.length>1||ks[0]?' Por local: '+ks.map(k=>`${k?esc((localDe(k)||{}).nome||'Local'):'sem local'} ${brl(porL[k])}`).join(' · ')+'.':''):'Tudo conferido.')
    +(dias===null?' Você ainda não mandou nenhum extrato: comece pelo do mês passado.':dias>35?` Último extrato conferido há ${dias} dias: mande o do mês.`:'');
  $('conc-lista').innerHTML=l.slice(0,12).map(x=>`<div class="item" style="flex-wrap:wrap"><div><b>${esc(x.paciente)}</b><div class="meta">${dBR(x.data)} · ${brl(x.valor)} · lançado como ${esc(x.forma)}</div></div>
    <div class="row" style="gap:6px;align-items:center"><select data-concf="${x.id}" style="width:auto;padding:6px 8px" aria-label="Como recebeu">${CONC_FORMAS.map(([k,n])=>`<option value="${k}"${zN(x.forma).startsWith(k.slice(0,4))?' selected':''}>${n}</option>`).join('')}</select>
    <input aria-label="De quem veio o dinheiro ou observação" data-conco="${x.id}" placeholder="de quem / obs." style="width:9em;padding:6px 8px"><button class="small" type="button" data-conc="${x.id}">Conferi</button></div></div>`).join('')
    +(l.length>12?`<div class="sub">E mais ${l.length-12}. O extrato em OFX confere todos de uma vez.</div>`:'')}
const zN=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// Corrigir antes de emitir (item 22): data, valor e forma, só enquanto não virou recibo
function corEditor(id){const a=D.atendimentos.find(x=>x.id===id),it=document.querySelector(`[data-cor="${id}"]`).closest('.item');if(it.nextElementSibling&&it.nextElementSibling.dataset.cored)return;
  it.insertAdjacentHTML('afterend',`<div class="item" data-cored="${id}" style="flex-wrap:wrap;gap:6px"><input type="date" data-cord="${id}" value="${a.data}" style="width:auto"><input inputmode="decimal" data-corv="${id}" value="${String(a.valor).replace('.',',')}" style="width:7em">
    <select data-corf="${id}" style="width:auto">${['Pix','Dinheiro','Cartão','Transferência'].map(f=>`<option${f===a.forma?' selected':''}>${f}</option>`).join('')}</select><button class="small pri" type="button" data-corsalva="${id}">Salvar</button></div>`)}
function recEditor(id){const a=D.atendimentos.find(x=>x.id===id),it=document.querySelector(`[data-rec="${id}"]`).closest('.item');if(it.nextElementSibling&&it.nextElementSibling.dataset.reced)return;
  it.insertAdjacentHTML('afterend',`<div class="item" data-reced="${id}" style="flex-wrap:wrap;gap:6px;align-items:center"><span class="sub">Quanto ${esc(a.paciente)} pagou (total ${brl(a.valor)})?</span><input inputmode="decimal" data-recv="${id}" value="${String(a.valor).replace('.',',')}" style="width:7em" aria-label="Valor recebido"><input type="date" data-recd="${id}" value="${hojeISO()}" min="${a.data}" max="${hojeISO()}" style="width:auto" aria-label="Data do recebimento"><button class="small pri" type="button" data-recsalva="${id}">Registrar</button><button class="small" type="button" data-reccancela="${id}">Cancelar</button></div>`)}
$('i-mes').onchange=telaIni;

// ---------- Lançar ----------
function telaLan(){
  const sel=$('pac').value;
  $('pac').innerHTML='<option value="">Escolha o paciente</option>'+D.pacientes.map(p=>`<option value="${p.id}">${esc(p.nome)}${p.cpf?' · CPF ***.'+p.cpf.slice(3,6)+'.'+p.cpf.slice(6,9)+'-**':''}</option>`).join('')+'<option value="novo">+ Paciente novo</option>';
  if(sel&&[...$('pac').options].some(o=>o.value===sel))$('pac').value=sel;
  contatoTela();
  const lsel=$('a-local').value;$('a-local').innerHTML=opLocais(false,D.locais.length?'':'Cadastre seus locais na aba Despesas');
  if(lsel)$('a-local').value=lsel;$('l-local').hidden=!D.locais.length;
  $('feitos').innerHTML=D.atendimentos.slice(0,30).map(x=>`<div class="item"><div><b>${esc(x.paciente)}</b><div class="meta">${dBR(x.data)} · ${brl(x.valor)}${x.local_id&&localDe(x.local_id)?' · '+esc(localDe(x.local_id).nome):''}</div></div>
    <div style="text-align:right"><span class="pill ${x.emitido||x.em_pedido?'':'pend'}">${x.fila?'⏳ aguardando internet':x.emitido?'recibo emitido':x.em_pedido?'pedido enviado: aguarde o retorno':x.pago===false?'a receber':'ainda não pedido'}</span>${x.emitido||x.fila?'':`<div style="margin-top:6px"><button class="small" data-del="${x.id}" type="button">Apagar</button></div>`}</div></div>`).join('')||'<div class="sub">Nenhum atendimento ainda.</div>';
}
// WhatsApp e e-mail do paciente, para a Lado a Lado Saúde mandar o recibo (ponto 3 do contador consultor)
function contatoTela(){const v=$('pac').value,p=D.pacientes.find(x=>x.id===v);
  $('novo').hidden=v!=='novo';$('contato').hidden=!v;
  $('n-tel').value=p&&p.telefone?fmtTel(p.telefone):'';$('n-tel2').value=p&&p.telefone2?fmtTel(p.telefone2):'';$('n-email').value=p&&p.email||'';}
$('pac').onchange=contatoTela;
// Travas ao digitar: CPF com máscara e conferência na hora (borda vermelha se os 11 números não fecham), telefone com máscara
const mCpf=v=>{v=so(v).slice(0,11);return v.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2')};
const mTel=v=>{v=so(v);if(v.length>11&&v.startsWith('55'))v=v.slice(2);if(v.length>10&&v[0]==='0')v=v.slice(1);v=v.slice(0,11);return v.length>6?v.replace(/^(\d{2})(\d{4,5})(\d{4})$/,'($1) $2-$3').replace(/^(\d{2})(\d+)$/,'($1) $2'):v.replace(/^(\d{2})(\d+)$/,'($1) $2')};
['n-cpf','n-pag'].forEach(id=>{const e=$(id);if(!e)return;e.addEventListener('input',()=>{e.value=mCpf(e.value);const n=so(e.value).length;e.classList.toggle('bad',n===11&&!cpfOk(e.value)||n>0&&n<11&&document.activeElement!==e)});e.addEventListener('blur',()=>{const n=so(e.value).length;e.classList.toggle('bad',n>0&&!cpfOk(e.value))})});
['n-tel','n-tel2'].forEach(id=>{const e=$(id);if(!e)return;e.addEventListener('input',()=>{e.value=mTel(e.value)})});

// 14/11: "Dias das sessões" (pedido da Fernanda). Só o dia (3, 10, 17) vale para o mês do pagamento; dia maior que o do pagamento vira mês anterior; dd/mm também vale.
const MESES_L=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function diasSessoes(txt,pagISO){
  const t=(txt||'').trim();if(!t||!pagISO)return {ok:true,lista:[]};
  const [py,pm,pd]=pagISO.split('-').map(Number),out=[];
  for(const p of t.split(/[,;e\s]+/).filter(Boolean)){
    const m=p.match(/^(\d{1,2})(?:\/(\d{1,2}))?$/);if(!m)return {ok:false,msg:`Não entendi "${p}". Escreva os dias separados por vírgula, ex.: 3, 10, 17 e 24.`};
    let d=+m[1],mm=m[2]?+m[2]:pm,y=py;if(!m[2]&&d>pd){mm--;if(mm<1){mm=12;y--}}if(m[2]&&mm>pm&&!(y<py))y--;
    const dt=new Date(y,mm-1,d);if(dt.getDate()!==d||dt.getMonth()!==mm-1)return {ok:false,msg:`O dia ${p} não existe.`};
    const iso=`${y}-${String(mm).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(iso>pagISO)return {ok:false,msg:`O dia ${p} é depois do pagamento.`};
    if(!out.includes(iso))out.push(iso)}
  return {ok:true,lista:out.sort()}}
function textoDias(lista,base){
  const e=l=>l.length>1?l.slice(0,-1).join(', ')+' e '+l.at(-1):l[0],g=[];
  lista.forEach(d=>{const k=d.slice(0,7),u=g.at(-1);u&&u.k===k?u.dias.push(d.slice(8)):g.push({k,dias:[d.slice(8)]})});
  const partes=g.map((x,i)=>{const [a,m]=x.k.split('-'),nm=MESES_L[+m-1];return `${e(x.dias)} de ${nm[0].toUpperCase()+nm.slice(1)}${i===g.length-1||g[i+1].k.slice(0,4)!==a?` de ${a}`:''}`});
  return `${base||'Atendimento'} ${lista.length>1?'nos dias':'no dia'} ${e(partes)}.`}
// 28/11: o campo de dia(s) já vem com o dia e o mês do pagamento (dia/mês; o app sempre usou a data do pagamento quando o campo ficava vazio). Se ela não mexeu, acompanha a data; se escreveu outros dias, não sobrescreve.
let diasAuto='';
function diasAutoValor(){const d=$('data').value,novo=d?`${+d.slice(8,10)}/${+d.slice(5,7)}`:'',at=$('dias-s').value.trim();if(!at||at===diasAuto){$('dias-s').value=novo;diasAuto=novo}}
function diasAutoTela(){diasAutoValor();if($('data').value&&!$('dia-add').value)$('dia-add').value=$('data').value;diasPrevTela()}
function diasPrevTela(){diasChips();const r=diasSessoes($('dias-s').value,$('data').value),b=$('dias-prev');
  if(!$('data').value){b.hidden=true;return}b.hidden=false;
  if(!r.ok){b.innerHTML='<b>Confira os dias:</b> '+esc(r.msg);return}
  const pn=+so($('pac-n').value),v=num($('valor').value),base=(D.prof&&D.prof.descricao)||'';
  let t=textoDias(r.lista.length?r.lista:[$('data').value],base);if(pn>=2&&v>0)t+=` Pacote de ${pn} sessoes, ${brl(v/pn).replace(/\u00a0/g,' ')} cada.`;
  const dp=$('data').value,hoje=dp===hojeISO(),antes=r.lista.length&&r.lista.some(x=>x<dp.slice(0,7)+'-01');
  b.innerHTML='<b>Assim vai sair no recibo. Confira antes de salvar:</b><div style="margin-top:6px">'+esc(t)+'</div><div style="margin-top:8px"><b>Data do pagamento: '+dBR(dp)+'</b>'+(hoje?' (hoje)':'')+'</div>'+(hoje&&antes?'<div style="margin-top:6px;color:#b3261e"><b>Atenção:</b> as sessões foram em mês anterior e a data do pagamento está como hoje. Se o paciente pagou antes, troque a data acima para o dia do pagamento.</div>':'')}
// 14/11 (Fernanda não achou como pedir o recibo nem como apagar): depois de salvar, aparece o que fazer a seguir
const LANCADOS=[];   // 17/12: o que a pessoa salvou nesta visita; fica na confirmação para ela ter certeza do que foi gravado
function posSalvo(nome,valor,data,extra){const p=$('pos');if(!p)return;
  if(nome!==undefined){LANCADOS.push({nome,valor,data,extra})}
  else if(!LANCADOS.length)return;   // chamada sem dados (2ª, depois do pacote): só atualiza a tela
  $('pos-lista').innerHTML=LANCADOS.map(x=>`<li>✓ <b>${esc(x.nome)}</b> · ${brl(x.valor)} · ${dBR(x.data)}${x.extra?' · '+esc(x.extra):''}</li>`).join('');
  $('pos-n').textContent=`${LANCADOS.length} atendimento${LANCADOS.length>1?'s':''} salvo${LANCADOS.length>1?'s':''} agora, ${brl(LANCADOS.reduce((s,x)=>s+ +x.valor,0))}.`;
  {const sem=EXST==='ok'&&PROC_ST!==null&&PROC_ST!=='aprovada';   // 17/12: sem procuração confirmada o recibo NÃO pode ser pedido; a confirmação não pode convidar a pedir
   $('pos-txt').innerHTML=sem?'<b>O atendimento está guardado.</b> O <b>pedido do recibo ainda não está liberado</b>: depende da confirmação da sua procuração pela Lado a Lado Saúde (veja o cartão da procuração no Início). Continue lançando; quando a procuração for confirmada, você pede todos de uma vez.':'Já está em <b>"Recibos para pedir"</b> (aba Início). <b>Você escolhe quando pedir</b>: pode continuar lançando outros atendimentos agora e pedir todos os recibos de uma vez depois. Nada é enviado até você tocar em Pedir.';
   $('pos-pedir').textContent=sem?'Ver a procuração':'Ir pedir os recibos'}
  p.hidden=false;p.scrollIntoView({behavior:'smooth',block:'center'})}
function pagoTela(){const p=$('pago').checked;$('l-data').textContent=p?'Data do pagamento':'Data do atendimento';$('pago-dica').hidden=p}
$('pago').onchange=pagoTela;
$('f-at').onsubmit=async e=>{e.preventDefault();
  const v=num($('valor').value);
  if(!(v>0)){avisa('Valor inválido. Use, por exemplo, 150,00.',true);return}
  let pac=$('pac').value;
  if(!pac){avisa('Escolha o paciente.',true);return}
  const nomeSalvo=pac==='novo'?$('n-nome').value.trim():(($('pac').selectedOptions[0]||{}).text||'').trim();   // 17/12: para a confirmação fixa
  if(pac==='novo'){
    const nome=$('n-nome').value.trim(), cpf=so($('n-cpf').value), pag=so($('n-pag').value);
    if(!/^\S{2,}(\s+\S+)+$/.test(nome)||nome.length<5){avisa('Escreva o nome completo do paciente (nome e sobrenome).',true);return}   // 17/12: mesma regra do servidor (236)
    if(!cpfOk(cpf)){avisa('CPF do paciente inválido. Confira os números.',true);return}
    if(pag&&!cpfOk(pag)){avisa('CPF de quem paga inválido.',true);return}
    if(pag&&pag!==cpf&&$('n-pag-nome').value.trim().length<3){avisa('Informe o nome de quem paga (primeiro o pagador, depois o paciente).',true);return}
  }
  const tel=$('n-tel').value.trim(),em=$('n-email').value.trim();
  if(tel&&!telOk(tel)){avisa('WhatsApp do paciente inválido. Use o DDD e o número, ex.: 27 99999-9999.',true);return}
  const tel2=$('n-tel2').value.trim();
  if(tel2&&!telOk(tel2)){avisa('2º WhatsApp inválido. Use o DDD e o número, ex.: 27 99999-9999.',true);return}
  if(em&&!mailOk(em)){avisa('E-mail do paciente inválido.',true);return}
  if(pac==='novo'){
    const r=await sb.rpc('link_paciente',{tok:TOK,p_nome:$('n-nome').value.trim(),p_cpf:so($('n-cpf').value),p_cpf_pagador:so($('n-pag').value),p_telefone:tel?telLimpo(tel):'',p_email:em});
    if(r.error){avisa(semRede(r.error)?'Paciente nova precisa de internet para o cadastro. Sem internet, lance os pacientes que já estão na lista.':'Não consegui salvar o paciente. Tente de novo.',true);return}
    const ja=D.pacientes.find(x=>x.id===r.data);  // ensaio 29/10, obs. 5: o banco devolve quem já tem esse CPF
    if(ja&&!confirm(`Esse CPF já é de ${ja.nome}: não vou cadastrar de novo. Lançar o atendimento para ${ja.nome}?`))return;
    pac=r.data;
    {const pn=$('n-pag-nome').value.trim();if(pn&&!ja)await sb.rpc('link_paciente_pagador',{tok:TOK,p_paciente:pac,p_nome_pagador:pn,p_valor_contratado:null})}
    if(tel2&&!ja){const r2=await sb.rpc('link_paciente_contato',{tok:TOK,p_paciente:pac,p_telefone:tel?telLimpo(tel):'',p_email:em,p_telefone2:telLimpo(tel2)});if(r2.error){avisa('Paciente salvo, mas não consegui guardar o 2º WhatsApp. Edite o paciente e tente de novo.',true)}}
    $('n-nome').value='';$('n-cpf').value='';$('n-pag').value='';$('n-pag-nome').value='';$('n-tel2').value='';
  }else{const p=D.pacientes.find(x=>x.id===pac);
    const t2=tel2?telLimpo(tel2):'';
    if(p&&((p.telefone||'')!==(tel?telLimpo(tel):'')||(p.email||'')!==em||(p.telefone2||'')!==t2)){
      if(D.cache){avisa('Sem internet não dá para mudar o contato do paciente (a cópia do celular não guarda telefone nem e-mail). Lance o atendimento sem mexer no contato, ou espere a internet voltar.',true);return} // 08/12: evita gravar vazio por cima do contato real
      const r=await sb.rpc('link_paciente_contato',(p.telefone2||t2)?{tok:TOK,p_paciente:pac,p_telefone:tel?telLimpo(tel):'',p_email:em,p_telefone2:t2}:{tok:TOK,p_paciente:pac,p_telefone:tel?telLimpo(tel):'',p_email:em});
      if(r.error){avisa('Não consegui salvar o contato do paciente. Tente de novo.',true);return}}
  }
  const pn=+so($('pac-n').value);
  // Travas do ensaio 29/10 (obs. 3 e 6): lançamento em dobro e valor fora do padrão, as mesmas do zap
  {const nomeP=(D.pacientes.find(x=>x.id===pac)||{}).nome||$('n-nome').value.trim(),dt=$('data').value,
     mesmo=D.atendimentos.filter(a=>a.paciente===nomeP&&a.data===dt),f=foraAt(D.atendimentos,nomeP,v);
   if(mesmo.some(a=>Math.abs(a.valor-v)<0.01)){if(!confirm(`Já está lançado: ${nomeP} · ${brl(v)} em ${dBR(dt)}.\nSó lance de novo se foram duas sessões no mesmo dia. Lançar mesmo assim?`))return}
   else if(mesmo.length&&!confirm(`${nomeP} já tem ${mesmo.length===1?'um atendimento':mesmo.length+' atendimentos'} em ${dBR(dt)} (${mesmo.map(a=>brl(a.valor)).join(', ')}). É mais um?`))return;
   if(f&&!confirm(`${brl(v)} ${f.media?`está bem ${f.acima?'acima':'abaixo'} do que você costuma lançar (${brl(f.media)})`:'é um valor alto para um atendimento'}. Está certo?`))return}
  {const dsx=diasSessoes($('dias-s').value,$('data').value);
   if(dsx.ok&&dsx.lista.length&&$('data').value===hojeISO()&&dsx.lista.some(x=>x<$('data').value.slice(0,7)+'-01')&&!confirm(`A data do pagamento está como HOJE (${dBR($('data').value)}), mas as sessões foram em mês anterior.\nO paciente pagou mesmo hoje? Se foi antes, cancele e troque a data pelo dia do pagamento (o recibo e o imposto seguem essa data).`))return}
  if(pn&&(pn<2||pn>60)){avisa('O pacote vai de 2 a 60 sessões.',true);return}
  if(pn&&!$('pago').checked){avisa('Pacote se lança quando é pago. Marque "Já recebi o pagamento".',true);return}
  const dt0=$('data').value;
  const ds=diasSessoes($('dias-s').value,dt0);
  if(ds.ok&&ds.lista.length===1&&ds.lista[0]===dt0)ds.lista=[]; // só o dia do pagamento (já vem preenchido): grava como sempre, sem p_dias
  if(!ds.ok){avisa(ds.msg,true);return}
  const r=pn?await sb.rpc('link_pacote',{tok:TOK,p_paciente:pac,p_data:$('data').value,p_valor:v,p_forma:$('forma').value,p_sessoes:pn})
    :await grava(ds.lista.length?'link_atendimento_dias':'link_atendimento',{tok:TOK,p_paciente:pac,p_data:$('data').value,p_valor:v,p_forma:$('forma').value,p_local:$('a-local').value||null,p_pago:$('pago').checked,...(ds.lista.length?{p_dias:ds.lista}:{})},{nome:(D.pacientes.find(x=>x.id===pac)||{}).nome});
  if(pn&&!r.error&&ds.lista.length&&r.data&&r.data.atendimento){const q=await sb.rpc('link_dias_atendimento',{tok:TOK,p_atendimento:r.data.atendimento,p_dias:ds.lista});if(q.error)avisa('Pacote salvo, mas não consegui gravar os dias. Avise a Lado a Lado Saúde.',true)}
  if(r.error){avisa(pn&&semRede(r.error)?'Pacote precisa de internet. Sem internet, lance a sessão como atendimento comum.':/Sem espaço no aparelho/.test(r.error.message||'')?r.error.message:'Não consegui salvar. Confira a data e tente de novo.',true);return}
  if(r.fila){$('valor').value='';$('dias-s').value='';diasAuto='';diasAutoTela();$('pago').checked=true;pagoTela();await carrega();$('pac').value=pac;contatoTela();avisa('Sem internet: guardado no celular. Vai sozinho quando a internet voltar.');return}
  if(pn){posSalvo(nomeSalvo,v,dt0,`pacote de ${pn} sessões`);$('pac-n').value='';$('valor').value='';await carrega();posSalvo();avisa(`Pacote de ${pn} sessões salvo. Um recibo só, na data do pagamento.`);return}
  posSalvo(nomeSalvo,v,dt0);const pg=$('pago').checked;$('dias-s').value='';diasAuto='';diasAutoTela();$('valor').value='';$('pago').checked=true;pagoTela();await carrega();$('pac').value=pac;contatoTela();const cv=pg&&carneVencido(dt0);avisa(pg?(cv?`Atendimento salvo. Atenção: o Carnê-Leão deste mês venceu em ${cv.toLocaleDateString('pt-BR')}; se houver imposto, vai com multa e juros. Veja com o contador.`:'Atendimento salvo.'):'Salvo em "A receber". Marque quando o paciente pagar.');
};

// ---------- Despesas ----------
function telaDesp(){
  $('d-local').innerHTML=opLocais(true,'Não é conta de imóvel (anuidade, ISS, material...)');
  $('x-local').innerHTML=opLocais(true,'Não é conta de imóvel');
  prevDesp();
  const m=$('d-mes').value, ds=despMes(m);
  $('l-desp').innerHTML=ds.length?ds.map(d=>{const l=d.local_id&&localDe(d.local_id), parcial=d.valor_pago&&+d.valor_pago!==+d.valor;
    return `<div class="item"><div><b>${esc(nomeCod(d.codigo))}</b><div class="meta">${dBR(d.data)}${d.competencia?' · competência '+d.competencia:''}${l?' · '+esc(l.nome):''}${d.obs?' · '+esc(d.obs):''}${parcial?` · conta de ${brl(d.valor_pago)}`:''}</div></div>
    <div style="text-align:right"><div class="num">${brl(d.valor)}</div>${d.importada?'<span class="pill">importada</span>':`<button class="small" data-ddesp="${d.id}" type="button">Excluir</button>`}</div></div>`}).join('')
    +`<div class="item"><b>Total lançado que abate</b><b class="num">${brl(ds.reduce((s,d)=>s+ +d.valor,0))}</b></div>`
    :'<div class="sub">Nenhuma despesa neste mês.</div>';
  const mesAtual=hojeISO().slice(0,7);
  $('l-fixas').innerHTML=D.fixas.length?D.fixas.map(f=>{const l=f.local_id&&localDe(f.local_id), feita=D.despesas.some(d=>d.fixa_id===f.id&&d.data.startsWith(mesAtual));
    return `<div class="item"><div><b>${esc(nomeCod(f.codigo))}</b><div class="meta">dia ${f.dia} · ${brl(f.valor)}${l?' · '+esc(l.nome):''}</div></div>
    <div style="text-align:right">${feita?'<span class="pill">lançada este mês</span>':`<button class="small" data-lfixa="${f.id}" type="button">Lançar</button>`} <button class="small" data-dfixa="${f.id}" type="button" aria-label="Remover conta fixa">×</button></div></div>`}).join('')
    :'<div class="sub">Nenhuma conta fixa ainda. Ex.: aluguel, energia, internet, anuidade.</div>';
  $('l-locais').innerHTML=D.locais.length?D.locais.map(l=>`<div class="item"><div><b>${esc(l.nome)}</b><div class="meta">${TIPOS[l.tipo][2]}</div></div><span class="pill">${TIPOS[l.tipo][0]}</span></div>`).join('')
    :'<div class="sub">Cadastre onde você atende. Cada tipo de local tem uma regra diferente para abater as contas.</div>';
}
function prevDesp(){const ins=$('d-cod').value===INSS;$('l-dlocal').hidden=ins;$('l-dcomp').hidden=!ins;
  const v=num($('d-valor').value), l=!ins&&localDe($('d-local').value), f=l?TIPOS[l.tipo][1]:1;
  $('d-prev').textContent=!(v>0)?'':f<1?`Abate ${brl(Dinheiro.mult2(v,f))} (20% da conta, porque é a sua casa).`:`Abate ${brl(v)} no Carnê-Leão.`}
['d-valor','d-local','d-cod'].forEach(i=>$(i).oninput=$(i).onchange=prevDesp);
$('d-mes').onchange=telaDesp;
$('o-tipo').onchange=()=>$('o-regra').textContent=TIPOS[$('o-tipo').value][2];
let fixaAtual=null;
$('f-desp').onsubmit=async e=>{e.preventDefault();
  const v=num($('d-valor').value), cod=$('d-cod').value, loc=cod===INSS?null:$('d-local').value||null, comp=$('d-comp').value;
  if(!(v>0)){avisa('Valor inválido. Use, por exemplo, 312,40.',true);return}
  if(IMOVEL.includes(cod)&&!loc){avisa('Escolha de qual local é essa conta: a regra muda se for a sua casa.',true);return}
  {const f=foraDesp(D.despesas,D.fixas,cod,v);  // ensaio 29/10, obs. 3
   if(f&&!confirm(`${nomeCod(cod)} de ${brl(v)} ${f.media?`está bem ${f.acima?'acima':'abaixo'} do que você costuma lançar (${brl(f.media)})`:f.baixo?'parece baixo para essa conta':'é um valor alto para essa conta'}. Está certo?`))return}
  const r=await grava('link_despesa',{tok:TOK,p_codigo:cod,p_data:$('d-data').value,p_valor:v,p_local:loc,p_obs:$('d-obs').value.trim(),p_fixa:fixaAtual,p_competencia:cod===INSS&&comp?comp.split('-').reverse().join('/'):null},{});
  if(r.error){avisa(/Sem espaço no aparelho/.test(r.error.message||'')?r.error.message:'Não consegui salvar a despesa. Confira a data e tente de novo.',true);return}
  fixaAtual=null;$('d-valor').value='';$('d-obs').value='';$('d-mes').value=$('d-data').value.slice(0,7);await carrega();avisa(r.fila?'Sem internet: despesa guardada no celular. Vai sozinha quando a internet voltar.':'Despesa salva.');
};
$('f-fixa').onsubmit=async e=>{e.preventDefault();
  const v=num($('x-valor').value), dia=+$('x-dia').value, cod=$('x-cod').value, loc=$('x-local').value||null;
  if(!(v>0)||!(dia>=1&&dia<=31)){avisa('Confira o valor e o dia do vencimento.',true);return}
  if(IMOVEL.includes(cod)&&!loc){avisa('Escolha de qual local é essa conta.',true);return}
  const r=await sb.rpc('link_fixa',{tok:TOK,p_codigo:cod,p_valor:v,p_dia:dia,p_local:loc});
  if(r.error){avisa('Não consegui salvar a conta fixa.',true);return}
  $('x-valor').value='';$('x-dia').value='';$('f-fixa').closest('details').open=false;await carrega();avisa('Conta fixa salva. Ela aparece na agenda todo mês.');
};
$('f-local').onsubmit=async e=>{e.preventDefault();
  const nome=$('o-nome').value.trim();if(!nome){avisa('Dê um nome ao local.',true);return}
  const r=await sb.rpc('link_local',{tok:TOK,p_nome:nome,p_tipo:$('o-tipo').value});
  if(r.error){avisa('Não consegui salvar o local.',true);return}
  $('o-nome').value='';$('f-local').closest('details').open=false;await carrega();avisa('Local salvo.');
};

// ---------- Agenda: fixas do mês, fechamento no dia 1º, Carnê-Leão quando houver imposto e datas do ano ----------
function agenda(){
  const hoje=new Date();hoje.setHours(0,0,0,0);const fim=new Date(hoje);fim.setDate(fim.getDate()+90);const it=[];
  for(let k=0;k<4;k++){const a=hoje.getFullYear(),m=hoje.getMonth()+k,d1=new Date(a,m,1);
    it.push({d:d1,t:'Fechamento do mês',s:`Confira se todos os atendimentos de ${NOMES_MES[(m+11)%12]} foram lançados. Os recibos você pede quando quiser, e a Lado a Lado Saúde entrega em até 1 dia útil.`});
    D.fixas.forEach(f=>{const ult=new Date(a,m+1,0).getDate();it.push({d:new Date(a,m,Math.min(f.dia,ult)),t:nomeCod(f.codigo),s:`Vencimento: cerca de ${brl(f.valor)}. Depois de pagar, lance em Despesas.`})});
    const ant=new Date(a,m-1,1), dv=apura(pagos(),D.despesas,mesDe(ant.getFullYear(),ant.getMonth())).darf;
    if(dv.pagar>0&&!(D.darfs||[]).some(x=>x.mes===mesDe(ant.getFullYear(),ant.getMonth())))it.push({d:ultimoDiaUtil(ant.getFullYear(),ant.getMonth()+1),t:'Carnê-Leão (DARF)',s:`${brl(dv.pagar)} de ${NOMES_MES[ant.getMonth()]}. A Lado a Lado Saúde manda o DARF.`});
    // Auditoria F8: o cadastro no Carnê-Leão Web vale um ano; sem ele o Receita Saúde não emite
    if(d1.getMonth()===0)it.push({d:new Date(d1.getFullYear(),0,2),t:'Cadastro do ano no Carnê-Leão',s:'A Lado a Lado Saúde atualiza o seu cadastro do ano no Carnê-Leão Web. Sem ele, o recibo do Receita Saúde não sai.'});
    if(d1.getMonth()===1)it.push({d:new Date(d1.getFullYear(),1,28),t:'Informe aos pacientes',s:'A Lado a Lado Saúde prepara o resumo do ano para cada paciente declarar no IR dele.'});
    if(d1.getMonth()===2)it.push({d:new Date(d1.getFullYear(),2,1),t:'Declaração do IR',s:'Começa o prazo da declaração. O livro-caixa do ano já está pronto aqui.'});
  }
  return it.filter(x=>x.d>=hoje&&x.d<=fim).sort((x,y)=>x.d-y.d);
}
const itemAg=x=>`<div class="item" style="grid-template-columns:auto 1fr"><span class="dia">${x.d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</span><div><b>${esc(x.t)}</b><div class="meta">${esc(x.s)}</div></div></div>`;
function telaAg(){$('ag-lista').innerHTML=agenda().map(itemAg).join('')||'<div class="sub">Nada nos próximos 90 dias.</div>'}

// ---------- Ajuda ----------
const AJUDA=[
  ['Se eu sair, levo meus dados?','Sim, os dados são seus. Em Ajuda > Seus dados, "Baixar todos os meus dados" traz pacientes, atendimentos, despesas, livro-caixa de cada mês e os PDFs dos recibos. Sem custo e a qualquer hora.'],
  ['Uso no celular ou no computador?','Nos dois. O dia a dia é pelo WhatsApp. O app abre no navegador do celular ou do computador (no celular, você pode adicionar o app à tela inicial pelo botão no alto da tela); relatórios e conferências ficam melhores no computador.'],
  ['Até quanto não pago Carnê-Leão?','Em 2026, quem recebe até R$ 5.000 no mês não paga. De R$ 5.000 a R$ 7.350 o imposto tem desconto parcial. A barra no Início mostra onde você está.'],
  ['Quais despesas abatem?','Aluguel, condomínio, energia, água, gás, telefone, internet e IPTU do local onde você atende, anuidade do seu conselho profissional (CREFITO, CRP, CRN, CRM, CRO, CREFONO etc.), ISS, material de limpeza e de escritório e salário de funcionário.'],
  ['Atendo na minha casa. Posso abater?','Sim, mas só 1/5 (20%) das contas da casa, porque ela também é moradia. Cadastre a casa como local "Minha casa, que também é consultório" e o app faz a conta.'],
  ['Atendo na casa dos pacientes. Combustível abate?','Não. Combustível, estacionamento e manutenção do carro não abatem no Carnê-Leão de quem é da saúde.'],
  ['Maca, aparelhos e computador abatem?','Não. Equipamento que dura anos não entra no livro-caixa. Material que se gasta no dia a dia entra se estiver no plano da Receita.'],
  ['Quanto tempo guardo os comprovantes?','5 anos, no seu nome e CPF. Foto legível também serve para você, mas guarde o papel ou o PDF original.'],
  ['O paciente é criança. Como lanço?','Lance no nome da criança e preencha o CPF de quem paga (mãe ou pai). O recibo sai certo para os dois.'],
  ['Quando vence o Carnê-Leão?','No último dia útil do mês seguinte. Se der imposto, a Lado a Lado Saúde manda o DARF com o valor.'],
  ['Preciso me cadastrar na prefeitura?','Sim. Quem atende como autônoma precisa de inscrição municipal, antes de começar a atender, tanto como pessoa física quanto como empresa. Os procedimentos variam por cidade: confira no site da prefeitura onde você atende (por exemplo, na Serra: formulário no site da prefeitura, com documento, comprovante de residência e carnê do IPTU; a prefeitura gera a inscrição, o ISS fixo e, se você atende em consultório fixo, a Taxa de Poder de Polícia). A Lado a Lado Saúde confere a sua situação.'],
  ['Meu registro no conselho vence. A Lado a Lado Saúde acompanha?','Conferir se o registro está ativo é responsabilidade sua (ou do responsável técnico do local onde você atende, se houver). Se quiser que a Lado a Lado Saúde lembre você, cadastre a anuidade ou a renovação do registro como despesa fixa, com a data: no dia certo o lembrete chega no WhatsApp.'],
  ['Recibo de mês anterior ou de ano anterior?','Recibo do mês anterior pode ser emitido, mas o Carnê-Leão daquele mês precisa ser retificado ou gerar guia complementar do imposto. Recibo de ano anterior: só a equipe da Lado a Lado Saúde libera, por causa do imposto daquele ano (fale com a equipe). Por isso, sempre que der, peça o recibo no mês do pagamento.'],
  ['Pago ISS para a prefeitura?','Quem atende como autônoma com inscrição na prefeitura paga um ISS fixo por ano, que depende da cidade e da escolaridade da profissão, não de quanto você recebe. Os valores e prazos abaixo são EXEMPLOS da Grande Vitória (ES): consulte a prefeitura da sua cidade. Em Vitória, em 2026, venceu em 22/04, com 5% de desconto na cota única. Em Vila Velha, o fixo de nível superior é R$ 204,17 (Lei 5.398/2012); na Serra, o valor é atualizado todo ano e vem no carnê da prefeitura (em 2019 foi R$ 901,92). A inscrição municipal é obrigatória e se faz antes de começar a atender. O ISS pago abate no Carnê-Leão: lance em Despesas, tipo ISS. A Lado a Lado Saúde confere a sua situação.'],
  ['Meu INSS abate?','Sim. O INSS que você paga como autônoma (carnê ou GPS) abate do Carnê-Leão no mês em que foi pago. Lance em Despesas, tipo "Seu INSS", com o mês a que se refere.'],
  ['Gastei mais do que recebi no mês. Perco a despesa?','Não. O que passar do recebido fica guardado e abate nos meses seguintes, até dezembro. O app faz essa conta sozinho e mostra no Início.'],
  ['Quando sai o recibo? E se o paciente parcelar?','O recibo vale pela data em que o dinheiro entrou, não pela data do atendimento. Se ainda não recebeu, desmarque "Já recebi" ao lançar: fica em A receber. Parcelado ou cartão: a cada parcela que cair, toque em Recebi e informe o valor; cada parcela vira um recibo.'],
  ['Como o paciente recebe o recibo?','A Lado a Lado Saúde emite no Receita Saúde e manda o PDF para você encaminhar. O paciente também vê todos os recibos dele no app Receita Saúde (gov.br), com o CPF.'],
  ['Vou ter que emitir nota fiscal?','Pela reforma tributária, a partir de 2027 quem recebe mais de cerca de R$ 55 mil no ano (R$ 70 mil em 2028, pela lei nova do MEI, a confirmar) passa a pagar os novos impostos (CBS e IBS, com 60% de desconto para a saúde) e a emitir nota fiscal. Atenção: a nota fiscal não dispensa o recibo do Receita Saúde; quem emite nota continua emitindo o recibo de cada pagamento. O Início mostra onde você está. Algumas regras ainda dependem de regulamentação; a Lado a Lado Saúde acompanha.'],
  ['Tenho mais de um local. Como faço?','Cadastre cada um em Despesas → Meus locais e escolha o local em cada atendimento e conta. O Início mostra quanto rende cada um.']];
$('aj-lista').innerHTML='<h2>Perguntas frequentes</h2>'+AJUDA.map(([p,r])=>`<details><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('');
// 13/12/2026 (Lote 12): a mensagem começa com "suporte" para o bot abrir um PEDIDO HUMANO (antes caía no parser de lançamentos)
$('b-duvida').onclick=()=>location.href=`https://wa.me/${ZAP}?text=${encodeURIComponent(`suporte Sou ${D?D.nome:''} e tenho uma dúvida:`)}`;
$('b-contador').onclick=()=>location.href=`https://wa.me/${ZAP}?text=${encodeURIComponent(`suporte Sou ${D?D.nome:''} e preciso de ajuda de contador, além do que o app faz (contador habilitado no CRC: sob consulta). Quero conversar sobre:`)}`;

// ---------- Ações nas listas ----------
document.addEventListener('click',async e=>{const t=e.target.dataset||{};
  if(Object.values(t).some(v=>/^fila-/.test(v))&&!t.del&&!t.ddesp){avisa('Este lançamento ainda está no celular. Espere a internet voltar.',true);return}
  // 14/12/2026 (Lote 17): sem window.prompt (o iPhone bloqueia e a data era sempre "hoje"): formulario na propria lista, com valor e DATA REAL do recebimento
  if(t.rec){recEditor(t.rec);return}
  if(t.reccancela){const ed=document.querySelector(`[data-reced="${t.reccancela}"]`);if(ed)ed.remove();return}
  if(t.recsalva){const id=t.recsalva,a=D.atendimentos.find(x=>x.id===id),v=num(document.querySelector(`[data-recv="${id}"]`).value),d=document.querySelector(`[data-recd="${id}"]`).value;
    if(!(v>0)||v>+a.valor){avisa(`Valor inválido: informe até o total de ${brl(a.valor)}.`,true);return}
    if(!d||d>hojeISO()||d<a.data){avisa('Escolha a data em que recebeu: não pode ser no futuro nem antes do atendimento.',true);return}
    const b=e.target;b.disabled=true;const r=await sb.rpc('link_receber',{tok:TOK,p_atendimento:id,p_valor:v,p_data:d});b.disabled=false;if(r.error){avisa(/conta so para consulta|somente leitura/i.test(String(r.error.message))?'Conta só para consulta: regularize o plano em Ajuda > Seu plano.':'Não consegui registrar o pagamento.',true);return}
    await carrega();avisa(v<+a.valor?`Parcela de ${brl(v)} registrada. Faltam ${brl(a.valor-v)}.`:'Pagamento registrado. Já está em Recibos para pedir.');return}
  if(t.exdesp){mostra('t-desp');$('d-valor').value=fmtDin(String(t.exdesp).replace('.',','));$('d-data').value=t.exdd;$('d-obs').value=t.exdo;prevDesp();$('d-cod').focus();
    avisa('Escolha o tipo de despesa e o local, confira e toque em Salvar.');return}
  if(e.target.id==='b-desp-ext'){mostra('t-lan');$('ex-card').open=true;$('ex-card').scrollIntoView();return}
  if(t.cor){corEditor(t.cor);return}
  if(t.corsalva){const id=t.corsalva,v=num(document.querySelector(`[data-corv="${id}"]`).value),d=document.querySelector(`[data-cord="${id}"]`).value;
    if(!(v>0)||!d){avisa('Confira a data e o valor.',true);return}
    const r=await sb.rpc('link_corrigir',{tok:TOK,p_atendimento:id,p_data:d,p_valor:v,p_forma:document.querySelector(`[data-corf="${id}"]`).value});
    if(r.error){avisa(/emitido/.test(r.error.message)?'Esse recibo já foi emitido: peça a correção à Lado a Lado Saúde pelo zap (*suporte*).':'Não consegui corrigir.',true);return}
    await carrega();avisa('Corrigido.');return}
  if(t.conc){const id=t.conc,r=await sb.rpc('link_conferir',{tok:TOK,p_ids:[id],p_como:document.querySelector(`[data-concf="${id}"]`).value,p_obs:document.querySelector(`[data-conco="${id}"]`).value});
    if(r.error){avisa('Não consegui marcar.',true);return}await carrega();avisa('Conferido.');return}
  if(t.extok){const ids=t.extok.split(',');const r=await sb.rpc('link_conferir',{tok:TOK,p_ids:ids,p_como:'extrato',p_obs:null});
    if(r.error){avisa('Não consegui marcar.',true);return}e.target.disabled=true;e.target.textContent='Conferidos ✓';await carrega();avisa(`${r.data} recebimento${r.data===1?'':'s'} conferido${r.data===1?'':'s'} pelo extrato.`);return}
  if(t.del&&!confirm('Apagar este lançamento? Use só se foi lançado errado.'))return;
  const fx=String(t.del||t.ddesp||'').match(/^fila-(.+)$/);if(fx){fila.set(fila.get().filter(y=>y.id!==fx[1]));carrega();return} // ainda no celular: só tira da fila
  if(t.del){const r=await sb.rpc('link_excluir',{tok:TOK,p_atendimento:t.del});if(r.error){avisa(/incluido em nota/.test(r.error.message)?'Esse pagamento já entrou numa nota fiscal e não pode ser apagado. Fale com a Assessoria.':'Não consegui excluir.',true);return}carrega()}
  if(t.ddesp){const r=await sb.rpc('link_excluir_despesa',{tok:TOK,p_despesa:t.ddesp});if(r.error){avisa('Não consegui excluir.',true);return}carrega()}
  if(t.dfixa){if(!confirm('Remover esta conta fixa? As despesas já lançadas continuam.'))return;
    const r=await sb.rpc('link_fixa_desligar',{tok:TOK,p_fixa:t.dfixa});if(r.error){avisa('Não consegui remover.',true);return}carrega()}
  if(t.lfixa){const f=D.fixas.find(x=>x.id===t.lfixa);fixaAtual=f.id;$('d-cod').value=f.codigo;$('d-local').value=f.local_id||'';
    $('d-valor').value=fmtDin(String(f.valor).replace('.',','));$('d-data').value=hojeISO();$('d-obs').value='';prevDesp();scrollTo(0,0);$('d-valor').focus();
    avisa('Confira o valor da conta deste mês e toque em Salvar.')}
});
// 08/12 (auditoria do agy): o botão registra o PEDIDO no banco ANTES de abrir o WhatsApp e espera a resposta (abrir primeiro derrubava a requisição no iPhone e o pedido ficava só no texto).
// 09/12 (agy, #b-zap): se o banco recusa por REGRA (procuração, pagamento antigo, duplicidade, já emitido/pedido), mostra o motivo exato e NÃO abre o WhatsApp;
// no sucesso, atualiza a tela e manda ao bot uma mensagem curta que ele entende ("status"), não a lista inteira (o bot a leria como cadastro de paciente).
// 14/12/2026 (Lote 16): link "Ajuda > Seu plano" dos avisos de conta so para consulta
document.addEventListener('click',e=>{const l=e.target.closest&&e.target.closest('[data-ir-plano]');if(!l)return;e.preventDefault();const b=document.querySelector('nav button[data-t=t-aj]');if(b)b.click();setTimeout(()=>{const x=$('aj-plano');if(x)x.scrollIntoView({behavior:'smooth'})},200)});
function erroRegraPedido(m){m=String(m||'');
  if(/conta so para consulta/i.test(m))return 'O pedido não foi aberto: a sua conta está só para consulta. Regularize o plano em Ajuda > Seu plano para voltar a pedir recibos.';
  if(/procuracao nao homologada/i.test(m))return 'O pedido não foi aberto: a procuração desta conta ainda não foi confirmada pela Lado a Lado Saúde. Fale com a equipe pelo WhatsApp para concluir.';
  if(/retroativo/i.test(m))return 'O pedido não foi aberto: há pagamento antigo. Confirme abaixo, em "Antes de pedir o recibo", se ele já teve recibo emitido.';
  if(/possivel duplicidade/i.test(m))return 'O pedido não foi aberto: parece que um desses pagamentos já teve recibo emitido fora do sistema. Confirme abaixo, em "Antes de pedir o recibo".';
  if(/ja emitido|ja esta (no|em um) pedido/i.test(m))return 'Não precisa pedir de novo: um desses pagamentos já tem recibo emitido ou já está em um pedido aberto. Veja o andamento em "Pedido de recibo".';
  return null}
$('l-primeira-fecha').onclick=()=>{guardaLocal.set('rs_primeira_ok','1');$('l-primeira').hidden=true};
let pedindoRecibo=false;
// 17/12 (Fernanda): a pessoa MARCA quais recibos pedir (ou "Marcar todos"); só os marcados vão no pedido; depois aparece confirmação fixa na tela.
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.matches('[data-sel]')){t.checked?SEL_PED.add(t.dataset.sel):SEL_PED.delete(t.dataset.sel);telaIni()}
  else if(t.id==='ped-todos'){pagos().filter(x=>!x.emitido&&!x.em_pedido).forEach(x=>t.checked?SEL_PED.add(x.id):SEL_PED.delete(x.id));telaIni()}});
function pedMsg(t,erro){const m=$('ped-msg');m.textContent=t;m.hidden=!t;m.style.color=erro?'var(--bad,#b00020)':'var(--ok,#0a6b3d)'}
$('b-zap').onclick=async()=>{
  if(pedindoRecibo)return;
  const ids=pagos().filter(x=>!x.emitido&&!x.em_pedido&&SEL_PED.has(x.id)).map(x=>x.id),sel=pagos().filter(x=>ids.includes(x.id));
  if(!ids.length){pedMsg('Marque pelo menos um recibo para pedir.',true);return}
  pedindoRecibo=true;pedMsg('');
  let ref='',falhou=false;
  try{const r=await sb.rpc('link_pedir_recibo',{tok:TOK,p_obs:'Pedido pelo app: recibos marcados pela pessoa',p_origem:'app',p_atendimentos:ids});
    if(!r.error){ref=r.data&&r.data.referencia||'';
      const resumo=sel.map(x=>x.paciente+' '+brl(x.valor)).join('; ');
      sel.forEach(x=>SEL_PED.delete(x.id));
      pedMsg(`Transmitido${ref?' (pedido '+ref+')':''}: ${resumo}. Agora é só aguardar o retorno: você recebe o recibo, ou o motivo de não termos conseguido, em até 1 dia útil.`);
      try{await carrega()}catch(e){console.warn("[rs] carrega apos pedido",e)}}
    else{const regra=erroRegraPedido(r.error.message);
      if(regra){console.warn('[rs] pedir recibo recusado',r.error);pedMsg(regra,true);avisa(regra,true,15000);pedindoRecibo=false;retroDepoisDoErro(r.error.message);return}
      console.warn('[rs] pedir recibo',r.error);falhou=true}
  }catch(e){console.warn('[rs] pedir recibo',e);falhou=true}
  if(falhou){pedMsg('NÃO consegui registrar o pedido no app. Nada foi transmitido. Toque em "Falar pelo WhatsApp" e mande a mensagem lá.',true);const a=$('b-zap-wa');if(a){a.href=`https://wa.me/${ZAP}?text=${encodeURIComponent('pedir recibo')}`;a.textContent='Falar pelo WhatsApp';a.hidden=false}}
  pedindoRecibo=false;
};

// 09/12 (telas 165/166, achado do agy): "este pagamento antigo já teve recibo?" e "possível duplicidade" com os botões que o banco já oferece.
// Só chama as funções que existem no banco (166: link_retroativos_pendentes, link_declarar_recibo_emitido, link_confirmar_sem_recibo; 165: link_vincular_recibo_externo, link_confirmar_outro_pagamento).
const RETRO_MOTIVO={ano_anterior:'de ano anterior',anterior_ao_cadastro:'anterior ao seu cadastro',mais_de_30_dias:'com mais de 30 dias'};
let retroLista=[],retroDup=null;
async function retroCarrega(){
  // 12/12 (Sublote 6B): quem entra por E-MAIL não tem link (TOK vazio) e antes ficava com este cartão escondido para sempre; o banco resolve a conta logada por tok vazio (prof_do_link) e, sem sessão, recusa e a lista fica vazia
  try{const r=await sb.rpc('link_retroativos_pendentes',{tok:TOK||''});retroLista=r.error?[]:(r.data||[])}catch(e){console.warn('[rs] retroativos',e);retroLista=[]}
  retroDesenha()}
function retroDesenha(){
  const box=$('retro-lista');let h='';
  if(retroDup){h+=`<div class="item" data-dup="1"><div><b>Possível recibo em dobro</b><div class="meta">${esc(retroDup.texto)}</div></div>
    <div class="row"><button type="button" class="small pri" data-ac="vincular">É esse recibo (não pedir de novo)</button><button type="button" class="small" data-ac="outro">É outro pagamento (pode pedir)</button></div></div>`}
  h+=retroLista.map(x=>`<div class="item" data-id="${esc(x.atendimento_id)}"><div><b>${esc(x.paciente||'Paciente')}</b>
    <div class="meta">pago em ${dBR(x.data)} · ${brl(x.valor)} · ${esc(RETRO_MOTIVO[x.motivo]||'antigo')}</div></div>
    <label class="sub">Número do recibo, se souber (opcional)<input type="text" inputmode="text" maxlength="40" data-num autocomplete="off"></label>
    <div class="row"><button type="button" class="small pri" data-ac="tem">Já tem recibo</button><button type="button" class="small" data-ac="nao">Ainda não tem recibo</button></div></div>`).join('');
  box.innerHTML=h;$('i-retro').hidden=!h}
$('retro-lista').addEventListener('click',async ev=>{
  const b=ev.target.closest('button[data-ac]');if(!b)return;const it=b.closest('.item'),ac=b.dataset.ac;b.disabled=true;
  try{
    if(ac==='vincular'||ac==='outro'){
      const f=ac==='vincular'?'link_vincular_recibo_externo':'link_confirmar_outro_pagamento';
      const r=await sb.rpc(f,{tok:TOK||'',p_externo:retroDup.recibo,p_atendimento:retroDup.atendimento});
      if(r.error)throw r.error;retroDup=null;avisa(ac==='vincular'?'Pronto: esse pagamento ficou ligado ao recibo que você já tinha. Não será pedido de novo.':'Anotado: é outro pagamento. Agora você pode pedir o recibo.',false,8000)}
    else{
      const id=it.dataset.id;
      const r=ac==='tem'?await sb.rpc('link_declarar_recibo_emitido',{tok:TOK||'',p_atendimento:id,p_numero:it.querySelector('[data-num]').value||null,p_canal:'app'})
                        :await sb.rpc('link_confirmar_sem_recibo',{tok:TOK||'',p_atendimento:id,p_canal:'app'});
      if(r.error)throw r.error;
      avisa(ac==='tem'?'Anotado: esse pagamento já tem recibo e não será pedido de novo.':'Anotado: ainda não tem recibo. Agora você pode pedir.',false,8000)}
    await retroCarrega();try{await carrega()}catch(e){console.warn('[rs] carrega apos retro',e)}
  }catch(e){console.warn('[rs] retroativo',e);b.disabled=false;
    avisa(/ano anterior/i.test(String(e.message))?'Este pagamento é de ano anterior: só a equipe da Lado a Lado Saúde libera, por causa do imposto. Fale com a equipe pelo WhatsApp.':'Não consegui salvar agora. Tente de novo.',true,12000)}});
function retroDepoisDoErro(m){m=String(m||'');
  const d=m.match(/possivel duplicidade:\s*(.*?)\s*\[atendimento ([0-9a-f-]{36}), recibo ([0-9a-f-]{36})\]/i);
  retroDup=d?{texto:d[1].replace(/\s+Vincule o atendimento.*$/i,'').trim(),atendimento:d[2],recibo:d[3]}:null;
  retroCarrega().then(()=>{if(!$('i-retro').hidden){$('pos').hidden=true;const nb=document.querySelector('nav button[data-t=t-ini]');if(nb)nb.click();setTimeout(()=>$('i-retro').scrollIntoView({behavior:'smooth',block:'center'}),150)}})}

const opCod=CONTAS.map(([c,n])=>`<option value="${c}">${n}</option>`).join('');$('d-cod').innerHTML=opCod;$('x-cod').innerHTML=opCod;
$('data').value=$('d-data').value=hojeISO();diasAutoValor();{const d=new Date();d.setMonth(d.getMonth()-1);$('d-comp').value=iso(d).slice(0,7)}$('i-mes').value=$('d-mes').value=hojeISO().slice(0,7);$('o-regra').textContent=TIPOS.consultorio[2];
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
// Link válido primeiro; sem link, a conta logada; sem nenhum dos dois, o aviso com o caminho para entrar
// PIN (supabase/014): o código do link vira uma chave deste aparelho depois do PIN; sem a função no banco, segue como antes
let PIN='';
async function partida(){const r=await sb.rpc('link_pin_estado',{tok:TOK||''});
  // 29/11: link ou chave de aparelho que não vale mais, com a pessoa logada por e-mail: esquece o código guardado e abre a conta dela
  if(!r.error&&r.data&&r.data.estado==='invalido'){const s=await sb.auth.getSession();if(s.data.session){guarda.set('');TOK='';return carrega()}}
  if(r.error||!r.data||['aparelho','invalido'].includes(r.data.estado))return carrega();
  PIN=r.data.estado;$('pin').hidden=false;$('l-pin-2').hidden=PIN!=='criar';$('pin-2').required=PIN==='criar';
  $('pin-tit').textContent=PIN==='criar'?'Crie seu PIN':'Digite seu PIN';
  if(PIN==='pin')$('pin-sub').textContent='Primeira vez neste aparelho: digite o PIN de 4 números que você criou.';
  if(r.data.bloqueio_ate)avisa('Muitas tentativas. Tente de novo às '+new Date(r.data.bloqueio_ate).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.',true);}
$('pin').onsubmit=async e=>{e.preventDefault();const p=$('pin-1').value;
  if(!/^\d{4}$/.test(p)){avisa('O PIN tem 4 números.',true);return}
  if(PIN==='criar'&&p!==$('pin-2').value){avisa('Os dois PIN não são iguais.',true);return}
  const r=await sb.rpc(PIN==='criar'?'link_pin_criar':'link_entrar',{tok:TOK,p_pin:p});$('pin-1').value=$('pin-2').value='';
  if(r.error){const m=r.error.message;avisa(/facil/.test(m)?'PIN fácil demais. Evite 1234 e números repetidos.':/bloqueado ate (\S+)/.test(m)?'Muitas tentativas. Tente de novo às '+m.match(/bloqueado ate (\S+)/)[1]+'.':/ja existe/.test(m)?'Este link já tem PIN. Digite o PIN que você criou.':'Este link não vale mais. Peça um novo à Lado a Lado Saúde.',true);if(/ja existe/.test(m))partida();return}
  if(!r.data){avisa('PIN errado.',true);return}
  TOK=r.data;guarda.set(TOK);$('pin').hidden=true;carrega();
  // obs. 32: aparelho novo avisa no zap dela (com "bloquear" se não foi ela); sem internet ou sem zap ligado, segue sem aviso
  if(PIN!=='criar')fetchTL(CONFIG.url+'/functions/v1/zap',{method:'POST',headers:{'Content-Type':'application/json',apikey:CONFIG.chave},body:JSON.stringify({acao:'aparelho_novo',tok:TOK})}).catch(()=>{});};
(async()=>{if(TOK.length>=20){if(typeof registraAcesso==='function')registraAcesso('link',TOK);return partida()}
  const {data}=await sb.auth.getSession();if(data.session){if(typeof registraAcesso==='function')registraAcesso('login',null,data.session.access_token);TOK='';return carrega()}
  location.replace('entrar.html')})();   // 14/12/2026: ícone aberto sem sessão (ex.: criado antes do cadastro) vai direto para entrar (e-mail e código); antes mostrava o cartão 'Vamos abrir a sua conta' com mais um toque
$('b-sair').onclick=async()=>{const n=fila.get().length;if(n&&!confirm(`Há ${n} lançamento(s) feito(s) sem internet que ainda não foram enviados. Sair apaga esses lançamentos. Sair mesmo assim?`))return;
  if(TOK){if(!confirm('Sair deste aparelho? Para voltar, abra o link e digite o PIN.'))return;let ok=false;try{const r=await sb.rpc('link_sair',{tok:TOK});ok=!(r&&r.error)}catch(e){ok=false}
    // 05/12 (auditoria agy, ALTA; LGPD saúde): os dados do aparelho saem SEMPRE, mesmo sem internet ou com o link já revogado; se o servidor não confirmou, só avisa (não bloqueia)
    try{localStorage.clear();sessionStorage.clear()}catch(e){}   // 12/12 (Sublote 6A): ao sair, NADA fica no aparelho (cache, fila, chaves, preferências)
    try{if(!ok)localStorage.setItem('rs_sair_aviso','1')}catch(e){}
    guarda.set('');location.replace('lancar.html');return}
  try{localStorage.clear();sessionStorage.clear()}catch(e){}   // 12/12 (Sublote 6A): ao sair, NADA fica no aparelho (cache, fila, chaves, preferências)
  try{await sb.auth.signOut()}catch(e){console.warn('signOut sem rede',e)}location.replace('entrar.html')};

// ---------- Meus pacientes: corrigir o nome e excluir da lista (21/12/2026, SQL 239; Termos v1.9 cl. 4.5(f) promete poder excluir pacientes). Nunca apaga: o paciente sai da lista, o histórico fiscal fica ----------
function pacsTela(){const el=$('l-pacs');if(!el)return;const L=(D&&D.pacientes||[]).slice().sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR'));
  el.innerHTML=L.length?L.map(p=>`<div class="item"><div><b>${esc(p.nome)}</b></div><div class="btns"><button class="small" type="button" data-pnome="${esc(p.id)}">Corrigir nome</button><button class="small" type="button" data-pdel="${esc(p.id)}">Excluir da lista</button></div></div>`).join(''):'<div class="sub">Nenhum paciente cadastrado ainda.</div>'}
const msgPac=(r,oque)=>{const m=(r.error&&r.error.message)||'';return semRede(r.error)?'Sem internet. Tente de novo quando voltar.':/atendimento sem recibo/.test(m)?'Esse paciente tem atendimento sem recibo. Emita o recibo ou exclua o atendimento antes.':/nome incompleto/.test(m)?'Escreva o nome completo (nome e sobrenome).':/somente leitura/.test(m)?'A sua conta está só para consulta agora (plano vencido ou pausado). Regularize o plano para alterar pacientes.':/nao encontrado/.test(m)?'Esse paciente não está mais na lista.':'Não consegui '+oque+'. Tente de novo.'};
if($('l-pacs'))$('l-pacs').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const p=(D.pacientes||[]).find(x=>x.id===(b.dataset.pnome||b.dataset.pdel));if(!p)return;
  if(b.dataset.pnome){const n=prompt(`Nome completo de ${p.nome} (nome e sobrenome):`,p.nome);if(n===null)return;
    if(!/^\S{2,}(\s+\S+)+$/.test(n.trim())||n.trim().length<5){avisa('Escreva o nome completo do paciente (nome e sobrenome).',true);return}
    const r=await sb.rpc('link_paciente_nome',{tok:TOK,p_paciente:p.id,p_nome:n.trim()});if(r.error){avisa(msgPac(r,'corrigir o nome'),true);return}
    await carrega();avisa('Nome corrigido.');return}
  if(!confirm(`Excluir ${p.nome} da sua lista de pacientes?\n\nOs atendimentos e recibos já feitos continuam guardados (guarda fiscal de 5 anos). Só o cadastro sai da lista.`))return;
  const r=await sb.rpc('link_paciente_inativar',{tok:TOK,p_paciente:p.id});if(r.error){avisa(msgPac(r,'excluir o paciente'),true);return}
  await carrega();avisa('Paciente excluído da lista. O histórico fica guardado.')};
// ---------- Importar pacientes (revisão item 10, importar.js): prévia antes de gravar, um por um pelo link_paciente ----------
let IMP=null;
function impPrevia(txt){IMP=impLer(txt); /* quem já está cadastrado (mesmo CPF) só completa o contato, no banco */const r=IMP;
  $('imp-prev').innerHTML=!txt.trim()?'':`<b>${r.ok.length}</b> para importar (quem já está cadastrado só ganha o contato)`+(r.repetidos?` · ${r.repetidos} repetido${r.repetidos>1?'s':''} na lista`:'')
    +(r.semNomeCompleto&&r.semNomeCompleto.length?`<br>${r.semNomeCompleto.length} sem sobrenome (ficam de fora; escreva nome e sobrenome): ${esc(r.semNomeCompleto.slice(0,8).join(', '))}${r.semNomeCompleto.length>8?'...':''}`:'')
    +(r.semCpf.length?`<br>${r.semCpf.length} sem CPF válido (ficam de fora): ${esc(r.semCpf.slice(0,8).join(', '))}${r.semCpf.length>8?'...':''}`:'');
  $('b-imp').hidden=!r.ok.length;$('b-imp').textContent=`Importar ${r.ok.length} paciente${r.ok.length>1?'s':''}`}
$('imp-txt').oninput=e=>impPrevia(e.target.value);
// ---------- Trazer da agenda (revisão item 11): .ics do Google pela função zap (o navegador não lê direto) ou arquivo; ela confere e salva ----------
let AGE=[];const AG_CHAVE='rs-agenda-ics';
$('ag-url').value=sessionStorage.getItem(AG_CHAVE)||'';   // 13/12/2026 (Lote 10B): o endereço do calendário (URL privada) fica só na sessão do navegador, não persiste no aparelho; o logout limpa tudo
function agPrevia(txt,csv){const ate=hojeISO(),d=new Date();d.setDate(d.getDate()-(csv?62:14));
  AGE=(csv?impAgendaCsv:impIcs)(txt,D.pacientes,D.atendimentos,dISO(d),ate);AGE.forEach(x=>{x.chave=novaChave()});
  $('ag-prev').innerHTML=AGE.length?AGE.map((x,i)=>`<label class="item" style="grid-template-columns:auto 1fr auto;align-items:center"><input type="checkbox" data-ag="${i}" ${x.valor?'checked':''} style="width:auto">
    <span>${dBR(x.data)} · ${esc(x.nome)}</span><input data-agv="${i}" inputmode="decimal" value="${x.valor?String(x.valor).replace('.',','):''}" placeholder="valor" style="width:90px"></label>`).join('')
    :`<div class="sub">Nenhuma consulta nova com o nome de uma paciente cadastrada nos últimos ${csv?'2 meses':'14 dias'}.</div>`;
  $('b-ag-salvar').hidden=!AGE.length}
$('b-ag').onclick=async()=>{const url=$('ag-url').value.trim();if(!/^https:\/\/calendar\.google\.com\/calendar\/ical\/\S+\.ics$/.test(url)){avisa('Cole o endereço secreto iCal do Google Agenda (termina em .ics).',true);return}
  sessionStorage.setItem(AG_CHAVE,url);$('ag-prev').innerHTML='<div class="sub">Lendo a agenda...</div>';
  try{const {data}=await sb.auth.getSession(),h={'Content-Type':'application/json',apikey:CONFIG.chave};if(data.session)h.Authorization='Bearer '+data.session.access_token;
    const f=await fetchTL(CONFIG.url+'/functions/v1/zap',{method:'POST',headers:h,body:JSON.stringify({acao:'agenda',tok:TOK,url})}),j=await f.json();
    if(!f.ok||!j.ics)throw new Error(j.erro||f.status);AG_TXT=j.ics;agPrevia(j.ics)}
  catch(e){console.error(e);$('ag-prev').innerHTML='';avisa('Não consegui ler a agenda. Confira o endereço ou use o arquivo .ics.',true)}};
$('ag-arq').onchange=async e=>{const f=e.target.files[0];if(f){const t=await f.text();if(/BEGIN:VCALENDAR/i.test(t))AG_TXT=t;agPrevia(t,!/BEGIN:VCALENDAR/i.test(t))}};
// Lembrete de consulta (31/10, F5): mensagem pronta por paciente, aberta no WhatsApp DELA (wa.me); nada é gravado nem enviado por nós
let AG_TXT='';
async function agLer(url){const {data}=await sb.auth.getSession(),h={'Content-Type':'application/json',apikey:CONFIG.chave};if(data.session)h.Authorization='Bearer '+data.session.access_token;
  const f=await fetchTL(CONFIG.url+'/functions/v1/zap',{method:'POST',headers:h,body:JSON.stringify({acao:'agenda',tok:TOK,url})}),j=await f.json();
  if(!f.ok||!j.ics)throw new Error(j.erro||f.status);return j.ics}
$('b-lem').onclick=async()=>{const o=$('lem-lista'),url=$('ag-url').value.trim(),d=new Date();d.setDate(d.getDate()+1);const dia=iso(d);
  if(!AG_TXT&&!/^https:\/\/calendar\.google\.com\/calendar\/ical\/\S+\.ics$/.test(url)){avisa('Cole o endereço secreto iCal acima (ou escolha o arquivo .ics) e toque de novo.',true);return}
  o.innerHTML='<div class="sub">Lendo a agenda...</div>';
  try{if(/^https:/.test(url)){sessionStorage.setItem(AG_CHAVE,url);AG_TXT=await agLer(url)}}catch(e){console.error(e);if(!AG_TXT){o.innerHTML='';avisa('Não consegui ler a agenda. Confira o endereço ou use o arquivo .ics.',true);return}}
  const L=impLembretes(AG_TXT,D.pacientes,dia,'amanhã');
  o.innerHTML=L.length?L.map(x=>`<div class="item"><span>${x.hora?esc(x.hora)+' · ':''}${esc(x.nome)}<br><span class="sub">${esc(x.msg)}</span></span>`
      +(x.link?`<a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir no WhatsApp</a>`:`<span class="sub">sem celular na ficha</span>`)+`</div>`).join('')
    :`<div class="sub">Nenhuma consulta amanhã (${dBR(dia)}) com o nome de uma paciente cadastrada no título.</div>`};

// Conferir com o extrato do banco (ensaio 29/10, obs. 25): só lê no aparelho, nada do extrato vai para o banco de dados
// Planilha: molde de colunas (item 29). Guardado neste aparelho pelo cabeçalho; OFX não precisa.
let EX_TAB=null;
function exColunas(m,auto){const T=EX_TAB,o=$('ex-res'),op=v=>`<option value="">(não tem)</option>`+T.cab.map((h,i)=>`<option value="${i}"${v===i?' selected':''}>${esc(h)}</option>`).join('');
  o.innerHTML=`<div class="sub">${auto?'Confira':'Diga'} qual coluna é o quê (só na primeira vez deste banco). Use <b>Valor</b> se o banco mostra entrada e saída na mesma coluna, ou <b>Crédito</b> e <b>Débito</b> se vêm separadas.</div>`
    +IMP_EXT_CAMPOS.map(([k,t])=>`<label>${t} <select data-excol="${k}">${op(m[k])}</select></label>`).join('')
    +`<div class="sub">Primeiras linhas: ${T.linhas.slice(0,3).map(l=>esc(l.join(' · '))).join('<br>')}</div><button type="button" class="pri small" id="b-ex-col">Conferir com estas colunas</button>`}
function exMolde(){const m={};document.querySelectorAll('[data-excol]').forEach(x=>{if(x.value!=='')m[x.dataset.excol]=+x.value});return m}
const exMoldeOk=m=>m.data!==undefined&&(m.valor!==undefined||(m.credito!==undefined&&m.debito!==undefined));
$('ex-arq').onchange=async e=>{const f=e.target.files[0];if(!f)return;const txt=await f.text();e.target.value='';
  if(/<STMTTRN>/i.test(txt))return exMostra(impExtrato(txt));
  EX_TAB=impExtTabela(txt);let salvo=null;try{salvo=JSON.parse(localStorage.getItem(impExtChave(EX_TAB.cab)))}catch(_){}
  if(salvo&&exMoldeOk(salvo))return exMostra(impExtPeloMolde(EX_TAB,salvo),true);
  const g=impExtAdivinha(EX_TAB.cab);if(!EX_TAB.linhas.length)return exMostra([]);exColunas(g,exMoldeOk(g))};
function exMostra(mv,molde){const o=$('ex-res');
  if(!mv.length){o.innerHTML='<div class="sub">Não achei movimentos nesse arquivo. Exporte o extrato em OFX ou em planilha (data, descrição, valor).</div>';return}
  const k=impConcilia(mv,D.atendimentos,D.despesas||[]),li=(x,t)=>`<div class="item"><span>${dBR(x.mov?x.mov.data:x.data)} · ${t}</span></div>`,bl=(tit,l)=>l.length?`<h3 style="margin:10px 0 4px">${tit} (${l.length})</h3>`+l.join(''):'';
  o.innerHTML=`<div class="sub">${mv.length} movimentos lidos, de ${dBR(mv.reduce((m,x)=>x.data<m?x.data:m,mv[0].data))} a ${dBR(mv.reduce((m,x)=>x.data>m?x.data:m,mv[0].data))}. Confere: <b>${k.confere.length}</b> recebimento${k.confere.length===1?'':'s'} e <b>${k.despOk.length}</b> despesa${k.despOk.length===1?'':'s'}.</div>`
    +(k.confere.some(x=>x.ids)?`<button type="button" class="small pri" data-extok="${k.confere.flatMap(x=>x.ids||[]).join(',')}">Marcar os ${k.confere.length} que bateram como conferidos</button>`:'')
    +bl('Pode ser pagamento de um "a receber"',k.receber.map(x=>`<div class="item"><span>${dBR(x.mov.data)} · ${brl(x.mov.valor)} · ${esc(x.mov.desc)}<br><span class="sub">${esc(x.at.paciente)}, atendimento de ${dBR(x.at.data)}</span></span><button type="button" class="small" data-exr="${x.at.id}" data-exd="${x.mov.data}" data-exv="${x.mov.valor}">Marcar recebido</button></div>`))
    +bl('Entrou e não está lançado (atendimento esquecido? se for transferência entre contas suas, ignore)',k.semLanc.map(x=>li(x,`${brl(x.mov.valor)} · ${esc(x.mov.desc)}`)))
    +bl('Parece conta do trabalho e não está nas despesas',k.despFalta.map(x=>`<div class="item"><span>${dBR(x.mov.data)} · ${brl(-x.mov.valor)} · ${esc(x.mov.desc)}</span><button type="button" class="small" data-exdesp="${-x.mov.valor}" data-exdd="${x.mov.data}" data-exdo="${esc(x.mov.desc.slice(0,60))}">Lançar</button></div>`))
    +bl('Lançado como Pix ou transferência e não está no extrato (outra conta?)',k.semExtrato.map(x=>li(x,`${esc(x.paciente)} · ${brl(x.valor)}`)))
    +(k.receber.length+k.semLanc.length+k.despFalta.length+k.semExtrato.length?'':'<div class="sub">Tudo bate. 👏</div>')
    +(molde?'<button type="button" class="small" id="b-ex-mudar">Mudar as colunas da planilha</button>':'');}
// Contas fixas no Drive dela (reunião o contador consultor 31/10, item 31a, supabase/030)
$('b-drive').onclick=async()=>{const u=$('drive-url').value.trim();if(u&&!/^https:\/\/drive\.google\.com\/[A-Za-z0-9/_?=&.-]+$/.test(u)){avisa('Cole o link da pasta do Google Drive (começa com https://drive.google.com/).',true);return}
  const r=await sb.rpc('link_drive',{tok:TOK,p_url:u||null});if(r.error){avisa('Não consegui salvar o link.',true);return}avisa(u?'Link salvo: a Lado a Lado Saúde confere a pasta todo mês.':'Link retirado.')};
$('ex-res').addEventListener('click',e=>{if(e.target.id==='b-ex-mudar'){let m={};try{m=JSON.parse(localStorage.getItem(impExtChave(EX_TAB.cab)))||{}}catch(_){}exColunas(m,true)}
  if(e.target.id!=='b-ex-col')return;const m=exMolde();if(!exMoldeOk(m)){avisa('Escolha a Data e o Valor (ou Crédito e Débito).',true);return}
  const mv=impExtPeloMolde(EX_TAB,m);if(mv.length)localStorage.setItem(impExtChave(EX_TAB.cab),JSON.stringify(m));exMostra(mv,true)});
$('ex-res').onclick=async e=>{const b=e.target.closest('[data-exr]');if(!b)return;b.disabled=true;
  const r=await sb.rpc('link_receber',{tok:TOK,p_atendimento:b.dataset.exr,p_valor:+b.dataset.exv,p_data:b.dataset.exd});
  if(r.error){b.disabled=false;avisa('Não consegui registrar o pagamento.',true);return}b.textContent='Recebido ✓';avisa('Pagamento registrado na data do extrato.');await carrega()};
// Convênio que paga direto a ela (reunião o contador consultor 31/10, item 28; supabase/034, app/convenio.js). Sem a função no banco, o cartão fica escondido.
let CV={convenios:[],lancs:[]},CV_TAB=null,CV_IMP=null;
async function cvCarrega(){const r=await sb.rpc('link_convenios',{tok:TOK});if(r.error||!r.data){$('cv-card').hidden=true;return}$('cv-card').hidden=false;CV=r.data;cvTela()}
const cvAtual=()=>CV.convenios.find(c=>c.id===$('cv-sel').value)||null;
function cvTela(){const s=$('cv-sel'),v=s.value;s.innerHTML=CV.convenios.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')+'<option value="">+ Novo convênio</option>';
  if(CV.convenios.some(c=>c.id===v))s.value=v;else s.value=CV.convenios.length?CV.convenios[0].id:'';cvCampos();
  const M=cvMeses(CV.lancs,CV.convenios),o=$('cv-rel');if(!M.length){o.innerHTML='';return}
  o.innerHTML=`<h3 style="margin:10px 0 4px">Por convênio e mês</h3>`+M.slice(0,24).map(t=>`<div class="item"><span><b>${esc(t.convenio)}</b> · ${mesBR(t.mes)}${t.receber?' · <b>a receber</b>':''} · ${t.guias} guia${t.guias===1?'':'s'}<br>
    Atendido ${brl(t.apresentado)} · ${t.receber?'ainda não pago':'Pago '+brl(t.pago)}${t.glosa?` · <span style="color:#b3261e">glosa ${brl(t.glosa)}</span>`:''}${t.irrf||t.inss?` · IR retido ${brl(t.irrf)} · INSS retido ${brl(t.inss)}`:''}${t.receber?'':` · Líquido ${brl(t.liquido)}`}</span></div>`).join('')}
function cvCampos(){const c=cvAtual();$('cv-nome').value=c?c.nome:'';$('cv-cnpj').value=c&&c.cnpj?c.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5'):''}
$('cv-sel').onchange=()=>{cvCampos();$('cv-imp').innerHTML=''};
async function cvSalva(molde){const c=cvAtual(),nome=$('cv-nome').value.trim(),cnpj=$('cv-cnpj').value.replace(/\D/g,'');
  if(nome.length<2){avisa('Digite o nome do convênio.',true);return null}if(cnpj&&!cvCnpjOk(cnpj)){avisa('O CNPJ não confere. Copie do demonstrativo do convênio.',true);return null}
  const r=await sb.rpc('link_convenio',{tok:TOK,p_id:c?c.id:null,p_nome:nome,p_cnpj:cnpj||null,p_molde:molde||null});
  if(r.error){avisa(/duplicate|unique/.test(r.error.message)?'Já existe um convênio com esse nome.':'Não consegui salvar o convênio.',true);return null}
  const id=r.data;await cvCarrega();$('cv-sel').value=id;cvCampos();return id}
$('b-cv-salvar').onclick=async()=>{if(await cvSalva())avisa(cvAtual()&&!cvAtual().cnpj?'Convênio salvo. Falta o CNPJ: ele vai no relatório do IR.':'Convênio salvo.')};
function cvColunas(m,auto){const T=CV_TAB,op=v=>`<option value="">(não tem)</option>`+T.cab.map((h,i)=>`<option value="${i}"${v===i?' selected':''}>${esc(h)}</option>`).join('');
  $('cv-imp').innerHTML=`<div class="sub">${auto?'Confira':'Diga'} qual coluna é o quê (só na primeira vez deste convênio). Precisa de uma data e de um valor.</div>`
    +CV_CAMPOS.map(([k,t])=>`<label>${t} <select data-cvcol="${k}">${op(m[k])}</select></label>`).join('')
    +`<div class="sub">Primeiras linhas: ${T.linhas.slice(0,3).map(l=>esc(l.join(' · '))).join('<br>')}</div><button type="button" class="pri small" id="b-cv-col">Ver com estas colunas</button>`}
function cvPrevia(m){const ls=cvLinhas(CV_TAB,m),o=$('cv-imp');CV_IMP={m,ls};
  if(!ls.length){o.innerHTML='<div class="sub">Não achei guias nessa planilha com essas colunas.</div><button type="button" class="small" id="b-cv-mudar">Mudar as colunas</button>';return}
  const T=k=>brl(ls.reduce((s,x)=>s+x[k],0));
  o.innerHTML=`<div class="sub">${ls.length} guia${ls.length===1?'':'s'} lida${ls.length===1?'':'s'}: atendido ${T('apresentado')}, pago ${T('pago')}, glosa ${T('glosa')}, IR retido ${T('irrf')}, INSS retido ${T('inss')}. Guia que já está aqui não entra de novo.</div>
    <div class="row"><button type="button" class="pri small" id="b-cv-imp">Importar</button><button type="button" class="small" id="b-cv-mudar">Mudar as colunas</button></div>`}
$('cv-arq').onchange=async e=>{const f=e.target.files[0];if(!f)return;const txt=await f.text();e.target.value='';
  if(!cvAtual()&&!await cvSalva())return;CV_TAB=impExtTabela(txt);if(!CV_TAB.linhas.length){$('cv-imp').innerHTML='<div class="sub">Planilha vazia.</div>';return}
  const c=cvAtual(),sv=c.molde,cab=CV_TAB.cab.map(impNorm).join('|');
  if(sv&&sv.cab===cab&&cvMoldeOk(sv.m))return cvPrevia(sv.m);const g=cvAdivinha(CV_TAB.cab);cvColunas(g,cvMoldeOk(g))};
$('cv-imp').onclick=async e=>{const id=e.target.id;
  if(id==='b-cv-mudar'){const c=cvAtual();cvColunas(CV_IMP?CV_IMP.m:(c&&c.molde&&c.molde.m)||{},true);return}
  if(id==='b-cv-col'){const m={};document.querySelectorAll('[data-cvcol]').forEach(x=>{if(x.value!=='')m[x.dataset.cvcol]=+x.value});
    if(!cvMoldeOk(m)){avisa('Escolha uma data (pagamento ou atendimento) e um valor (pago ou apresentado).',true);return}cvPrevia(m);return}
  if(id==='b-cv-imp'){e.target.disabled=true;const c=cvAtual(),{m,ls}=CV_IMP;
    const r=await sb.rpc('link_convenio_importar',{tok:TOK,p_convenio:c.id,p_linhas:ls});if(r.error){e.target.disabled=false;avisa('Não consegui importar. Confira a internet e tente de novo.',true);return}
    await sb.rpc('link_convenio',{tok:TOK,p_id:c.id,p_nome:c.nome,p_cnpj:c.cnpj,p_molde:{cab:CV_TAB.cab.map(impNorm).join('|'),m}});
    const x=r.data;await cvCarrega();$('cv-imp').innerHTML=`<div class="sub">Importadas <b>${x.novas}</b> guia${x.novas===1?'':'s'}${x.repetidas?`; ${x.repetidas} já estava${x.repetidas===1?'':'m'} aqui`:''}.</div>`
      +(x.novas?`<button type="button" class="small" data-cvdesf="${esc(x.importacao)}">Desfazer esta importação</button>`:'');return}
  const d=e.target.closest('[data-cvdesf]');if(d){d.disabled=true;const r=await sb.rpc('link_convenio_desfazer',{tok:TOK,p_importacao:d.dataset.cvdesf});
    if(r.error){d.disabled=false;avisa('Não consegui desfazer.',true);return}await cvCarrega();$('cv-imp').innerHTML=`<div class="sub">Desfeito: ${r.data} guia${r.data===1?'':'s'} retirada${r.data===1?'':'s'}.</div>`}};
$('b-ag-salvar').onclick=async()=>{const b=$('b-ag-salvar');b.disabled=true;let feitos=0,erro=0;
  for(const ck of document.querySelectorAll('[data-ag]:checked')){const i=+ck.dataset.ag,x=AGE[i],v=+String(document.querySelector(`[data-agv="${i}"]`).value).replace(/\./g,'').replace(',','.');
    if(!(v>0)){erro++;continue}
    // 14/12/2026 (Lote 16): chave de idempotencia por linha (reenviar nao duplica) e a linha que deu erro FICA na tela para tentar de novo
    let r;try{r=await sb.rpc('link_atendimento',{tok:TOK,p_paciente:x.paciente_id,p_data:x.data,p_valor:v,p_forma:x.forma||'pix',p_local:null,p_pago:true,p_chave:x.chave||novaChave()})}catch(e){r={error:e}}
    if(r.error){erro++;console.warn('[rs] agenda',r.error)}else{feitos++;x.feito=true;ck.checked=false;ck.disabled=true;const li=ck.closest('label');if(li)li.hidden=true}}
  b.disabled=false;
  if(!erro){$('ag-arq').value='';$('ag-prev').innerHTML='';b.hidden=true;AGE=[]}
  avisa(`${feitos} atendimento${feitos===1?'':'s'} salvo${feitos===1?'':'s'}`+(erro?`; ${erro} sem valor ou com erro: ficaram na lista, confira e toque de novo (o que já entrou não duplica).`:'.'),!!erro);await carrega()};
if(window.ColarPedido)ColarPedido.ligar({$,esc,avisa,D:()=>D,sb,grava,getTok:()=>TOK||'',recarrega:()=>carrega()}); // Lote 3: Colar pedido do WhatsApp (app/colar-pedido.js)
$('imp-arq').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();$('imp-txt').value=t;impPrevia(t)};
$('b-imp').onclick=async()=>{if(!IMP||!IMP.ok.length)return;const b=$('b-imp');b.disabled=true;let feitos=0,erro=0;const motivos=new Set();
  for(const p of IMP.ok){b.textContent=`Importando ${feitos+erro+1} de ${IMP.ok.length}...`;
    const r=await sb.rpc('link_paciente',{tok:TOK,p_nome:p.nome,p_cpf:p.cpf,p_cpf_pagador:p.cpf_pagador,p_telefone:p.telefone,p_email:p.email});
    if(r.error){erro++;const m=r.error.message||'';motivos.add(/nome incompleto/.test(m)?'nome sem sobrenome':/conta so para consulta/.test(m)?'conta só para consulta (plano vencido)':'falha ao salvar')}else feitos++}
  b.disabled=false;
  // 21/12/2026: com erro, o texto colado NÃO é apagado (antes sumia e o que falhou se perdia); sem erro, limpa como antes
  if(!erro){$('imp-txt').value='';$('imp-arq').value='';$('imp-prev').textContent='';b.hidden=true;IMP=null}
  const t0=$('imp-txt').value;await carrega();if(erro){$('imp-txt').value=t0;impPrevia(t0)}
  avisa(`${feitos} paciente${feitos===1?'':'s'} importado${feitos===1?'':'s'} ou atualizado${feitos===1?'':'s'}.`+(erro?` ${erro} não foram (${[...motivos].join('; ')}). O texto continua na caixa para você corrigir e tentar de novo.`:''),!!erro)};

// ---------- Indicação (revisão item 19, supabase/019) ----------
async function indTela(){const r=await sb.rpc('minha_indicacao',{tok:TOK});if(r.error||!r.data){$('aj-ind').hidden=true;return}const x=r.data;
  const link=new URL('venda.html?ind='+x.codigo,location.href).href;
  $('ind-cod').textContent=x.codigo;$('aj-ind').hidden=false;
  $('ind-num').textContent=x.indicadas?`${x.indicadas} colega${x.indicadas>1?'s':''} usou seu código · ${x.pagaram} já assinou`+(x.meses_bonus?` · ${x.meses_bonus} mês grátis guardado`:''):'';
  $('ind-zap').href='https://wa.me/?text='+encodeURIComponent(`Uso o Lado a Lado Saúde para os recibos do Receita Saúde e o Carnê-Leão, tudo pelo WhatsApp. Com o meu código ${x.codigo} você ganha 30 dias de teste a mais, além dos 7 grátis: ${link}`)}

// ---------- Modo Empresa, 1ª parte (revisão item 34, supabase/020, regras.js empresaMes) ----------
const cnpjFmt=c=>c?c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5'):'';
function empTela(){const tem=!!(EX&&EX.cnpj);$('i-emp').hidden=!tem;
  if(EX){$('emp-c').value=cnpjFmt(EX.cnpj||'');$('emp-d').value=EX.cnpj_desde||''}
  if(!tem)return;$('emp-cnpj').textContent='CNPJ '+cnpjFmt(EX.cnpj);
  nfStatus();
  if(!$('emp-mes').value)$('emp-mes').value=new Date().toLocaleDateString('sv').slice(0,7);
  const e=empresaMes(D.atendimentos||[],$('emp-mes').value,EX.cnpj_desde,EX.empresa_hist||[]),it=([a,b])=>`<div class="item"><div>${a}</div><div class="num">${b}</div></div>`;
  // Reunião o contador consultor 31/10 (item 49): "ninguém entende nada disso": em cima só o que ela paga e recebe; o resto em "Ver mais"
  const P=e&&e.Pfr!=null?e.Pfr:e&&e.P;
  $('emp-num').innerHTML=!e?'<div class="sub">Esse mês é de antes da abertura do CNPJ.</div>':[
    [`Imposto da empresa (DAS), vence ${dBR(e.venc)}`,brl(e.das)],[`Seu pró-labore${e.Pfr!=null?' (o que mantém o Fator R)':''}`,brl(P)],[`INSS do pró-labore, vence ${dBR(e.venc)}`,brl(e.inss)]].map(it).join('');
  $('emp-fr').innerHTML=!e?'':[['Recebido no mês',brl(e.R)],[`Receita dos últimos 12 meses (RBT12, ${e.rbtFonte==='contador'?'do seu contador':'estimada pelo app'})`,brl(e.rbt)],
    [`Alíquota efetiva do DAS`,(e.ef*100).toFixed(2).replace('.',',')+'%'],
    ...(e.fatorR!=null?[[`Fator R (folha ÷ receita, 12 meses)`,`${(e.fatorR*100).toFixed(1).replace('.',',')}% · Anexo ${e.anexo}`]]:[]),
    ['IR do pró-labore',brl(e.ir)],['Você recebe de pró-labore',brl(e.liquido)]].map(it).join('')
    +(e.fatorR!=null&&e.anexo==='V'?`<div class="sub">⚠️ Abaixo de 28%: o DAS sobe (Anexo V). Ajustar o pró-labore deste mês para <b>${brl(e.Pfr)}</b> leva o Fator R a 28% <b>a partir do mês seguinte</b> (o Fator R deste mês já é definido pelos 12 meses anteriores; de 2027 em diante a janela sai um mês mais cedo). Confirme com o seu contador.</div>`:'')
    +(e.fatorR==null?'<div class="sub">Para o Fator R de verdade, cole abaixo a receita e a folha dos últimos 12 meses do sistema do seu contador.</div>':'')
    +(e.primeiroAno?'<div class="sub">Primeiro ano da empresa: a faixa do Simples é proporcional aos meses de atividade.</div>':'');
  $('emp-nfse').value=EX.nfse_acesso||'';$('emp-cert').value=EX.cert_validade||'';$('l-emp-cert').hidden=$('emp-nfse').value!=='a1';
  if($('emp-simples'))$('emp-simples').textContent=EX.simples_codigo_em?`A Lado a Lado Saúde confirmou o código em ${dBR(EX.simples_codigo_em)}.`:'A Lado a Lado Saúde ainda não tem o seu código.'}
$('emp-nfse').onchange=()=>{$('l-emp-cert').hidden=$('emp-nfse').value!=='a1'};
$('b-emp-acesso').onclick=async()=>{const h=$('emp-hist').value.trim()?empHist($('emp-hist').value):null;
  if($('emp-hist').value.trim()&&!h.length){avisa('Não achei meses na planilha. Use: competência; receita; folha (ex.: 09/2026;9.000,00;2.600,00).',true);return}
  if($('emp-nfse').value==='a1'&&!$('emp-cert').value){avisa('Informe a validade do certificado A1.',true);return}
  const r=await sb.rpc('link_empresa_acesso',{tok:TOK,p_nfse:$('emp-nfse').value||null,p_cert:$('emp-cert').value||null,p_hist:h});
  if(r.error){avisa('Não consegui salvar. Confira a planilha e a validade.',true);return}
  if(h)EX.empresa_hist=h;EX.nfse_acesso=$('emp-nfse').value||null;EX.cert_validade=$('emp-cert').value||null;$('emp-hist').value='';empTela();avisa(h?`Salvo: ${h.length} meses do seu contador.`:'Salvo.')};
$('emp-mes').onchange=empTela;
$('b-emp').onclick=async()=>{const r=await sb.rpc('link_empresa',{tok:TOK,p_cnpj:$('emp-c').value,p_desde:$('emp-d').value||null});
  if(r.error){avisa(/cnpj/.test(r.error.message)?'CNPJ inválido. Confira os números.':'Confira a data de abertura.',true);return}
  EX.cnpj=r.data.cnpj;EX.cnpj_desde=r.data.cnpj_desde||null;empTela();avisa(EX.cnpj?'CNPJ salvo. O Início passa a mostrar o resumo com CNPJ.':'CNPJ retirado.')};
function baixaCsv(nome,dados){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([dados],{type:'text/csv'}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
// Pedido de nota fiscal (supabase/060, mesmo molde do recibo): prazo de 24 h; o andamento aparece aqui, com os números das notas quando confirmadas
$('b-emp-pedir-nota').onclick=async()=>{const b=$('b-emp-pedir-nota');b.disabled=true;
  const r=await sb.rpc('link_pedir_nota',{tok:TOK,p_obs:'Pedido pelo app: pedir a nota fiscal do mês '+($('emp-mes').value||''),p_origem:'app'});b.disabled=false;
  if(r.error){const m=String(r.error.message||'');avisa(/cnpj/.test(m)?'Informe o CNPJ da empresa antes de pedir a nota.':/conta so para consulta|somente leitura/i.test(m)?'A sua conta está só para consulta. Regularize o plano em Ajuda > Seu plano para pedir a nota.':/procuracao/i.test(m)?'A procuração desta conta ainda não foi confirmada pela Lado a Lado Saúde. Fale com a equipe para concluir.':'Não consegui registrar o pedido. Tente de novo.',true);return}
  avisa('Pedido registrado. Você recebe a nota, ou o motivo de não termos conseguido, em até 1 dia útil.');nfStatus()};
async function nfStatus(){const el=$('nf-st');if(!el)return;try{const r=await sb.rpc('link_status_nota',{tok:TOK}),x=r.error?null:r.data;if(!x){el.hidden=true;return}
  const f=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const T={novo:'Pedido de nota recebido',conversando:'Pedido de nota em andamento',emitindo:'Emitindo a sua nota',feito:'Nota entregue',nao_consegui:'Ainda não conseguimos emitir',desistiu:'Pedido de nota cancelado'};
  const L=x.ultimo_lote,ult=L?` Última confirmação: ${L.linhas} nota(s) de ${L.mes.split('-').reverse().join('/')} (números: ${(L.notas||[]).slice(0,5).join(', ')}${(L.notas||[]).length>5?'…':''}).`:'';
  el.textContent=(x.situacao?(T[x.situacao]||'Pedido de nota')+': '+(x.situacao==='nao_consegui'?'motivo: '+(x.motivo||'—'):x.situacao==='feito'?'entregue em '+f(x.entregue_em||x.criado_em):x.situacao==='desistiu'?'':'entrega em até 1 dia útil (até '+f(x.prazo_ate)+')')+'.':'')+ult;
  el.hidden=false}catch(e){el.hidden=true}}
$('b-emp-notas').onclick=async()=>{const r=await exporta('link_exportar');if(r.error){avisa(msgExporta(r,'Não consegui juntar os dados. Tente de novo.'),true);return}
  const m=$('emp-mes').value,l=notasMes(r.data,m,EX.ocupacao);
  baixaCsv(`notas-${m}.csv`,csv(['Data do pagamento','Tomador (quem pagou)','CPF do tomador','CPF do paciente','Valor','Item da LC 116','Código de tributação nacional (cTribNac)','NBS','Descrição'],l.map(x=>[dBR(x.data),x.tomador,x.cpf,x.paciente_cpf,+x.valor,x.servico,x.trib,x.nbs,x.descricao])))};
$('b-emp-dmed').onclick=async()=>{const r=await exporta('link_exportar');if(r.error){avisa(msgExporta(r,'Não consegui juntar os dados. Tente de novo.'),true);return}
  const a=+$('emp-mes').value.slice(0,4),l=dmedAno(r.data,a,EX.cnpj_desde);
  baixaCsv(`dmed-${a}.csv`,csv(['CPF do responsável (quem pagou)','Paciente','CPF do paciente','Total pago no ano'],l.map(x=>[x.responsavel_cpf,x.paciente,x.paciente_cpf,x.valor])))};

// Travas gerais dos formulários (14/11): data não pode ser futura (a Receita barra) e envio duplo (dois toques seguidos) não grava duas vezes
(()=>{const hojeISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  ['data','d-data'].forEach(id=>{const e=$(id);if(e)e.max=hojeISO()});
  const guarda=(fid,did)=>{const f=$(fid);if(!f||!f.onsubmit)return;const h=f.onsubmit;
    f.onsubmit=async e=>{
      if(f.dataset.enviando==='1'){e.preventDefault();return}
      const d=$(did);if(d&&d.value&&d.value>hojeISO()){e.preventDefault();avisa('Essa data ainda não chegou. Use hoje ou uma data passada.',true);return}
      f.dataset.enviando='1';const bs=[...f.querySelectorAll('button[type=submit],button:not([type])')];bs.forEach(b=>b.disabled=true);
      try{return await h(e)}finally{f.dataset.enviando='';bs.forEach(b=>b.disabled=false)}}};
  guarda('f-at','data');guarda('f-desp','d-data')})();

// Valor em reais: aceita só números, vírgula e ponto (14/11)
['valor','d-valor'].forEach(id=>{const e=$(id);if(e)e.addEventListener('input',()=>{const v=e.value.replace(/[^\d.,]/g,'');if(v!==e.value)e.value=v})});
$('data').addEventListener('input',diasAutoTela);$('data').addEventListener('change',diasAutoTela);['dias-s','data','pac-n','valor'].forEach(id=>{const e=$(id);if(e)e.addEventListener('input',diasPrevTela)});

$('pos-outro').onclick=()=>{$('pos').hidden=true;const f=$('pac');if(f){f.scrollIntoView({behavior:'smooth',block:'center'});f.focus()}};   // 17/12: continuar lançando, sem ser levada ao pedido
$('pos-pedir').onclick=()=>{$('pos').hidden=true;if(EXST==='ok'&&PROC_ST!==null&&PROC_ST!=='aprovada'){const b=document.querySelector('nav button[data-t=t-ini]');if(b)b.click();setTimeout(()=>{const e=$('i-proc');if(e&&!e.hidden)e.scrollIntoView({behavior:'smooth',block:'start'})},200);return}LANCADOS.length=0;const b=document.querySelector('nav button[data-t=t-ini]');if(b)b.click();setTimeout(()=>$('i-pendcard').scrollIntoView({behavior:'smooth',block:'start'}),200)}; // 17/12: leva à lista para a pessoa MARCAR o que pedir (não pede tudo de uma vez)
$('pos-ver').onclick=()=>{$('pos').hidden=true;document.querySelector('nav button[data-t=t-ini]').click();setTimeout(()=>$('i-pendcard').scrollIntoView({behavior:'smooth'}),150)};
$('pos-fecha').onclick=()=>{$('pos').hidden=true};

// Andamento do pedido de recibo (SLA de no máximo 24 h, supabase/039); sem a função no banco, o cartão simplesmente não aparece
async function recStatus(){try{const r=await sb.rpc('link_status_recibo',{tok:TOK});const x=r.error?null:r.data;if(!x){$('rec-st').hidden=true;return}
  const f=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const T={novo:'Pedido de recibo recebido',conversando:'Pedido de recibo em andamento',emitindo:'Emitindo o seu recibo',feito:'Recibo entregue',nao_consegui:'Ainda não conseguimos emitir',desistiu:'Pedido cancelado'};
  $('rec-t').textContent=T[x.situacao]||'Pedido de recibo';
  $('rec-d').textContent=(x.legenda&&x.situacao!=='desistiu'?x.legenda+'. ':'')+(x.situacao==='feito'?(x.legenda?'':'Entregue em '+f(x.entregue_em||x.criado_em)+'.'):x.situacao==='nao_consegui'?'Motivo: '+(x.motivo||'—'):x.situacao==='desistiu'?'':'Entrega em até 1 dia útil (até '+f(x.prazo_ate)+').'); // legenda com a referência: supabase/113
  $('rec-st').hidden=false}catch(e){console.warn('[rs] lancar.js:1004',e)}}

// ===== 15/11 (supabase/041): serviços à parte e questionário do profissional =====
const SERVICOS=[['ir','Imposto de Renda (sob consulta)','Sob consulta pelo WhatsApp: depende de contador habilitado no CRC e de confirmação prévia. R$ 197 por declaração, uma vez por ano. A declaração completa é feita pelo contador parceiro com CRC; casos com várias fontes de renda ou CNPJ têm valor combinado após a análise.'],
  ['cnpj_avulso','Abertura de CNPJ (avulsa) (sob consulta)','Sob consulta pelo WhatsApp: depende de contador habilitado no CRC e de confirmação prévia. R$ 297, mais as taxas públicas. Enquadramento no Simples, Junta Comercial e Receita, prefeitura, conselho e orientação do certificado. Termina com o CNPJ aberto e os documentos entregues.'],
  ['cnpj_plano12','Abertura de CNPJ com o plano Empresa de 12 meses (sob consulta)','Sob consulta pelo WhatsApp: depende de contador habilitado no CRC e de confirmação prévia. Sem custo de serviço (só as taxas públicas) para quem contrata a rotina mensal da empresa por 12 meses.'],
  ['redes_base','Presença nas redes: Base','R$ 197 por mês. Instagram, 8 carrosséis por mês da sua especialidade, ajuste do perfil, calendário e revisão mensal. Sem fidelidade, sem promessa de seguidores, pacientes ou faturamento.'],
  ['redes_completa','Presença nas redes: Completa','R$ 347 por mês. Instagram e LinkedIn (ou Facebook), 12 carrosséis e 4 roteiros de stories por mês, perfil, calendário, revisão mensal e trimestral. Sem fidelidade e sem promessa de resultado.'],
  ['apoio_diag','Consultoria de apoio: Diagnóstico','R$ 297, uma vez. Questionário, conversa de 30 a 40 minutos e Raio-X do profissional com a Matriz GUT. Se depois do Raio-X você achar que não valeu, devolvemos.'],
  ['apoio_plano','Consultoria de apoio: Plano de ação','R$ 397, uma vez. 2 ou 3 prioridades com passos, responsável e prazo (roteiro de 60 dias).'],
  ['apoio_pacote','Consultoria de apoio: Pacote Diagnóstico + Plano','R$ 597, uma vez (economiza R$ 97).'],
  ['apoio_acomp','Consultoria de apoio: Acompanhamento mensal','R$ 147 por mês. 30 minutos por mês com os números do app, 3 decisões e 1 meta. Mensal livre.']];
const QUEST=[['Sobre você',[['q1','Nome, profissão e número no conselho (CRP, CREFITO, CRN etc.)'],['q2','Há quanto tempo você atende? Em que formas você trabalha hoje e quanto de cada uma?'],['q3','Quantos atendimentos você faz por semana, em média?']]],
 ['Para quem você atende',[['q4','Quem é o paciente que você mais atende (idade, queixa, convênio ou particular)?'],['q5','Com qual tipo de paciente você gosta de trabalhar? E com qual não quer?']]],
 ['Como os pacientes chegam',[['q6','Como os pacientes chegam até você hoje (indicação, médicos, clínica, redes, Google)?'],['q7','Você divulga o seu trabalho? Onde (Instagram, Facebook, LinkedIn, Google, nenhum)? Coloque o @ ou o link.']]],
 ['Relacionamento e parcerias',[['q8','Como você mantém contato com quem já atendeu (retorno, lembrete, WhatsApp)?'],['q9','O que seus pacientes mais elogiam em você (sem citar nomes)?'],['q10','Com quem você trabalha (médicos que indicam, clínicas, outros profissionais)?'],['q11','Existe alguma parceria que você gostaria de ter?']]],
 ['Tempo e recursos',[['q12','Como é a sua semana? O que toma mais tempo além do atendimento (agenda, recibos, cobrança, burocracia)?'],['q13','O que você gostaria de parar de fazer?'],['q14','O que você tem hoje: espaço (se tiver), equipamentos, equipe, ferramentas, formação extra?']]],
 ['Custos e receitas (números, sem dado de paciente)',[['q15','Quanto você recebe por mês, em média (faixa)? Quanto gasta com o seu trabalho (aluguel, materiais, deslocamento, cursos)?'],['q16','Como você cobra: sessão avulsa, pacote, convênio, plano mensal? Quanto cobra por sessão?'],['q17','Tem muito paciente que paga atrasado ou falta? Quantos por mês?']]],
 ['O seu diferencial',[['q18','Em uma frase, o que você faz de diferente de outros profissionais da sua área?'],['q19','Que título, especialização ou diferencial você pode comprovar?']]],
 ['Objetivos',[['q20','Onde você quer estar em 12 meses (mais pacientes, mais renda, menos burocracia, ter o próprio espaço, virar empresa, organizar o que já tem)?'],['q21','O que mais incomoda hoje na sua atuação?'],['q22','O que você já tentou e não funcionou?']]],
 ['Presença nas redes e combinados',[['q23','O que você quer ou não quer mostrar (rosto, local de atendimento, valores)?'],['q24','Há assuntos que o seu conselho proíbe ou limita que você já conhece?'],['q25','Quanto tempo por semana você consegue dedicar às respostas e às aprovações? Qual o melhor dia e horário?']]]];
function servTela(){const L=$('serv-lista');if(!L||L.dataset.ok)return;L.dataset.ok='1';
  L.innerHTML=SERVICOS.map(([c,t,d])=>`<div class="item"><div><b>${esc(t)}</b><div class="sub">${esc(d)}</div><div class="sub" data-sv-st="${c}"></div></div><div><button class="small" type="button" data-serv="${c}">${['ir','cnpj_avulso','cnpj_plano12'].includes(c)?'Solicitar pelo WhatsApp':'Quero contratar'}</button></div></div>`).join('')}
document.addEventListener('click',async e=>{const c=e.target.dataset&&e.target.dataset.serv;if(!c)return;
  if(!$('serv-aceite').checked){$('serv-msg').textContent='Marque a caixa de aceite antes de contratar.';return}
  const r=await sb.rpc('link_contratar_servico',{tok:TOK,p_servico:c,p_obs:'Pedido pelo app',p_aceite:true});
  if(r.error){console.warn('[rs] lancar.js:servico',r.error);$('serv-msg').textContent='Não consegui registrar agora. Tente de novo em instantes ou escreva *suporte* no WhatsApp.';return}
  const st=document.querySelector(`[data-sv-st="${c}"]`);if(st)st.textContent='Pedido registrado ✅ A Lado a Lado Saúde chama você no WhatsApp para combinar os próximos passos.';
  $('serv-msg').textContent='Pedido registrado. Você não paga nada agora: se o serviço depender do contador parceiro, o atendimento fica sob consulta: a equipe fala com você no WhatsApp; combinamos escopo e valor por escrito antes de começar.'});
async function questTela(){const box=$('q-campos');if(!box||box.dataset.ok)return;box.dataset.ok='1';
  box.innerHTML=QUEST.map(([t,qs])=>`<h3 style="margin:8px 0 0">${esc(t)}</h3>`+qs.map(([id,p])=>`<label>${esc(p)}<textarea id="${id}" rows="2" maxlength="1500"></textarea></label>`).join('')).join('');
  try{const r=await sb.rpc('link_questionario_ler',{tok:TOK});const x=r.error?null:r.data;if(x&&x.respostas){for(const [k,v] of Object.entries(x.respostas)){const el=$(k);if(el)el.value=v}
    if(x.concluido_em)$('q-msg').textContent='Respostas enviadas em '+new Date(x.concluido_em).toLocaleDateString('pt-BR')+'. Você pode atualizar quando quiser.'}}catch(e){console.warn('[rs] lancar.js:1036',e)}}
async function questSalva(concluir){const o={};QUEST.forEach(([,qs])=>qs.forEach(([id])=>{const v=($(id)||{}).value||'';if(v.trim())o[id]=v.trim()}));
  if(concluir&&Object.keys(o).length<8){$('q-msg').textContent='Responda pelo menos 8 perguntas para enviar (as outras podem ficar em branco).';return}
  const r=await sb.rpc('link_questionario_salvar',{tok:TOK,p_respostas:o,p_concluir:concluir});
  $('q-msg').textContent=r.error?(console.warn('[rs] lancar.js:questionario',r.error),'Não consegui salvar agora. Tente de novo em instantes.'):(concluir?'Enviado ✅ Montamos o seu Raio-X a partir das suas respostas e chamamos você para a conversa. Obrigado pelo retorno.':'Salvo. Você continua de onde parou.')}
document.addEventListener('input',e=>{if(!(e.target.closest&&e.target.closest('#q-campos')))return;const n=QUEST.reduce((s,[,qs])=>s+qs.filter(([id])=>(($(id)||{}).value||'').trim()).length,0);$('q-prog').textContent='Respondidas: '+n+' de 25. Para enviar, responda pelo menos 8.'});
$('aj-serv')&&$('aj-serv').addEventListener('toggle',servTela);$('aj-q')&&$('aj-q').addEventListener('toggle',questTela);
$('q-salva')&&($('q-salva').onclick=()=>questSalva(false));$('q-envia')&&($('q-envia').onclick=()=>questSalva(true));

// ===== Cancelamento do plano (regra de 15/11): prévia do reembolso do anual e pedido pela equipe =====
async function cancTela(){const prev=$('canc-prev');if(!prev||prev.dataset.ok)return;prev.dataset.ok='1';
  try{const r=await sb.rpc('minha_cobranca',{tok:TOK});const c=r.error?null:r.data;
    if(!c||!c.plano){prev.textContent='Você ainda não tem plano contratado: nada a cancelar além do teste.';return}
    if(c.ciclo!=='anual'){prev.textContent='Plano mensal: ao cancelar, nada mais é cobrado.';return}
    const pl=(c.planos||[]).find(x=>x.codigo===c.plano),mensal=pl?+pl.mensal:0,pago=mensal*10;
    const ini=c.cobranca&&c.cobranca.vencimento?new Date(c.cobranca.vencimento):null,dias=ini?Math.max(0,Math.floor((Date.now()-ini)/864e5)):null;
    if(!mensal||dias==null){prev.textContent='Plano anual: a equipe calcula o seu reembolso e confirma por escrito.';return}
    const x=reembolsoAnual({valorMensal:mensal,valorPago:pago,diasDesdeContratacao:dias});
    prev.textContent=x.erro?'A equipe calcula o seu reembolso e confirma por escrito.':(x.tipo==='arrependimento'?`Você está nos 7 primeiros dias: devolução integral de ${brlF(x.devolver)}.`:`Estimativa: pago ${brlF(x.pago)}, meses usados ao preço cheio ${brlF(x.usado)} (${x.mesesUsados}), a devolver ${brlF(x.devolver)}. A equipe confirma o valor por escrito.`)}catch(e){prev.textContent='A equipe calcula o seu reembolso e confirma por escrito.'}}
const brlF=v=>(+v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
$('aj-canc')&&$('aj-canc').addEventListener('toggle',cancTela);
$('canc-pede')&&($('canc-pede').onclick=async()=>{const m=($('canc-motivo').value||'').trim();
  const r=await sb.rpc('link_suporte',{tok:TOK,p_texto:'[Cancelamento do plano] '+(m||'sem motivo informado')+' | '+($('canc-prev').textContent||'')});
  $('canc-msg').textContent=r.error?(console.warn('[rs] lancar.js:cancelamento',r.error),'Não consegui enviar agora. Tente de novo ou escreva *suporte* no WhatsApp.'):'Pedido recebido ✅ A equipe confirma o cancelamento e o valor a devolver por escrito, em até 1 dia útil.'});

// ===== Cadastro em 2 passos (auditoria 16/11): "como você atua" vira cartão no Início, depois da conta criada =====
async function atuaTela(){const c=$('i-atua');if(!c)return;let dispensa=false;try{dispensa=localStorage.getItem('rs-atua-depois')==='1'}catch(e){}
  if(dispensa){c.hidden=true;return}
  try{const r=await sb.rpc('minha_conta',{tok:TOK});const x=r.error?null:r.data;
    // só aparece se o banco já tem a coluna e a profissional ainda não respondeu (formas vazias)
    const d=await sb.rpc('link_formas_atuacao',{tok:TOK});const dd=d.error?null:d.data;
    c.hidden=!(x&&x.cadastrada)||!dd||(dd.formas&&dd.formas.length>0)}catch(e){c.hidden=true}}
$('a-depois')&&($('a-depois').onclick=()=>{try{localStorage.setItem('rs-atua-depois','1')}catch(e){}$('i-atua').hidden=true});
$('a-salva')&&($('a-salva').onclick=async()=>{const f=[...document.querySelectorAll('.a-forma:checked')].map(x=>x.value);
  if(!f.length){$('a-msg').textContent='Marque pelo menos uma forma ou toque em Depois.';return}
  const args={p_formas:f,p_vinculo:$('a-vinculo').value===''?null:$('a-vinculo').value==='sim',p_cnpj:$('a-cnpj').value||null,p_origem:null};
  const r=TOK?await sb.rpc('link_salvar_perfil_atuacao',{tok:TOK,...args}):await sb.rpc('salvar_perfil_atuacao',args);   // 13/12/2026 (Lote 12): no modo link+PIN (sem login por e-mail) a função de login recusava
  if(r.error){console.warn('[rs] lancar.js:perfil',r.error);$('a-msg').textContent='Não consegui salvar agora. Tente de novo em instantes.';return}
  $('a-msg').textContent='Salvo ✅ Obrigado.';setTimeout(()=>{$('i-atua').hidden=true},900)});
setTimeout(atuaTela,1200);

// ===== Pausa do plano (Parte 5, cap. 6; supabase/045): até 60 dias, sem cobrança, uma por 12 meses =====
async function pausaTela(){const m=$('pausa-msg');if(!m)return;
  try{const r=await sb.rpc('minha_conta',{tok:TOK});const c=r.error?null:r.data;const p=c&&c.situacao==='pausada';
    $('pausa-pede').hidden=!!p||!(c&&c.situacao==='ativa');$('pausa-volta').hidden=!p;
    if(p)m.textContent='Seu plano está pausado. Ao fim da pausa (até 60 dias) o suporte retoma a conta e a cobrança junto com você; antes disso, peça a retomada.'}catch(e){console.warn('[rs] lancar.js:1080',e)}}
$('aj-pausa')&&$('aj-pausa').addEventListener('toggle',pausaTela);
// 12/12/2026 (Sublote 6B, decisão provisória do agy): a pausa NÃO é mais automática. O banco pausava a conta, mas a cobrança no Asaas continuava correndo (cliente pausado seria cobrado). Até a pausa real na API do Asaas existir, o pedido vai para o SUPORTE, que pausa a conta e a cobrança juntas.
$('pausa-pede')&&($('pausa-pede').onclick=async()=>{if(!confirm('Pedir a pausa do plano ao suporte? Ele pausa a sua conta e a cobrança juntas e responde no WhatsApp. Nada é apagado.'))return;
  const r=await sb.rpc('link_suporte',{tok:TOK||'',p_texto:'[Pausa do plano] Pedido de pausa assistida (até 60 dias). Pausar a conta E a cobrança no Asaas juntas.'});
  $('pausa-msg').textContent=r.error?'Não consegui enviar o pedido agora. Mande *suporte* no WhatsApp (27) 99525-3255 e peça a pausa do plano.':'Pedido enviado ✅ O suporte pausa a conta e a cobrança juntas e te responde no WhatsApp.'});
// 13/12/2026 (Lote 10A/10B): a retomada também é ASSISTIDA (o banco recusa autoatendimento, 220): o pedido vai ao suporte, que retoma a conta e a cobrança do Asaas juntas.
$('pausa-volta')&&($('pausa-volta').onclick=async()=>{const r=await sb.rpc('link_suporte',{tok:TOK||'',p_texto:'[Retomada do plano] Pedido de retomada assistida. Retomar a conta E a cobrança no Asaas juntas.'});
  $('pausa-msg').textContent=r.error?'Não consegui enviar o pedido agora. Mande *suporte* no WhatsApp (27) 99525-3255 e peça a retomada do plano.':'Pedido enviado ✅ O suporte retoma a conta e a cobrança juntas e te responde no WhatsApp.'});

// 06/12 (Fernanda, iPhone, pedido real de recibo): dinheiro sem vírgula/centavos e impossibilidade de somar mais de um dia de sessão.
// Dinheiro: ao digitar só entram dígitos e UMA vírgula (2 casas); ao sair do campo completa "920" -> "920,00" (milhar com ponto). Leitura continua por Dinheiro.centavosDeDigitado. Cola "R$ 1.250,50" ou "920.5" também entra certo.
function limpaDigita(v){v=String(v||'').replace(/[^\d.,]/g,'');
  if(v.includes(',')){const k=v.indexOf(','),a=v.slice(0,k),b=v.slice(k+1).replace(/[.,]/g,'').slice(0,2);return a.slice(0,13)+','+b}
  return v.slice(0,13)}
// ao sair do campo (e ao salvar): "." decimal vira vírgula, milhar sai, completa os centavos
function limpaDin(v){v=String(v||'').replace(/[^\d.,]/g,'');
  if(v.includes(',')){v=v.replace(/\./g,'');const p=v.split(',');v=p[0].slice(0,9)+','+p.slice(1).join('').slice(0,2)}
  else if(/^\d+\.\d{1,2}$/.test(v))v=v.replace('.',',');
  else v=v.replace(/\./g,'').slice(0,9);
  return v}
function fmtDin(v){v=limpaDin(v);if(!v||v===',')return '';try{const c=Dinheiro.centavosDeDigitado(v.endsWith(',')?v.slice(0,-1):v),r=Math.floor(c/100),f=String(c%100).padStart(2,'0');return String(r).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+f}catch(e){return v}}
// 27/12/2026 (pedido do dono): digitando, os números entram da direita para a esquerda e a vírgula e o ponto aparecem sozinhos (180 -> 1,80; 18000 -> 180,00). Colar "920,00" ou "920" segue a regra antiga (completa ao sair do campo).
document.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-din]')&&!t.dataset.fmt){const n=(e.inputType&&/paste|drop/i.test(e.inputType))?limpaDigita(t.value):Dinheiro.mascaraDigitada(t.value);if(n!==t.value)t.value=n}},true);
document.addEventListener('focusout',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-din]')){const n=fmtDin(t.value);if(n!==t.value){t.value=n;t.dataset.fmt='1';t.dispatchEvent(new Event('input',{bubbles:true}));delete t.dataset.fmt}}},true);
// (27/12/2026: com a máscara o ponto de milhar fica; não se tira mais ao voltar ao campo)
// salvar com Enter (sem sair do campo): completa os valores antes de qualquer leitura
document.addEventListener('submit',e=>{e.target.querySelectorAll&&e.target.querySelectorAll('input[data-din]').forEach(t=>{const n=fmtDin(t.value);if(n!==t.value)t.value=n});
  if(e.target.id==='f-at'){const v=$('dia-add').value,pg=$('data').value;if(v&&pg&&v!==pg&&v<pg){const r=diasSessoes($('dias-s').value,pg);if(r.ok&&!r.lista.includes(v)&&confirm('Você escolheu o dia '+dBR(v)+' mas não tocou em "+ Somar dia". Somar esse dia ao recibo?'))$('dia-mais').click()}}},true);
// Dias: botão "+ Somar dia" e chips com ✕ para tirar (o texto do campo continua sendo a fonte; a lógica de diasSessoes não mudou)
const diaDM=iso=>`${+iso.slice(8,10)}/${+iso.slice(5,7)}`;
function diasChips(){const b=$('dia-chips');if(!b)return;const r=diasSessoes($('dias-s').value,$('data').value);
  b.innerHTML=r.ok&&r.lista.length?r.lista.map(i=>`<button type="button" class="small" data-rm="${i}" style="min-width:48px;min-height:44px" aria-label="Tirar o dia ${dBR(i)}">${diaDM(i)} ✕</button>`).join(''):''}
function diasGrava(lista){diasAuto='';$('dias-s').value=lista.map(diaDM).join(', ');diasPrevTela()}
$('dia-mais').onclick=()=>{const v=$('dia-add').value,pg=$('data').value;
  if(!pg){avisa('Escolha antes a data do pagamento.',true);return}
  if(!v){avisa('Escolha a data da sessão e toque em "+ Somar dia".',true);return}
  if(v>pg){avisa('Esse dia é depois do pagamento. Confira a data.',true);return}
  const r=diasSessoes($('dias-s').value,pg);if(!r.ok){avisa(r.msg,true);return}
  const lista=[...new Set([...r.lista,v])].sort();
  const conf=diasSessoes(lista.map(diaDM).join(', '),pg);
  if(!conf.ok||!conf.lista.includes(v)){avisa('Só dá para somar sessões dos últimos 12 meses antes do pagamento.',true);return}
  diasGrava(lista);avisa('Dia somado: '+dBR(v)+'.')};
$('dia-chips').addEventListener('click',e=>{const x=e.target.closest('[data-rm]');if(!x)return;
  const r=diasSessoes($('dias-s').value,$('data').value);if(!r.ok)return;
  const lista=r.lista.filter(i=>i!==x.dataset.rm);
  if(!lista.length){$('dias-s').value='';diasAuto='';diasAutoTela();return}
  diasGrava(lista)});

$('x-dia')&&$('x-dia').addEventListener('input',e=>{e.target.value=so(e.target.value).slice(0,2)});
