// Entrada da profissional (projeto completo, parte 03): e-mail com link de acesso → cadastro com 7 dias de teste → oi no WhatsApp.
// O cadastro passa pela função cadastrar_profissional (supabase/010): CPF válido e único, conselho conferido depois pela equipe.
const sb = supabase.createClient(CONFIG.url, CONFIG.chave);
const ZAP = '5527995253255'; // WhatsApp da Assessoria (o mesmo de lancar.js)
const TERMOS = 'v1.8-2026-12-13'; // versão aceita, gravada na conta (texto de 13/12/2026 — Lote 13: endereço da sede, DPO, leads, pausa assistida; sem revisão de advogado, por decisão do Demerval em 09/12)
const $=id=>document.getElementById(id);
const so=s=>String(s||'').replace(/\D/g,'');
const telLimpo=t=>so(t).replace(/^55(?=\d{10,11}$)/,'');
// Travas ao digitar (14/11): CPF com máscara e conferência na hora, telefone com máscara
const mCpf=v=>{v=so(v).slice(0,11);return v.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2')};
const mTel=v=>{v=so(v).slice(0,11);return v.length>6?v.replace(/^(\d{2})(\d{4,5})(\d{4})$/,'($1) $2-$3').replace(/^(\d{2})(\d+)$/,'($1) $2'):v.replace(/^(\d{2})(\d+)$/,'($1) $2')};
document.addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('c-cpf'),t=document.getElementById('c-tel');
  if(c){c.addEventListener('input',()=>{c.value=mCpf(c.value);const n=so(c.value).length;c.classList.toggle('bad',n===11&&!cpfOk(c.value))});c.addEventListener('blur',()=>c.classList.toggle('bad',so(c.value).length>0&&!cpfOk(c.value)))}
  if(t)t.addEventListener('input',()=>{t.value=mTel(t.value)})});
function cpfOk(c){c=so(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;
  for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true}
function avisa(t,err){const a=$('aviso');a.textContent=t;a.className='msg'+(err?' err':'');a.hidden=false;clearTimeout(avisa.t);avisa.t=setTimeout(()=>a.hidden=true,7000)}
const mostra=id=>['e-email','e-cad','e-ok','e-equipe'].forEach(x=>$(x).hidden=x!==id);

// Erros do banco em português claro
const ERROS={'cpf invalido':'CPF inválido. Confira os números.','cpf ja cadastrado':'Esse CPF já tem conta. Entre com o e-mail usado no cadastro ou fale com a Lado a Lado Saúde pelo WhatsApp.',
  'conta ja cadastrada':'Esta conta já tem cadastro.','nome invalido':'Escreva o nome completo.','registro invalido':'Escreva o registro no conselho.',
  'whatsapp invalido':'WhatsApp inválido. Use o DDD e o número, ex.: 27 99999-9999.','precisa aceitar os termos':'Marque que leu e aceita como funciona.',
  'profissionais_telefone_unico':'Esse WhatsApp já está em outra conta. Entre com o e-mail usado no cadastro ou fale com a Lado a Lado Saúde pelo WhatsApp.'};
const traduz=m=>Object.entries(ERROS).find(([k])=>String(m).includes(k))?.[1]||'Não consegui criar a conta. Confira a internet e tente de novo.';

async function inicio(){
  const {data}=await sb.auth.getSession();
  if(!data.session){mostra('e-email');return}
  $('b-sair').hidden=false;
  const r=await sb.rpc('minha_conta',{tok:''});
  if(r.error||!r.data){avisa('Não consegui abrir sua conta. Confira a internet e tente de novo.',true);return}
  if(r.data.cadastrada){
    // Titular da frente Empresa que não ativou a autônoma vai para a área da empresa (só quando a frente está ligada no config.js)
    if(typeof CONFIG!=='undefined'&&CONFIG.empresa){try{const t=await sb.rpc('pj_sou_titular');if(t.data&&t.data.titular&&!t.data.autonoma_ativa){location.replace('empresa/cliente.html');return}}catch(e){console.warn('[rs] entrar.js:34',e)}}
    location.replace('lancar.html');return}
  const eq=await sb.rpc('e_equipe');
  const f2=await sb.rpc('falta_2fator');
  if(eq.data||f2.data===true){mostra('e-equipe');return}
  $('c-email').textContent=r.data.email||'';mostra('e-cad');
}

// 17/12: autopreenchimento do e-mail (o último usado neste aparelho) e botão para abrir a caixa de entrada do provedor certo
const lerEmail=()=>{try{return localStorage.getItem('rs_ultimo_email')||''}catch(e){return ''}};
if($('email')&&!$('email').value)$('email').value=lerEmail();
function provedorMail(em){let d=String(em||'').split('@')[1]||'';d=d.toLowerCase();
  if(/^(gmail|googlemail)\.com$/.test(d))return {n:'Gmail',u:'https://mail.google.com/'};
  if(/^(hotmail|outlook|live|msn)\./.test(d))return {n:'Outlook',u:'https://outlook.live.com/mail/'};
  if(/^yahoo\./.test(d))return {n:'Yahoo Mail',u:'https://mail.yahoo.com/'};
  if(/^(icloud|me|mac)\.com$/.test(d))return {n:'iCloud Mail',u:'https://www.icloud.com/mail'};
  return null}
$('e-email').onsubmit=async e=>{e.preventDefault();
  const r=await sb.auth.signInWithOtp({email:$('email').value.trim(),options:{emailRedirectTo:new URL('entrar.html',location.href).href,data:{origem:ORIGEM}}});
  const ok=$('email-ok');ok.hidden=false;ok.className='msg'+(r.error?' err':'');
  if(!r.error){try{localStorage.setItem('rs_ultimo_email',$('email').value.trim())}catch(x){console.warn('[rs] guardar e-mail',x)}}
  // Sem servidor de e-mail próprio o Supabase manda poucos e-mails por hora: o erro de limite vira orientação
  if(!r.error&&CONFIG.codigo){$('cod-box').hidden=false;$('cod').focus()}
  ok.textContent=!r.error?(CONFIG.codigo?'E-mail enviado. Digite o código de 6 números ou toque no link do e-mail (veja também o spam).':'Link enviado. Abra seu e-mail neste celular e toque no link (veja também o spam).')
    :/rate|limit|seconds/i.test(r.error.message)?'Muitos pedidos agora. Espere alguns minutos e tente de novo, ou fale com a Lado a Lado Saúde pelo WhatsApp.'
    :'Não consegui enviar o link. Confira o e-mail e tente de novo.';
  {const pv=r.error?null:provedorMail($('email').value);let a=$('abrir-mail');if(!a){a=document.createElement('a');a.id='abrir-mail';a.className='cta sec';a.rel='noopener';a.target='_blank';ok.after(a)}a.hidden=!pv;if(pv){a.href=pv.u;a.textContent='Abrir o meu '+pv.n}}
};

// Código do e-mail (Resend no domínio): serve quando o link abre em outro navegador, como o do app do Gmail
$('b-cod').onclick=async()=>{const t=so($('cod').value);if(t.length<6){avisa('Digite os 6 números do e-mail.',true);return}
  const r=await sb.auth.verifyOtp({email:$('email').value.trim(),token:t,type:'email'});
  if(r.error){avisa(/rate|limit|too many|429|seconds/i.test(String(r.error.message||'')+' '+(r.error.status||''))?'Muitas tentativas agora. Espere 5 minutos e digite o código de novo (não peça outro e-mail, o limite conta também os pedidos).':/expired|invalid/i.test(r.error.message)?'Código vencido ou errado. Peça um e-mail novo.':'Não consegui entrar. Confira a internet e tente de novo.',true);return}   // 13/12/2026: limite de tentativas do Supabase (429) tem aviso próprio, sem mandar pedir e-mail novo
  $('cod-box').hidden=true;$('email-ok').hidden=true;inicio()};

// Origem da visita (?o=ig|li|fb|zap...): guardada e gravada no cadastro (user_metadata.origem); sem SQL
const ORIGEM=(()=>{const q=(new URLSearchParams(location.search).get('o')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);
  try{if(q)localStorage.setItem('rs-o',q);return q||localStorage.getItem('rs-o')||''}catch(e){return q}})();
// Indicação (supabase/019): ?ind=CODIGO na venda ou no link da colega; guardado porque o e-mail de entrada volta sem ele
const IND=(()=>{const q=(new URLSearchParams(location.search).get('ind')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  try{if(q)localStorage.setItem('rs-ind',q);return q||localStorage.getItem('rs-ind')||''}catch(e){return q}})();
if(IND)$('c-ind').value=IND;
$('e-cad').onsubmit=async e=>{e.preventDefault();
  const nome=$('c-nome').value.trim().replace(/\s+/g,' '), cpf=so($('c-cpf').value), tel=telLimpo($('c-tel').value);
  if(nome.split(' ').length<2){avisa('Escreva o nome completo, como no CPF.',true);return}
  if(!cpfOk(cpf)){avisa(ERROS['cpf invalido'],true);return}
  if(!/^\d{10,11}$/.test(tel)){avisa(ERROS['whatsapp invalido'],true);return}
  if(!$('c-aceite').checked){avisa(ERROS['precisa aceitar os termos'],true);return}
  const r=await sb.rpc('cadastrar_profissional',{p_nome:nome,p_cpf:cpf,p_ocupacao:$('c-ocup').value,p_registro:$('c-reg').value,
    p_telefone:tel,p_cidade:$('c-cid').value,p_aceite:TERMOS});
  if(r.error){avisa(traduz(r.error.message),true);return}
  // 15/11 (supabase/040): ciclo do teste (7 dias em qualquer plano) e formas de atuação; sem a função no banco, segue com o padrão
  try{const ciclo=(document.querySelector('input[name="c-ciclo"]:checked')||{}).value||'mensal';await sb.rpc('definir_ciclo_teste',{p_ciclo:ciclo});
    await sb.rpc('salvar_perfil_atuacao',{p_formas:[],p_vinculo:null,p_cnpj:null,p_origem:ORIGEM})}catch(e){console.warn('[rs] entrar.js:75',e)}
  // Pacote Vire CNPJ (supabase/016): "sim" já vira pedido no Admin; sem a função no banco, segue sem
  if($('c-cnpj').value||$('c-novidades').checked)await sb.rpc('link_preferencias',{tok:'',p_cnpj:$('c-cnpj').value||null,p_novidades:$('c-novidades').checked});
  const ind=$('c-ind').value.trim().toUpperCase();
  if(ind){const u=await sb.rpc('usar_indicacao',{p_codigo:ind});if(u.error)avisa('Código de indicação não encontrado. Sua conta foi criada com 7 dias de teste.',true);try{localStorage.removeItem('rs-ind')}catch(e){}}
  const c=await sb.rpc('minha_conta',{tok:''});
  $('ok-ate').textContent=c.data&&c.data.teste_ate?c.data.teste_ate.split('-').reverse().join('/'):'daqui a 7 dias';
  try{localStorage.setItem('rs_trilha_ini',new Date().toLocaleDateString('sv'))}catch(e){}   // começa a contar a trilha de primeiros passos
  mostra('e-ok');
};

$('b-oi').onclick=()=>{const ocup=$('c-ocup').selectedOptions[0].textContent, cid=$('c-cid').value.trim();
  location.href=`https://wa.me/${ZAP}?text=${encodeURIComponent(`Olá! Acabei de criar minha conta na Lado a Lado Saúde. Sou ${$('c-nome').value.trim()}, ${ocup.toLowerCase()}${cid?', de '+cid:''}.`)}`};
$('b-sair').onclick=async()=>{await sb.auth.signOut();location.reload()};

// Volta do link do e-mail: o Supabase avisa SIGNED_IN (fora do callback, para não travar o cliente)
sb.auth.onAuthStateChange((ev,ses)=>{if(ev==='SIGNED_IN'){if(ses&&ses.access_token&&typeof registraAcesso==='function')registraAcesso('login',null,ses.access_token);setTimeout(inicio)}});
inicio();

// 05/12 (auditoria de produto, P0): duplo toque não dispara 2 pedidos (OTP e cadastro cairiam no limite do Supabase). Desliga os botões enquanto a chamada roda.
(function(){const g=(id,ev)=>{const el=$(id);if(!el||typeof el[ev]!=='function')return;const h=el[ev];
  el[ev]=async function(e){if(el._ocupado){if(e&&e.preventDefault)e.preventDefault();return}el._ocupado=true;
    const bs=(el.tagName==='FORM'?[...el.querySelectorAll('button')]:[el]).filter(b=>!b.disabled);bs.forEach(b=>b.disabled=true);   // só mexe nos que estavam ligados (não reabilita botão que a tela deixou desligado)
    try{return await h.call(this,e)}finally{el._ocupado=false;bs.forEach(b=>b.disabled=false)}}};
  g('e-email','onsubmit');g('b-cod','onclick');g('e-cad','onsubmit');})();
