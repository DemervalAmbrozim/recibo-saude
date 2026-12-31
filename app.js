try{void window.top.location.href}catch(e){if(window.top){document.documentElement.innerHTML='';throw new Error('emoldurada por outro site')}}  // 04/12 (due diligence): sem frame-ancestors no GitHub Pages, bloqueia moldura de OUTRO site (a do mesmo domínio segue valendo)
// Painel da Lado a Lado Saúde (equipe e contadores): os dados ficam no Supabase, protegidos por RLS (ver supabase/001_esquema.sql).
// 13/12/2026 (Lote 15, adendo do dono): a sessão do PAINEL DA EQUIPE morre ao fechar o navegador (sessionStorage; não herda token antigo de localStorage) e expira sozinha após 30 minutos sem uso.
const sb = supabase.createClient(CONFIG.url, CONFIG.chave, { auth: { storage: window.sessionStorage } });
const INATIVIDADE_MS = 30*60*1000;
(function(){let ult=Date.now();const marca=()=>{ult=Date.now()};['click','keydown','pointerdown'].forEach(ev=>addEventListener(ev,marca,{passive:true,capture:true}));
  const confere=async()=>{if(Date.now()-ult<INATIVIDADE_MS)return;let tem=false;try{const {data}=await sb.auth.getSession();tem=!!(data&&data.session)}catch(e){console.warn('[rs] app.js:inatividade',e)}
    if(!tem){ult=Date.now();return}
    try{sessionStorage.setItem('rs_painel_expirou','1')}catch(e){console.warn('[rs] app.js:aviso',e)}
    try{await sb.auth.signOut({scope:'local'})}catch(e){console.warn('[rs] app.js:signOut',e)}
    location.reload()};
  setInterval(confere,30000);window.__rsInatividade={confere,zera:()=>{ult=0},limite:INATIVIDADE_MS}})();   // gancho só para o teste
const $=id=>document.getElementById(id);
const so=s=>String(s||'').replace(/\D/g,'');
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const vcsv=n=>n.toFixed(2).replace('.',',');
const dBR=iso=>iso.split('-').reverse().join('/');
const ascii=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[;\r\n]/g,' ');
const hojeISO=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const num=v=>parseFloat(String(v).replace(/\./g,'').replace(',','.'));
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function cpfOk(c){c=so(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;
  for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true}
const numBR2=v=>parseFloat(String(v||'').replace(/[^\d,.]/g,'').replace(/\./g,'').replace(',','.'))||0;
const telOk=t=>/^\d{10,11}$/.test(so(t).replace(/^55(?=\d{10,11}$)/,''));
const telLimpo=t=>so(t).replace(/^55(?=\d{10,11}$)/,'');
const fmtTel=t=>{t=so(t);return t.length===11?t.replace(/(\d{2})(\d{5})(\d{4})/,'($1) $2-$3'):t.replace(/(\d{2})(\d{4})(\d{4})/,'($1) $2-$3')};
const mailOk=m=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m);
const fmtCpf=c=>{c=so(c);return c.length===11?c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):c};

function avisa(t,err){const a=$('aviso');a.textContent=t;a.className='msg'+(err?' err':'');a.hidden=false;clearTimeout(avisa.t);avisa.t=setTimeout(()=>a.hidden=true,err?12000:8000)}
async function copia(txt,el){try{await navigator.clipboard.writeText(txt);avisa('Copiado.')}catch(e){if(el){el.focus();el.select()}avisa('Selecionei o texto: use Copiar do próprio celular.')}}
// 04/12 (due diligence): campo de CSV que começa por = + - @ TAB ou CR vira fórmula no Excel; ganha ' na frente (número negativo puro não é tocado). Campos entre aspas também.
function baixa(nome,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvNeutro(txt)+'\r\n'],{type:'text/csv'}));
  a.download=nome;document.body.appendChild(a);a.click();a.remove();}
// Erro do banco vira mensagem clara; devolve true se deu erro
/*FONE-LOG-INI*/ // 21/12/2026: histórico de QUEM e QUANDO mexeu no telefone do paciente (tabela pacientes_fone_log, SQL 235). Nunca busca nem mostra o número; valor desconhecido nunca é impresso.
const FONE_CAMPO={telefone:'WhatsApp',telefone2:'2º WhatsApp'},FONE_ACAO={incluido:'incluído',alterado:'alterado',removido:'removido'},FONE_QUEM={conta:'pela conta',link:'pelo link do paciente',sistema:'pelo sistema'};
function linhasFoneLog(rows){if(!Array.isArray(rows))return[];return rows.map(r=>{
  let quando='data inválida';const d=new Date(r&&r.em);if(!isNaN(d)){const o={};new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(x=>o[x.type]=x.value);quando=`${o.day}/${o.month}/${o.year} ${o.hour}:${o.minute}`}
  return `${quando} · ${FONE_CAMPO[r&&r.campo]||'telefone'} ${FONE_ACAO[r&&r.acao]||'mudou'} ${FONE_QUEM[r&&r.quem_tipo]||''}${r&&r.equipe?' (equipe Lado a Lado)':''}`.trim()})}
/*FONE-LOG-FIM*/
function falhou(r,oque){if(!r.error)return false;console.error(r.error);avisa(`Não consegui ${oque}. Confira a internet e tente de novo.`,true);return true}

// Estado em memória do profissional aberto
let S={prof:null,pac:[],at:[],desp:[],lotes:[],locais:[]}, PROFS=[];
const pacDe=id=>S.pac.find(p=>p.id===id)||{nome:'(removido)',cpf:''};

// ---------- Login ----------
$('f-login').onsubmit=async e=>{e.preventDefault();
  const r=await sb.auth.signInWithOtp({email:$('l-email').value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});
  $('l-msg').textContent=r.error?(/rate|limit|seconds/i.test(r.error.message)?'Muitos pedidos agora. Espere alguns minutos e tente de novo.':'Não foi possível enviar: '+r.error.message)
    :CONFIG.codigo?'E-mail enviado. Digite o código de 6 números ou toque no link do e-mail (veja também o spam).':'Link enviado. Abra seu e-mail neste aparelho e toque no link.';
  if(!r.error&&CONFIG.codigo){$('l-cod-box').hidden=false;$('l-cod').focus()}};
// Código do e-mail: entra no painel sem abrir o link (útil quando o link abre em outro navegador)
$('b-l-cod').onclick=async()=>{if($('b-l-cod')._ocupado)return;const t=String($('l-cod').value||'').replace(/\D/g,'');if(t.length<6){$('l-msg').textContent='Digite os 6 números do e-mail.';return}
  $('b-l-cod')._ocupado=true;let r;try{r=await sb.auth.verifyOtp({email:$('l-email').value.trim(),token:t,type:'email'})}finally{$('b-l-cod')._ocupado=false}   // 13/12/2026: trava de duplo toque (cada toque conta no limite de verificações)
  if(r.error){$('l-msg').textContent=/rate|limit|too many|429|seconds/i.test(String(r.error.message||'')+' '+(r.error.status||''))?'Muitas tentativas agora. Espere 5 minutos e digite o código de novo (não peça outro e-mail, o limite conta também os pedidos).':/expired|invalid/i.test(r.error.message)?'Código vencido ou errado. Peça um e-mail novo.':'Não consegui entrar. Confira a internet e tente de novo.';return}
  $('l-cod-box').hidden=true;$('l-msg').textContent='';};
$('b-sair').onclick=$('mfa-sair').onclick=$('obrig-sair').onclick=async()=>{await sb.auth.signOut();location.reload();};

let entrando=false, EQUIPE=false, ADMIN=false, SEC=false;
async function entrar(again){
  if(entrando&&!again)return; entrando=true;
  // 2º fator ligado: a sessão só abre os dados depois do código (o banco também cobra, supabase/011)
  const aal=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if(aal.data&&aal.data.nextLevel==='aal2'&&aal.data.currentLevel!=='aal2'){$('t-login').hidden=true;$('t-mfa').hidden=false;$('mfa-cod').focus();entrando=false;return}
  $('t-mfa').hidden=true;
  // equipe, contador e auditor sem o 2º fator: só a tela de ligar (o banco não entrega nada antes disso, supabase/114)
  const f2=await sb.rpc('falta_2fator');
  if(f2.data===true){if(!$('t-obrig').hidden){entrando=false;return} // voltar do aplicativo autenticador não apaga o QR
    $('t-login').hidden=true;$('t-obrig').hidden=false;$('obrig-lugar').appendChild($('c-mfa'));await mfaTela();$('mfa-desligar').hidden=true;entrando=false;return}
  $('t-obrig').hidden=true;
  const [ac,eq,ad,cl]=await Promise.all([sb.from('acessos').select('papel, profissionais(*)'),sb.rpc('e_equipe'),sb.rpc('e_admin'),sb.rpc('minhas_clinicas')]);
  if(falhou(ac,'abrir seus dados'))return;
  EQUIPE=eq.data===true;ADMIN=ad.data===true;
  PROFS=ac.data.map(x=>({...x.profissionais,papel:x.papel}));
  const clis=Array.isArray(cl.data)?cl.data:[]; // 8i: secretária da clínica também entra no painel
  // O painel é da equipe, dos contadores e das secretárias de clínica. A profissional usa o app dela; cadastro novo só por entrar.html (auditoria S2)
  if(!EQUIPE&&!clis.length&&!PROFS.some(p=>p.papel==='assessor'||p.papel==='secretaria'||p.papel==='assistente')){location.replace(PROFS.length?'lancar.html':'entrar.html');return}
  SEC=!EQUIPE&&!PROFS.some(p=>p.papel!=='secretaria'&&p.papel!=='assistente');
  $('nav-adm').hidden=!EQUIPE;document.querySelectorAll('.adm-so').forEach(c=>c.hidden=!ADMIN);mfaTela();
  // atalho da contabilidade: só equipe (Assessoria/admin) ou contador designado; os demais não veem (o banco também barra)
  (async()=>{try{let ok=EQUIPE===true;if(!ok){const {data:sd}=await sb.auth.getSession();const uid=sd&&sd.session&&sd.session.user&&sd.session.user.id;if(uid){const r=await sb.from('pj_contador').select('empresa_id').eq('user_id',uid).limit(1);ok=!r.error&&Array.isArray(r.data)&&r.data.length>0}}
    const c=$('mod-contab'),a=$('mod-contab-adm');if(c)c.hidden=!ok;if(a)a.hidden=!(ADMIN===true)}catch(e){console.warn('atalho contabilidade',e)}})();
  PROFS.sort((a,b)=>(a.papel==='dono'?0:1)-(b.papel==='dono'?0:1)||a.nome.localeCompare(b.nome));
  $('prof-sel').innerHTML=PROFS.map(p=>`<option value="${p.id}">${esc(p.nome||'(sem nome)')}${p.papel==='assessor'?' (cliente)':p.papel==='secretaria'?' (clínica)':p.papel==='assistente'?' (consultório)':''}</option>`).join('');
  $('prof-sel').hidden=PROFS.length<2;
  $('t-login').hidden=true;document.querySelector('nav').hidden=false;
  cliEntrar(clis);
  if(!PROFS.length){$('nav-cli').click();return} // clínica ainda sem profissional no grupo
  document.querySelector('nav button').click();
  await abrir(PROFS[0].id);
}
$('prof-sel').onchange=()=>abrir($('prof-sel').value);

// 04/12 (due diligence C2): o PostgREST corta em 1.000 linhas SEM avisar; DARF e Carnê-Leão saíam a menor com volume. lerTudo busca em páginas ordenadas até acabar.
async function lerTudo(mk){const T=1000,out=[];for(let i=0;i<500000;i+=T){const r=await mk().order('id').range(i,i+T-1);if(r.error)return r;const d=r.data||[];out.push(...d);if(d.length<T)return{data:out,error:null}}return{data:out,error:{message:'leitura grande demais: parei em 500 mil linhas'}}}
async function abrir(id){
  S.prof=PROFS.find(p=>p.id===id);indTelaP();
  const [p,a,d,l,lc]=await Promise.all([
    sb.from('pacientes').select('*').eq('profissional_id',id).eq('ativo',true),
    lerTudo(()=>sb.from('atendimentos').select('*').eq('profissional_id',id)),
    lerTudo(()=>sb.from('despesas').select('*').eq('profissional_id',id)),
    sb.from('lotes').select('*').eq('profissional_id',id).order('criado_em',{ascending:false}),
    sb.from('locais').select('*').eq('profissional_id',id).eq('ativo',true).order('criado_em')]);
  if([p,a,d,l,lc].some(r=>falhou(r,'carregar os dados')))return;
  S.locais=lc.data;
  // pacotes (018): só a equipe lê; contador segue sem a composição do pacote
  const pk=await sb.from('pacotes').select('atendimento_id,sessoes').eq('profissional_id',id);S.pacotes=pk.error?[]:pk.data;
  S.pac=p.data; S.at=a.data.map(x=>({...x,valor:+x.valor})); S.desp=d.data.map(x=>({...x,valor:+x.valor,valor_pago:x.valor_pago==null?null:+x.valor_pago})); S.lotes=l.data;
  cfgTela();render();locaisTela();despTela();acessosTela();linkTela();if(!$('t-fech').hidden)fech();
}

// ---------- Abas ----------
// Botão Voltar do navegador (vistoria 19/11): cada aba aberta vira um passo do histórico
let ABA_ATUAL=null;
addEventListener('popstate',e=>{const t=(e.state&&e.state.aba)||document.querySelector('nav button').dataset.t,b=[...document.querySelectorAll('nav button')].find(x=>x.dataset.t===t);if(b){b.dataset.volta='1';b.click()}});
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  if(b.dataset.volta==='1')delete b.dataset.volta;else if(ABA_ATUAL&&b.dataset.t!==ABA_ATUAL)history.pushState({aba:b.dataset.t},'');
  ABA_ATUAL=b.dataset.t;
  document.querySelectorAll('.tab').forEach(s=>s.hidden=s.id!==b.dataset.t);
  document.querySelectorAll('nav button').forEach(x=>x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  if(b.dataset.t==='t-fech')S.prof?abrir(S.prof.id):fech();
  if(b.dataset.t==='t-adm'){cobsCarrega().then(admTela);metricasTela();pedTela();convitesTela()}}); // recarrega: a profissional pode ter lançado pelo link
// Ao voltar para o app (celular), traz o que entrou pelo link enquanto ele estava aberto
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.prof)abrir(S.prof.id);});

// ---------- Atendimentos e pacientes ----------
function render(){
  $('quem').textContent=S.prof.nome||'Preencha seus dados em Ajustes';
  const pacs=[...S.pac].sort((a,b)=>a.nome.localeCompare(b.nome));
  $('a-pac').innerHTML=pacs.map(p=>`<option value="${p.id}">${esc(p.nome)}</option>`).join('');
  const mes=$('a-mes').value;
  const at=S.at.filter(a=>a.data.startsWith(mes)).sort((a,b)=>b.data.localeCompare(a.data));
  $('l-atend').innerHTML=at.length?at.map(a=>`<div class="item"><div><b>${esc(pacDe(a.paciente_id).nome)}</b><div class="meta">${dBR(a.data)} · ${esc(a.forma)}${a.local_id&&localDe(a.local_id)?' · '+esc(localDe(a.local_id).nome):''}</div></div>
    <div style="text-align:right"><div class="num">${brl(a.valor)}</div><span class="pill ${a.lote_id?'':'pend'}">${a.lote_id?(loteDe(a)?.confirmado_em?'recibo confirmado':'arquivo gerado'):a.pago===false?'a receber':'falta recibo'}</span></div>
    <div style="grid-column:1/-1" class="btns">${a.lote_id?`<button class="small" data-reab="${a.id}" type="button">Desmarcar emitido</button>`:a.nota_lote_id?`<span class="pill">incluído em nota fiscal</span>`:`<button class="small" data-del="${a.id}" type="button">Excluir</button>`}</div></div>`).join('')
    :'<div class="sub">Nenhum atendimento neste mês. Registre o primeiro acima.</div>';
  $('l-pac').innerHTML=pacs.length?pacs.map(p=>`<div class="item"><div><b>${esc(p.nome)}</b>
    <div class="meta mono">${fmtCpf(p.cpf)}${p.cpf_pagador?' · paga: '+(p.nome_pagador?esc(p.nome_pagador)+' ':'')+fmtCpf(p.cpf_pagador):''}</div>
    <div class="meta">${[p.telefone&&fmtTel(p.telefone),p.email&&esc(p.email)].filter(Boolean).join(' · ')||'sem WhatsApp nem e-mail'}</div><div class="meta" id="hf-${p.id}" hidden></div></div>
    <div class="btns"><button class="small" data-cpac="${p.id}" type="button">Contato</button><button class="small" data-hfone="${p.id}" type="button">Histórico do telefone</button><button class="small" data-ppac="${p.id}" type="button">Pagador</button><button class="small" data-dpac="${p.id}" type="button">Excluir</button></div></div>`).join('')
    :'<div class="sub">Cadastre o primeiro paciente acima.</div>';
}
document.addEventListener('click',async e=>{
  const t=e.target.dataset; if(!t)return;
  if(t.del){const at=S.at.find(x=>x.id===t.del);if(at&&at.nota_lote_id){avisa('Esse pagamento já entrou numa nota fiscal. Desmarque o lote da nota antes de excluir.',true);return}
    if(falhou(await sb.from('atendimentos').delete().eq('id',t.del),'excluir'))return;
    S.at=S.at.filter(a=>a.id!==t.del);render();}
  if(t.reab){const l=S.lotes.find(x=>x.id===S.at.find(a=>a.id===t.reab).lote_id), dias=l?Math.floor((Date.now()-new Date(l.criado_em))/864e5):0;
    // Auditoria F4: a Receita só cancela recibo em até 10 dias; reabrir e gerar o arquivo de novo emite em dobro
    if(!confirm(`Antes de desmarcar, cancele o recibo no Carnê-Leão Web ("Desfazer escrituração"). A Receita só cancela em até 10 dias da emissão`
      +(l?`; este foi emitido há ${dias} dia(s)${dias>10?' e já passou do prazo: se gerar o arquivo de novo, o recibo sai em dobro':''}`:'')+`.\n\nJá cancelou na Receita e quer desmarcar?`))return;
    if(falhou(await sb.from('atendimentos').update({lote_id:null}).eq('id',t.reab),'desmarcar'))return;
    S.at.find(a=>a.id===t.reab).lote_id=null;render();}
  if(t.dpac){if(S.at.some(a=>a.paciente_id===t.dpac&&!a.lote_id)){avisa('Esse paciente tem atendimento sem recibo. Emita ou exclua antes.',true);return}
    // guarda o histórico: o paciente sai da lista, os recibos antigos continuam
    if(falhou(await sb.from('pacientes').update({ativo:false}).eq('id',t.dpac),'excluir o paciente'))return;
    S.pac=S.pac.filter(p=>p.id!==t.dpac);render();}
  if(t.ppac){const p=S.pac.find(x=>x.id===t.ppac);
    // o contador consultor 09/11: primeiro quem paga (nome e CPF), depois o paciente; valor combinado serve de conferência no fechamento
    const cp=prompt(`CPF de quem paga as sessões de ${p.nome} (deixe vazio se o próprio paciente paga):`,p.cpf_pagador?fmtCpf(p.cpf_pagador):'');if(cp===null)return;
    const pag=so(cp);let nome=null;
    if(pag){if(!cpfOk(pag)){avisa('CPF de quem paga inválido.',true);return}
      if(pag===p.cpf){avisa('Esse é o CPF do próprio paciente: deixe vazio.',true);return}
      const n=prompt('Nome de quem paga:',p.nome_pagador||'');if(n===null)return;
      if(n.trim().length<3){avisa('Informe o nome de quem paga.',true);return}nome=n.trim()}
    const v=prompt(`Valor combinado por sessão de ${p.nome} (opcional, só para conferir o lote; vazio apaga):`,p.valor_contratado?String(p.valor_contratado).replace('.',','):'');if(v===null)return;
    const novo={cpf_pagador:pag||null,nome_pagador:nome,valor_contratado:numBR2(v)||null};
    if(falhou(await sb.from('pacientes').update(novo).eq('id',p.id),'salvar o pagador'))return;
    Object.assign(p,novo);render();fech();avisa('Pagador salvo.');}
  if(t.cpac){const p=S.pac.find(x=>x.id===t.cpac);
    const tel=prompt(`WhatsApp de ${p.nome} com DDD (deixe vazio para apagar):`,p.telefone?fmtTel(p.telefone):'');if(tel===null)return;
    if(tel.trim()&&!telOk(tel)){avisa('WhatsApp inválido. Use o DDD e o número, ex.: 27 99999-9999.',true);return}
    const em=prompt(`E-mail de ${p.nome} (deixe vazio para apagar):`,p.email||'');if(em===null)return;
    if(em.trim()&&!mailOk(em.trim())){avisa('E-mail inválido.',true);return}
    const novo={telefone:tel.trim()?telLimpo(tel):null,email:em.trim()||null};
    if(falhou(await sb.from('pacientes').update(novo).eq('id',p.id),'salvar o contato'))return;
    Object.assign(p,novo);render();fech();avisa('Contato salvo.');}
  if(t.hfone){const box=$('hf-'+t.hfone);if(!box)return;if(!box.hidden){box.hidden=true;return}
    const r=await sb.from('pacientes_fone_log').select('campo,acao,quem_tipo,equipe,em').eq('paciente_id',t.hfone).order('em',{ascending:false}).limit(30);
    if(falhou(r,'abrir o histórico do telefone'))return;
    const L=linhasFoneLog(r.data);box.innerHTML=L.length?L.map(x=>'<div>'+esc(x)+'</div>').join(''):'Nenhuma mudança de telefone registrada ainda.';box.hidden=false;}
  if(t.ddesp){if(falhou(await sb.from('despesas').delete().eq('id',t.ddesp),'excluir a despesa'))return;
    S.desp=S.desp.filter(d=>d.id!==t.ddesp);despTela();}
  if(t.tirar){if(falhou(await sb.from('acessos').delete().eq('profissional_id',S.prof.id).eq('user_id',t.tirar),'tirar o acesso'))return;acessosTela();}
});
$('f-atend').onsubmit=async e=>{e.preventDefault();
  const v=num($('a-valor').value);
  if(!(v>0)){avisa('Valor inválido. Use, por exemplo, 150,00.',true);return}
  if(!$('a-pac').value){avisa('Cadastre o paciente primeiro, na aba Pacientes.',true);return}
  const r=await sb.from('atendimentos').insert({profissional_id:S.prof.id,paciente_id:$('a-pac').value,data:$('a-data').value,valor:v,forma:$('a-forma').value}).select().single();
  if(falhou(r,'salvar o atendimento'))return;
  S.at.push({...r.data,valor:+r.data.valor});$('a-valor').value='';$('a-mes').value=$('a-data').value.slice(0,7);render();avisa('Atendimento salvo.');};
$('f-pac').onsubmit=async e=>{e.preventDefault();
  const cpf=so($('p-cpf').value),pag=so($('p-pag').value),tel=$('p-tel').value.trim(),em=$('p-email').value.trim();
  if(!cpfOk(cpf)){avisa('CPF do paciente inválido. Confira os números.',true);return}
  if(pag&&!cpfOk(pag)){avisa('CPF de quem paga inválido.',true);return}
  if(pag&&pag!==cpf&&$('p-pag-nome').value.trim().length<3){avisa('Informe o nome de quem paga (primeiro o pagador, depois o paciente).',true);return}
  if(tel&&!telOk(tel)){avisa('WhatsApp inválido. Use o DDD e o número, ex.: 27 99999-9999.',true);return}
  if(em&&!mailOk(em)){avisa('E-mail do paciente inválido.',true);return}
  const r=await sb.from('pacientes').insert({profissional_id:S.prof.id,nome:$('p-nome').value.trim(),cpf,cpf_pagador:pag&&pag!==cpf?pag:null,nome_pagador:pag&&pag!==cpf?$('p-pag-nome').value.trim()||null:null,valor_contratado:numBR2($('p-valor').value)||null,
    telefone:tel?telLimpo(tel):null,email:em||null}).select().single();
  if(falhou(r,'salvar o paciente'))return;
  S.pac.push(r.data);e.target.reset();render();avisa('Paciente salvo.');};
$('a-mes').onchange=render;

// ---------- Livro-caixa: contas, locais e INSS vêm de regras.js ----------
const localDe=id=>S.locais.find(l=>l.id===id);
$('d-cod').innerHTML=CONTAS.map(([c,n])=>`<option value="${c}">${n}</option>`).join('');
function locaisTela(){$('d-local').innerHTML='<option value="">Não é conta de imóvel</option>'+S.locais.filter(l=>TIPOS[l.tipo][1]>0)
  .map(l=>`<option value="${l.id}">${esc(l.nome)} (${TIPOS[l.tipo][0]})</option>`).join('');despForm()}
function despForm(){const ins=$('d-cod').value===INSS;$('l-dlocal').hidden=ins;$('l-dcomp').hidden=!ins}
$('d-cod').onchange=despForm;
const despMes=()=>S.desp.filter(d=>d.data.startsWith($('d-mes').value)).sort((a,b)=>a.data.localeCompare(b.data));
function despTela(){
  const ds=despMes();
  $('l-desp').innerHTML=ds.length?ds.map(d=>{const l=d.local_id&&localDe(d.local_id);return `<div class="item"><div><b>${esc(nomeCod(d.codigo))}</b><div class="meta">${dBR(d.data)}${d.competencia?' · competência '+d.competencia:''}${l?' · '+esc(l.nome):''}${d.valor_pago&&d.valor_pago!==d.valor?' · conta de '+brl(d.valor_pago):''}${d.obs?' · '+esc(d.obs):''}</div></div>
    <div style="text-align:right"><div class="num">${brl(d.valor)}</div>${d.lote_id?'<span class="pill">importada</span>':`<button class="small" data-ddesp="${d.id}" type="button">Excluir</button>`}</div></div>`}).join('')
    +`<div class="item"><b>Total</b><b class="num">${brl(ds.reduce((s,d)=>s+d.valor,0))}</b></div>`
    :'<div class="sub">Nenhuma despesa neste mês.</div>';
  // Dois arquivos, como nos modelos da Receita: livro-caixa (plano de contas padrão) e INSS (pagamentos gerais: multa, juros e competência)
  const nov=ds.filter(d=>!d.lote_id), hist=d=>ascii(nomeCod(d.codigo)+(d.obs?' - '+d.obs:'')).slice(0,255);
  $('d-csv').value=csvNeutro(nov.filter(d=>d.codigo!==INSS).map(d=>[dBR(d.data),codRec(d.codigo),vcsv(d.valor),hist(d)].join(';')).join('\r\n'));
  $('d-csv2').value=csvNeutro(nov.filter(d=>d.codigo===INSS).map(d=>[dBR(d.data),d.codigo,vcsv(d.valor),hist(d),'','',d.competencia||''].join(';')).join('\r\n'));
  $('l-csv2').hidden=!$('d-csv2').value;
}
$('f-desp').onsubmit=async e=>{e.preventDefault();
  const v=num($('d-valor').value), cod=$('d-cod').value, ins=cod===INSS, l=!ins&&localDe($('d-local').value), f=l?TIPOS[l.tipo][1]:1;
  if(!(v>0)){avisa('Valor inválido. Use, por exemplo, 800,00.',true);return}
  if(IMOVEL.includes(cod)&&!l){avisa('Escolha de qual local é essa conta: na casa só abate 20%.',true);return}
  const comp=ins?($('d-comp').value||'').split('-').reverse().join('/')||null:null;
  const r=await sb.from('despesas').insert({profissional_id:S.prof.id,codigo:cod,data:$('d-data').value,valor:Math.round(v*f*100)/100,valor_pago:v,
    local_id:l?l.id:null,competencia:comp,obs:$('d-obs').value.trim()}).select().single();
  if(falhou(r,'salvar a despesa'))return;
  S.desp.push({...r.data,valor:+r.data.valor,valor_pago:+r.data.valor_pago});$('d-valor').value='';$('d-obs').value='';$('d-mes').value=$('d-data').value.slice(0,7);despTela();avisa('Despesa salva.');};
$('d-mes').onchange=despTela;
$('d-copiar').onclick=()=>copia($('d-csv').value,$('d-csv'));
$('d-baixar').onclick=()=>$('d-csv').value&&baixa('despesas-'+$('d-mes').value+'.csv',$('d-csv').value);
$('d-importadas').onclick=()=>fechaLote('despesas',$('d-mes').value,despMes().filter(d=>!d.lote_id).map(d=>d.id));

// Grava o lote (trava contra importar duas vezes) e liga os itens a ele
async function fechaLote(tipo,mes,ids){
  if(!ids.length){avisa('Nada novo para marcar.');return}
  const l=await sb.from('lotes').insert({profissional_id:S.prof.id,tipo,mes,linhas:ids.length}).select().single();
  if(falhou(l,'registrar a importação'))return;
  const tab=tipo==='despesas'?'despesas':'atendimentos',col=tipo==='notas'?'nota_lote_id':'lote_id';
  if(falhou(await sb.from(tab).update({[col]:l.data.id}).in('id',ids),'marcar os itens'))return;
  S.lotes.unshift(l.data);(tipo==='despesas'?S.desp:S.at).forEach(x=>{if(ids.includes(x.id))x[col]=l.data.id});
  render();despTela();if(!$('t-fech').hidden)fech();avisa(tipo==='notas'?`${ids.length} pagamento(s) marcados como incluídos nas notas do mês.`:`${ids.length} ${tipo==='recibos'?'atendimento(s)':'despesa(s)'} marcados como importados.`);
}

// ---------- Fechamento: o cálculo do Carnê-Leão está em regras.js ----------
// Regime de caixa (pontos do contador consultor, 23/10): só o que já foi pago entra no recibo e no Carnê-Leão
const pagos=()=>S.at.filter(a=>a.pago!==false);
function recibos(mes){
  const pend=pagos().filter(a=>a.data.startsWith(mes)&&!a.lote_id).sort((a,b)=>a.data.localeCompare(b.data));
  // Auditoria F1 (IN 2.240, art. 3º): cada pagamento tem o seu recibo. Juntar só quando o paciente pagou as sessões de uma vez.
  // Ensaio 29/10 (obs. 7 e 8): o que foi recebido depois (data_atend, 026) no mesmo dia e do mesmo paciente é um pagamento só: junta sozinho,
  // com os dias das sessões na descrição. A caixa "Juntar" segue para quem recebe tudo no fim do mês sem lançar como "a receber".
  const g={};pend.forEach(a=>{const k=$('f-agrupa').checked?a.paciente_id:a.data_atend?a.paciente_id+a.data:a.id;
    const r=g[k]||(g[k]={pac:a.paciente_id,data:a.data,valor:0,datas:[],ids:[]});
    r.valor+=a.valor;r.datas.push(...(a.dias_sessoes&&a.dias_sessoes.length?a.dias_sessoes:[a.data_atend||a.data]));r.ids.push(a.id);(r.formas=r.formas||[]).push(a.forma);(r.itens=r.itens||[]).push({d:a.data_atend||a.data,v:a.valor,pac:(S.pacotes||[]).find(k=>k.atendimento_id===a.id)});if(a.data>r.data)r.data=a.data});
  return Object.values(g);
}
const MESES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
// Sessões de meses diferentes (recebidas depois, obs. 9): "nos dias 28 e 30 de Setembro e 02 de Outubro de 2026"
// Composição no campo de observação (reunião o contador consultor 31/10, item 2): pacote = quantas sessões e o valor de cada;
// várias sessões pagas juntas = o dia e o valor de cada uma. A Receita aceita até 255 caracteres.
function compRecibo(itens){if(!itens||!itens.length)return '';const k=itens.find(x=>x.pac);
  if(k)return ` Pacote de ${k.pac.sessoes} sessoes, ${brl(k.v/k.pac.sessoes).replace(/\u00a0/g,' ')} cada.`;
  if(itens.length<2)return '';return ' Composicao: '+itens.slice().sort((a,b)=>a.d<b.d?-1:1).map(x=>`${dBR(x.d).slice(0,5)} ${brl(x.v).replace(/\u00a0/g,' ')}`).join(' / ')+'.'}
function descRecibo(base,datas){
  const ds=[...new Set(datas)].sort(), e=l=>l.length>1?l.slice(0,-1).join(', ')+' e '+l.at(-1):l[0], g=[];
  ds.forEach(d=>{const k=d.slice(0,7),u=g.at(-1);u&&u.k===k?u.dias.push(d.slice(8)):g.push({k,dias:[d.slice(8)]})});
  const partes=g.map((x,i)=>{const [a,m]=x.k.split('-'),nm=MESES[+m-1];const ano=i===g.length-1||g[i+1].k.slice(0,4)!==a?` de ${a}`:'';
    return `${e(x.dias)} de ${nm[0].toUpperCase()+nm.slice(1)}${ano}`});
  return `${base||'Servicos de Fisioterapia'} ${ds.length>1?'nos dias':'no dia'} ${e(partes)}.`;
}
function fech(){
  const mes=$('f-mes').value, ano=mes.slice(0,4);
  const tot=pagos().filter(a=>a.data.startsWith(mes)).reduce((s,a)=>s+a.valor,0);
  const tano=pagos().filter(a=>a.data.startsWith(ano)).reduce((s,a)=>s+a.valor,0);
  $('f-total').textContent=brl(tot);
  const ap=apura(pagos(),S.desp,mes), cl=ap.cl;
  const [aa,mm]=mes.split('-').map(Number), venc=ultimoDiaUtil(aa,mm), dv=ap.darf;
  // Analítico (reunião o contador consultor 31/10, item 36): cada valor abre os lançamentos que o formam
  const dm=S.desp.filter(d=>d.data.startsWith(mes)),ln=d=>[`${dBR(d.data)} · ${esc(nomeCod(d.codigo))}`,brl(d.valor)];
  const ANALIT={'Recebido no mês':pagos().filter(a=>a.data.startsWith(mes)).sort((x,y)=>x.data<y.data?-1:1).map(a=>[`${dBR(a.data)} · ${esc((pacDe(a.paciente_id)||{}).nome||'')} · ${esc(a.forma||'')}`,brl(a.valor)]),
    'Livro-caixa lançado no mês':dm.filter(d=>d.codigo!==INSS).map(ln),'INSS pago no mês':dm.filter(d=>d.codigo===INSS).map(ln),
    'Livro-caixa usado (até o recebido)':[['Lançado no mês',brl(ap.lc)],['Sobra de meses anteriores',brl(ap.anterior)],['Limite: o recebido no mês',brl(tot)]],
    'Carnê-Leão do mês':[['Base de cálculo',brl(cl.base)],['Imposto pela tabela',brl(cl.bruto)],['(−) Redução de 2026',brl(cl.red)]],
    'Carnê-Leão a pagar':[['Carnê-Leão do mês',brl(cl.devido)],['(+) DARF abaixo de R$ 10 de meses anteriores',brl(dv.vem)]]};
  $('f-calc').innerHTML=[['Recebido no mês',brl(tot)],['Livro-caixa lançado no mês',brl(ap.lc)],...(ap.anterior>0?[['Sobra de meses anteriores',brl(ap.anterior)]]:[]),['Livro-caixa usado (até o recebido)',brl(ap.usado)],
    ...(ap.inss>0?[['INSS pago no mês',brl(ap.inss)]]:[]),[cl.usaSimpl?'Desconto simplificado (maior que as deduções)':'Total de deduções',brl(cl.deducao)],
    ...(ap.sobra>0?[['Sobra que passa para o mês seguinte',brl(ap.sobra)]]:[]),
    ['Base de cálculo',brl(cl.base)],['Imposto pela tabela',brl(cl.bruto)],['Redução de 2026',brl(cl.red)],
    ['Carnê-Leão do mês',brl(cl.devido)],...(dv.vem>0?[['Somado de meses anteriores (DARF abaixo de R$ 10)',brl(dv.vem)]]:[]),
    ['<b>Carnê-Leão a pagar</b>',`<b>${brl(dv.pagar)}</b>`],['Vencimento',dv.pagar>0?venc.toLocaleDateString('pt-BR'):dv.adia?`abaixo de R$ 10: ${brl(dv.total)} passam para o mês seguinte`:'nada a pagar']]
    .map(([a,b])=>{const l=ANALIT[a.replace(/<[^>]+>/g,'')];return l&&l.length?`<details class="item" style="display:block"><summary style="cursor:pointer"><span style="display:flex;justify-content:space-between"><span>${a} <small>(${l.length})</small></span><span class="num">${b}</span></span></summary>${l.map(x=>`<div class="meta" style="display:flex;justify-content:space-between;padding:2px 0 2px 12px"><span>${x[0]}</span><span>${x[1]}</span></div>`).join('')}</details>`
      :`<div class="item"><span>${a}</span><span class="num">${b}</span></div>`}).join('')+'<div class="sub">Toque num valor para ver os lançamentos que o formam. Tabela de 2026 conferida na Receita em 18/10/2026. O valor que vale é o do Carnê-Leão Web.</div>';
  const m=$('f-meter');m.className='meter'+(tot>LIM2?' bad':tot>LIM*0.9?' warn':'');
  m.firstElementChild.style.width=Math.min(100,tot/LIM2*100)+'%';
  $('f-faixa').textContent=tot<=LIM?`Dentro da isenção de 2026: faltam ${brl(LIM-tot)} para ${brl(LIM)}.`
    :tot<=LIM2?`Passou de ${brl(LIM)}: imposto com redução parcial.`:`Acima de ${brl(LIM2)}: imposto sem redução.`;
  $('f-ano').textContent=`No ano ${ano}: ${brl(tano)} recebidos. `+reforma(tano,ano).txt;
  const cj=cnpjAviso(pagos(),S.desp,mes);$('f-cnpj').hidden=!cj;if(cj)$('f-cnpj').textContent=(cj.mostra?'Vale conversar sobre CNPJ. ':`CNPJ ainda não compensa (${cj.eco>0?'economia de só '+brl(cj.eco):'custaria '+brl(-cj.eco)+' a mais'} por mês). `)+cj.txt;
  const c=S.prof, rs=recibos(mes), erros=[];
  if(!cpfOk(c.cpf))erros.push('Preencha o CPF da profissional em Ajustes.');
  if(!(c.registro||'').trim())erros.push('Preencha o registro no conselho (CREFITO) em Ajustes.');
  const falta=erros.length; // sem CPF ou registro a Receita recusa o arquivo: não gera
  const antes=S.lotes.filter(l=>l.tipo==='recibos'&&l.mes===mes);
  if(antes.length&&rs.length)erros.push(`Este mês já teve importação em ${new Date(antes[0].criado_em).toLocaleDateString('pt-BR')}. A lista abaixo traz só os atendimentos novos.`);
  const linhas=rs.map(r=>{const p=pacDe(r.pac);
    const desc=ascii(descRecibo(c.descricao,r.datas)+compRecibo(r.itens)).slice(0,255);
    return [dBR(r.data),'R01.001.001',c.ocupacao,vcsv(r.valor),'',desc,'PF',p.cpf_pagador||p.cpf,p.cpf,'','','','','S',so(c.cpf),ascii(c.registro)].join(';');});
  $('f-lista').innerHTML=rs.length?rs.map(r=>`<div class="item"><div><b>${esc(pacDe(r.pac).nome)}</b><div class="meta">${r.datas.map(dBR).join(', ')}</div></div><div class="num">${brl(r.valor)}</div></div>`).join('')
    :'<div class="sub">Todos os recibos deste mês já foram emitidos.</div>';
  $('f-erros').innerHTML=[...new Set(erros)].map(t=>`<div class="msg err">${esc(t)}</div>`).join('');
  const hojeISO=new Date().toISOString().slice(0,10),cf=rs.map(r=>{const p=pacDe(r.pac);return {r,p,c:confereRecibo({nome:p.nome,cpf:p.cpf,cpfPagador:p.cpf_pagador,nomePagador:p.nome_pagador,valorContratado:p.valor_contratado,valor:r.valor,data:r.data,formas:r.formas},mes,hojeISO)}});
  $('f-confere').innerHTML=cf.length?`<div class="sub"><b>Conferência antes de importar</b> (o cancelamento só vale em 10 dias): ${cf.filter(x=>x.c.ok).length} de ${cf.length} sem erro.</div>`
    +cf.filter(x=>x.c.erros.length||x.c.avisos.length).map(x=>`<div class="msg ${x.c.erros.length?'err':''}"><b>${esc(x.p.nome||'(sem nome)')}</b>: ${esc([...x.c.erros,...x.c.avisos].join('; '))}.</div>`).join(''):'';
  $('f-csv').value=falta||cf.some(x=>!x.c.ok)?'':csvNeutro(linhas.join('\r\n'));
  envioTela(mes);loteTela(mes);notasTela(mes);
}
// Envio do recibo ao paciente (ponto 3 do contador consultor): por enquanto abre o WhatsApp ou o e-mail com o texto pronto
function msgPaciente(p,mes,valor){const [aa,mm]=mes.split('-').map(Number);
  return `Olá, ${p.nome.split(' ')[0]}! Segue o recibo de ${MESES[mm-1].replace('marco','março')}/${aa}, no valor de ${brl(valor)}, emitido no Receita Saúde. `
    +`Ele também aparece no app Receita Saúde (gov.br) e já vai para a sua declaração de IR. ${S.prof.nome}`}
function envioTela(mes){const g={};
  S.at.filter(a=>a.data.startsWith(mes)&&a.lote_id).forEach(a=>{g[a.paciente_id]=(g[a.paciente_id]||0)+a.valor});
  const ids=Object.keys(g);
  $('f-envio').innerHTML=ids.length?ids.map(id=>{const p=pacDe(id),t=msgPaciente(p,mes,g[id]);
    const zap=p.telefone?`<a class="small btn" target="_blank" rel="noopener" href="https://wa.me/55${so(p.telefone)}?text=${encodeURIComponent(t)}">WhatsApp</a>`:'';
    const mail=p.email?`<a class="small btn" href="mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent('Recibo '+mes.split('-').reverse().join('/'))}&body=${encodeURIComponent(t)}">E-mail</a>`:'';
    return `<div class="item"><div><b>${esc(p.nome)}</b><div class="meta">${brl(g[id])}${zap||mail?'':' · sem contato: cadastre em Pacientes'}</div></div><div class="btns">${zap}${mail}</div></div>`}).join('')
    :'<div class="sub">Nenhum recibo emitido neste mês ainda.</div>';
}

// DARF do Carnê-Leão de TODAS as profissionais no mês escolhido (21/11/2026). Mesmas regras do app (apura); lê o que a equipe já pode ler; nada é enviado.
$('dt-calc').onclick=async()=>{const mes=$('f-mes').value;if(!mes){$('dt-msg').textContent='Escolha o mês.';return}
  $('dt-msg').textContent='Calculando…';$('dt-lista').innerHTML='';
  const [aa,mm]=mes.split('-').map(Number),ini=`${aa-1}-12-01`,fim=mm===12?`${aa+1}-01-01`:`${aa}-${String(mm+1).padStart(2,'0')}-01`;
  const [P,A,D,G]=await Promise.all([sb.from('profissionais').select('id,nome,situacao').order('nome'),lerTudo(()=>sb.from('atendimentos').select('profissional_id,data,valor,pago').gte('data',ini).lt('data',fim)),
    lerTudo(()=>sb.from('despesas').select('profissional_id,data,valor,codigo').gte('data',ini).lt('data',fim)),sb.from('darf_pagos').select('profissional_id,mes,valor,pago_em').eq('mes',mes)]);
  if(P.error||A.error||D.error){$('dt-msg').textContent='Não consegui ler agora. Confira a internet e tente de novo.';return}
  const venc=ultimoDiaUtil(aa,mm),vtxt=dBR(dISO(venc)),pago=new Set((G.data||[]).map(x=>x.profissional_id));let n=0,soma=0;
  const linhas=(P.data||[]).filter(p=>!['cancelada','excluida'].includes(p.situacao||'')).map(p=>{
    const at=(A.data||[]).filter(a=>a.profissional_id===p.id&&a.pago!==false).map(a=>({data:String(a.data).slice(0,10),valor:+a.valor})),
          ds=(D.data||[]).filter(d=>d.profissional_id===p.id).map(d=>({data:String(d.data).slice(0,10),valor:+d.valor,codigo:d.codigo}));
    if(!at.length)return null;const dv=apura(at,ds,mes).darf;return {p,dv,pago:pago.has(p.id)}}).filter(Boolean);
  $('dt-lista').innerHTML=linhas.length?linhas.map(x=>{const t=x.dv.pagar>0?`DARF ${brl(x.dv.pagar)} · vence ${vtxt}${x.pago?' · PAGO':''}`:x.dv.adia?'abaixo de R$ 10: soma ao mês seguinte':'nada a pagar';if(x.dv.pagar>0&&!x.pago){n++;soma+=x.dv.pagar}
    const msg=`Oi, ${x.p.nome.split(' ')[0]}! O seu DARF do Carnê-Leão de ${String(mm).padStart(2,'0')}/${aa} é de ${brl(x.dv.pagar)} e vence em ${vtxt}.`;
    return `<div class="item"><div><b>${esc(x.p.nome)}</b><div class="sub">${t}</div></div>${x.dv.pagar>0&&!x.pago?`<button type="button" class="small" data-dtmsg="${esc(msg)}">Copiar texto</button>`:''}</div>`}).join(''):'<div class="sub">Nenhuma profissional com recebimento neste período.</div>';
  $('dt-msg').textContent=`${n} DARF(s) a pagar, total ${brl(soma)}, vencimento ${vtxt}.`};
$('dt-lista').onclick=e=>{const m=e.target.dataset&&e.target.dataset.dtmsg;if(m)copia(m)};
$('f-mes').onchange=fech;$('f-agrupa').onchange=fech;
$('b-copiar').onclick=()=>copia($('f-csv').value,$('f-csv'));
$('b-baixar').onclick=()=>$('f-csv').value&&baixa('recibos-'+$('f-mes').value+'.csv',$('f-csv').value);
$('b-zap').onclick=()=>{const rs=recibos($('f-mes').value);
  copia(`Recibos de ${$('f-mes').value.split('-').reverse().join('/')}:\n`+rs.map(r=>`${pacDe(r.pac).nome}: ${brl(r.valor)} (${r.datas.map(d=>dBR(d).slice(0,5)).join(', ')})`).join('\n')+`\nTotal: ${brl(rs.reduce((s,r)=>s+r.valor,0))}`);};
// Mensagem que vai para a profissional junto com os PDFs: recibos já emitidos no mês, faixa e Carnê-Leão
$('b-devol').onclick=()=>{const mes=$('f-mes').value,[aa,mm]=mes.split('-').map(Number),g={};
  S.at.filter(a=>a.data.startsWith(mes)&&a.lote_id).forEach(a=>{(g[a.paciente_id]=g[a.paciente_id]||[]).push(a)});
  const linhas=Object.entries(g).map(([id,as])=>`• ${pacDe(id).nome}: ${brl(as.reduce((s,a)=>s+a.valor,0))}`);
  if(!linhas.length){avisa('Nenhum recibo emitido neste mês ainda. Marque como emitidos primeiro.',true);return}
  const tot=pagos().filter(a=>a.data.startsWith(mes)).reduce((s,a)=>s+a.valor,0);
  const dv=apura(pagos(),S.desp,mes).darf, venc=ultimoDiaUtil(aa,mm);
  copia(`Olá, ${S.prof.nome.split(' ')[0]}! Seus recibos de ${MESES[mm-1].replace('marco','março')}/${aa} já foram emitidos no Receita Saúde:\n`+linhas.join('\n')
    +`\n\nConfira e encaminhe cada PDF ao paciente.\nTotal do mês: ${brl(tot)}. `
    +(dv.pagar>0?`Carnê-Leão a pagar: ${brl(dv.pagar)}, vence em ${venc.toLocaleDateString('pt-BR')}. O DARF vai em seguida.`
      :dv.adia?`Carnê-Leão de ${brl(dv.total)}: abaixo de R$ 10 a Receita não gera DARF, o valor soma ao do mês seguinte.`
      :tot<=LIM?`Dentro da isenção: nada de Carnê-Leão este mês.`:`Carnê-Leão zerado pela redução de 2026.`));};
// F5 (supabase/015): o lote só vira "confirmado" com a lista de recibos gerados que a Receita mostra depois de importar
const loteDe=a=>a.lote_id&&S.lotes.find(l=>l.id===a.lote_id);
function loteTela(mes){const ls=S.lotes.filter(l=>l.tipo==='recibos'&&l.mes===mes);
  $('f-lotes').innerHTML=ls.length?ls.map(l=>`<div class="item"><span>${new Date(l.criado_em).toLocaleDateString('pt-BR')} · ${l.linhas} recibo(s)</span>
    <span class="pill ${l.confirmado_em?'':'pend'}">${l.confirmado_em?'confirmado pela Receita em '+new Date(l.confirmado_em).toLocaleDateString('pt-BR'):'arquivo gerado, falta confirmar'}</span></div>`).join('')
    :'<div class="sub">Nenhum arquivo gerado neste mês.</div>';}
const numerosRecibo=t=>[...new Set(String(t).match(/\b\d{3}\.\d{3}\.\d{2}\.\d{5}\b/g)||[])];
// Conferência automática do retorno (reunião o contador consultor 31/10, item 37): compara o que subiu com a lista da Receita, recibo a recibo,
// quando a lista traz o valor (e o CPF) de cada um. O que não voltou volta sozinho para "falta recibo" e sai no próximo arquivo;
// só vai ao contador o que o sistema não resolve (recibo que voltou e não foi enviado, ou lista sem valor que não bate).
function retornoReceita(txt,l){const ls=String(txt).split(/\r?\n/).map(x=>({n:(x.match(/\b\d{3}\.\d{3}\.\d{2}\.\d{5}\b/)||[])[0],v:(x.replace(/\b\d{3}\.\d{3}\.\d{2}\.\d{5}\b/g,'').match(/(\d{1,3}(?:\.\d{3})*,\d{2})(?!\d)/)||[])[1],
    c:so((x.match(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|(?<![\d.])\d{11}(?![\d.])/)||[])[0])})).filter(x=>x.n);
  if(!ls.length||ls.some(x=>!x.v))return null;  // lista só com números: confere pela quantidade
  const g={};S.at.filter(a=>a.lote_id===l.id).forEach(a=>{const k=a.paciente_id+'|'+a.data;(g[k]=g[k]||{ids:[],v:0,p:pacDe(a.paciente_id)}).ids.push(a.id);g[k].v+= +a.valor});
  const env=Object.values(g),usados=new Set(),sobra=[];
  for(const x of ls){const v=+x.v.replace(/\./g,'').replace(',','.'),i=env.findIndex((e,k)=>!usados.has(k)&&Math.abs(e.v-v)<0.01&&(!x.c||x.c===so(e.p.cpf)||x.c===so(e.p.cpf_pagador)));
    if(i<0)sobra.push(x);else usados.add(i)}
  return {ns:ls.map(x=>x.n),falta:env.filter((e,k)=>!usados.has(k)),sobra}}
$('b-confirmar').onclick=async()=>{const mes=$('f-mes').value, ns=numerosRecibo($('f-receita').value);
  const l=S.lotes.filter(x=>x.tipo==='recibos'&&x.mes===mes&&!x.confirmado_em).sort((a,b)=>a.criado_em.localeCompare(b.criado_em))[0];
  if(!l){avisa('Não há arquivo deste mês esperando confirmação.',true);return}
  if(!ns.length){avisa('Não achei números de recibo no texto colado (formato 084.009.26.00033).',true);return}
  const rt=retornoReceita($('f-receita').value,l);
  if(rt){if(rt.sobra.length){avisa(`${rt.sobra.length} recibo(s) da Receita não batem com nada que foi enviado (${rt.sobra.map(x=>x.n).join(', ')}). Isso o sistema não resolve sozinho: leve ao contador antes de confirmar.`,true);return}
    const ids=rt.falta.flatMap(e=>e.ids);
    if(ids.length&&falhou(await sb.from('atendimentos').update({lote_id:null}).in('id',ids),'devolver os que não voltaram'))return;
    ids.forEach(id=>{const a=S.at.find(x=>x.id===id);if(a)a.lote_id=null});
    const r=await sb.from('lotes').update({confirmado_em:new Date().toISOString(),recibos:rt.ns,linhas:rt.ns.length}).eq('id',l.id).select().single();
    if(falhou(r,'confirmar os recibos'))return;Object.assign(l,r.data);$('f-receita').value='';render();loteTela(mes);
    avisa(`${rt.ns.length} recibo(s) conferidos um a um com a Receita.`+(rt.falta.length?` ${rt.falta.length} não voltaram (${rt.falta.map(e=>e.p.nome.split(' ')[0]+' '+brl(e.v)).join(', ')}): voltaram para "falta recibo" e saem no próximo arquivo.`:''));return}
  if(ns.length!==l.linhas&&!confirm(`A lista da Receita tem ${ns.length} recibo(s), mas o arquivo tinha ${l.linhas}. Confira no Carnê-Leão antes. Confirmar mesmo assim?`))return;
  const r=await sb.from('lotes').update({confirmado_em:new Date().toISOString(),recibos:ns}).eq('id',l.id).select().single();
  if(falhou(r,'confirmar os recibos'))return;
  Object.assign(l,r.data);$('f-receita').value='';render();loteTela(mes);avisa(`${ns.length} recibo(s) confirmado(s) pela Receita.`);};
$('b-emitidos').onclick=()=>fechaLote('recibos',$('f-mes').value,recibos($('f-mes').value).flatMap(r=>r.ids));

// ---------- Nota fiscal (supabase/060): mesmo molde do recibo. A nota (NFS-e) sai no portal do Emissor Nacional; aqui ficam a planilha do mês,
// a trava contra nota em duplicidade (pagamento já incluído) e a confirmação com os NÚMEROS que o portal devolveu. Só para quem tem CNPJ.
const notasPend=mes=>pagos().filter(a=>a.data.startsWith(mes)&&!a.nota_lote_id);
const notasLinhas=mes=>notasMes({atendimentos:notasPend(mes).map(a=>{const p=pacDe(a.paciente_id);return {data:a.data,paciente:p.nome,cpf:p.cpf,cpf_pagador:p.cpf_pagador,valor:a.valor,pago:a.pago}})},mes,S.prof.ocupacao);
const numerosNota=t=>[...new Set(String(t).split(/[\s;]+/).filter(x=>/^\d{1,15}$/.test(x)||/^\d{50}$/.test(x)))];
function notasTela(mes){const card=$('f-nf');if(!card)return;card.hidden=!S.prof.cnpj;if(!S.prof.cnpj)return;
  const pend=notasPend(mes),tot=pend.reduce((s,a)=>s+ +a.valor,0),ls=S.lotes.filter(l=>l.tipo==='notas'&&l.mes===mes);
  $('f-nf-resumo').innerHTML=`<div class="sub">${pend.length?`<b>${pend.length}</b> pagamento(s) sem nota neste mês, ${brl(tot)}.`:'Nenhum pagamento sem nota neste mês.'} A nota é emitida no portal do Emissor Nacional (gov.br), uma por pagamento.</div>`;
  $('f-nf-lotes').innerHTML=ls.length?ls.map(l=>`<div class="item"><span>${new Date(l.criado_em).toLocaleDateString('pt-BR')} · ${l.linhas} nota(s)${l.confirmado_em&&l.notas?': '+esc(l.notas.slice(0,6).join(', '))+(l.notas.length>6?'…':''):''}</span>
    <span class="pill ${l.confirmado_em?'':'pend'}">${l.confirmado_em?'confirmado em '+new Date(l.confirmado_em).toLocaleDateString('pt-BR'):'planilha gerada, falta confirmar os números'}</span>${l.confirmado_em?'':` <button class="small" data-nfdesf="${l.id}" type="button">Desfazer este lote</button>`}</div>`).join(''):'<div class="sub">Nenhum lote de notas neste mês.</div>';}
$('f-nf-lotes').onclick=async e=>{const id=e.target.dataset&&e.target.dataset.nfdesf;if(!id)return;
  const l=S.lotes.find(x=>x.id===id);if(!l||l.confirmado_em){avisa('Lote já confirmado: as notas existem no portal e não se desfaz aqui.',true);return}
  if(!confirm('Desfazer este lote? Os pagamentos voltam para a fila de notas do mês.'))return;
  if(falhou(await sb.from('lotes').delete().eq('id',id),'desfazer o lote'))return;
  S.lotes=S.lotes.filter(x=>x.id!==id);S.at.forEach(a=>{if(a.nota_lote_id===id)a.nota_lote_id=null});render();notasTela(l.mes);avisa('Lote desfeito: os pagamentos voltaram para a fila de notas.')};
$('b-nf-baixar').onclick=()=>{const mes=$('f-mes').value,l=notasLinhas(mes);if(!l.length){avisa('Nada novo para nota neste mês.');return}
  const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  baixa('notas-'+mes+'.csv',['Data do pagamento','Tomador (quem pagou)','CPF do tomador','CPF do paciente','Valor','Item da LC 116','Código de tributação nacional (cTribNac)','NBS','Descrição'].map(q).join(';')+'\r\n'
    +l.map(x=>[dBR(x.data),x.tomador,x.cpf,x.paciente_cpf,vcsv(+x.valor),x.servico,x.trib,x.nbs,x.descricao].map(q).join(';')).join('\r\n'))};
$('b-nf-emitidas').onclick=()=>{const mes=$('f-mes').value;fechaLote('notas',mes,notasPend(mes).map(a=>a.id))};
$('b-nf-confirmar').onclick=async()=>{const mes=$('f-mes').value,ns=numerosNota($('f-nf-num').value);
  const l=S.lotes.filter(x=>x.tipo==='notas'&&x.mes===mes&&!x.confirmado_em).sort((a,b)=>a.criado_em.localeCompare(b.criado_em))[0];
  if(!l){avisa('Não há lote de notas deste mês esperando confirmação. Gere a planilha e marque como incluídos antes.',true);return}
  if(!ns.length){avisa('Não achei números de nota no texto colado (só os números das notas, um por linha).',true);return}
  if(ns.length!==l.linhas&&!confirm(`Você colou ${ns.length} número(s), mas o lote tinha ${l.linhas} nota(s). Confira no portal antes. Confirmar mesmo assim?`))return;
  const r=await sb.from('lotes').update({confirmado_em:new Date().toISOString(),notas:ns,linhas:ns.length}).eq('id',l.id).select().single();
  if(falhou(r,'confirmar as notas'))return;Object.assign(l,r.data);
  await sb.from('pedidos').update({situacao:'feito',entregue_em:new Date().toISOString()}).eq('profissional_id',S.prof.id).eq('tipo','nota').in('situacao',['novo','conversando','emitindo']);
  $('f-nf-num').value='';render();notasTela(mes);avisa(`${ns.length} nota(s) confirmada(s) com os números do portal.`)};

// ---------- Ajustes ----------
function cfgTela(){const c=S.prof;$('c-nome').value=c.nome;$('c-cpf').value=fmtCpf(c.cpf);$('c-ocup').value=c.ocupacao;$('c-reg').value=c.registro;$('c-desc').value=c.descricao;}
$('f-cfg').onsubmit=async e=>{e.preventDefault();const cpf=so($('c-cpf').value);
  if(cpf&&!cpfOk(cpf)){avisa('CPF da profissional inválido.',true);return}
  const novo={nome:$('c-nome').value.trim(),cpf,ocupacao:$('c-ocup').value,registro:$('c-reg').value.trim(),descricao:$('c-desc').value.trim()||'Servicos de Fisioterapia'};
  if(falhou(await sb.from('profissionais').update(novo).eq('id',S.prof.id),'salvar os dados'))return;
  Object.assign(S.prof,novo);render();avisa('Dados salvos.');};
async function acessosTela(){
  const souDono=S.prof.papel==='dono';
  $('b-assessor').disabled=!souDono;
  const r=await sb.from('acessos').select('user_id,papel').eq('profissional_id',S.prof.id);
  if(r.error)return;
  const assessores=r.data.filter(x=>x.papel==='assessor');
  $('l-acessos').innerHTML=assessores.length?assessores.map(x=>`<div class="item"><span class="sub">Assessor com acesso</span>${souDono?`<button class="small" data-tirar="${x.user_id}" type="button">Tirar acesso</button>`:''}</div>`).join('')
    :'<div class="sub">Nenhum assessor com acesso.</div>';
}
$('b-assessor').onclick=async()=>{const em=$('as-email').value.trim();if(!em)return;
  const r=await sb.rpc('dar_acesso_assessor',{prof:S.prof.id,email_assessor:em});
  if(r.error){avisa(/conta/.test(r.error.message)?'Essa pessoa ainda não entrou no app. Peça para ela entrar uma vez.':'Não consegui dar o acesso.',true);return}
  $('as-email').value='';acessosTela();avisa('Acesso dado.');};
$('b-bkp').onclick=()=>copia(JSON.stringify({profissional:S.prof,pacientes:S.pac,atendimentos:S.at,despesas:S.desp,lotes:S.lotes}));

// ---------- 2º fator (auditoria S5): aplicativo autenticador, TOTP do Supabase ----------
$('t-mfa').onsubmit=async e=>{e.preventDefault();
  const f=await sb.auth.mfa.listFactors(), x=f.data&&f.data.totp[0];
  if(!x){avisa('Nenhum 2º fator ligado nesta conta.',true);return}
  const r=await sb.auth.mfa.challengeAndVerify({factorId:x.id,code:so($('mfa-cod').value)});
  if(r.error){avisa('Código errado ou vencido. Use os 6 números do APLICATIVO autenticador (não o do e-mail), confira a hora do celular e digite o número novo.',true);return}
  $('mfa-cod').value='';entrar(true);};
let novoFator=null;
async function mfaTela(){
  const f=await sb.auth.mfa.listFactors();if(f.error)return;
  const ligado=f.data.totp.length>0; // a lista totp só traz os confirmados
  $('mfa-sit').textContent=ligado?'Ligado: o painel pede o código do aplicativo autenticador a cada entrada.'
    :'Desligado. Com ele, quem descobrir a senha do seu e-mail não entra no painel. Obrigatório para a equipe.';
  $('mfa-ligar').hidden=ligado;$('mfa-desligar').hidden=!ligado||EQUIPE||PROFS.some(p=>p.papel==='assessor');$('mfa-novo').hidden=true;$('adm-mfa').hidden=!(EQUIPE&&!ligado);
}
$('mfa-ligar').onclick=async()=>{
  const f=await sb.auth.mfa.listFactors(); // cadastro que ficou pela metade impede um novo
  for(const x of (f.data&&f.data.all||[]).filter(x=>x.status!=='verified'))await sb.auth.mfa.unenroll({factorId:x.id});
  const r=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Lado a Lado Saúde'});
  if(falhou(r,'começar o 2º fator'))return;
  novoFator=r.data.id;$('mfa-qr').src=r.data.totp.qr_code;$('mfa-chave').value=r.data.totp.secret;$('mfa-novo').hidden=false;$('mfa-ligar').hidden=true;};
$('mfa-confirma').onclick=async()=>{
  const r=await sb.auth.mfa.challengeAndVerify({factorId:novoFator,code:so($('mfa-cod2').value)});
  if(r.error){avisa('Código errado. Confira a hora do celular e digite o código novo.',true);return}
  $('mfa-cod2').value='';novoFator=null;if(!$('t-obrig').hidden){location.reload();return}mfaTela();avisa('2º fator ligado. Sem o celular com o aplicativo, só o suporte técnico destrava a entrada.');};
$('mfa-desligar').onclick=async()=>{if(!confirm('Desligar o 2º fator? O painel volta a abrir só com o link do e-mail.'))return;
  const f=await sb.auth.mfa.listFactors(), x=f.data&&f.data.totp[0];if(!x)return;
  if(falhou(await sb.auth.mfa.unenroll({factorId:x.id}),'desligar o 2º fator'))return;await sb.auth.refreshSession();mfaTela();avisa('2º fator desligado.');};

// ---------- Administração (supabase/010): situação das contas, conselho, convites e carteira do contador ----------
const SIT={teste:'em teste',ativa:'ativa',pausada:'pausada',leitura:'só leitura',cancelada:'cancelada'};   // 13/12/2026: 'pausada' (pausa assistida, 219-222) aparece como situação própria
const OCUP={'231':'Fisioterapeuta','255':'Psicólogo(a)','230':'Fonoaudiólogo(a)','232':'Terapeuta ocupacional','226':'Dentista','225':'Médico(a)'};
// Cobranças (supabase/013): a última de cada profissional; teste vencido com cobrança aberta há até 10 dias segue em teste
let COBS={};
// Negócio (8a da Onda 2, app/metricas.js): só lê as cobranças PAGAS; a conta mora na função pura metricasNegocio (testes/metricas-negocio.test.js)
async function metricasTela(){const box=document.getElementById('adm-met');if(!box)return;
  const r=await sb.from('cobrancas').select('profissional_id,valor,vencimento,status,asaas_id').eq('status','paga').order('vencimento');
  if(r.error){box.innerHTML='<div class="sub">Não consegui ler as cobranças agora.</div>';return}
  const m=metricasNegocio({cobrancas:r.data||[],profs:profsUnicos(),hoje:hojeISO(),gastos:{}});
  if(m.vazio){box.innerHTML='<div class="sub">'+m.motivo+'</div>';return}
  const pct=x=>x==null?'—':(x*100).toFixed(1).replace('.',',')+'%',it=(a,b,n)=>`<div class="item"><div>${a}${n?`<div class="sub">${n}</div>`:''}</div><div class="num">${b}</div></div>`;
  box.innerHTML=[it('Pagantes em '+m.mes,m.pagantes),it('Receita mensal recorrente (MRR)',brl(m.mrr)),it('Receita média por pagante (ARPA)',m.arpa==null?'—':brl(m.arpa)),
    it('Novos / perdidos no mês',m.novos+' / '+m.perdidos),it('Churn do mês',pct(m.churn)),it('Churn médio dos 3 últimos meses',pct(m.churn3)),
    it('LTV',m.ltv==null?'—':brl(m.ltv),m.motivos.ltv||''),it('CAC',m.cac==null?'—':brl(m.cac),m.motivos.cac||'')].join('')}
async function cobsCarrega(){const r=await sb.from('cobrancas').select('profissional_id,valor,vencimento,status,link').neq('status','cancelada').order('vencimento');
  if(!r.error){COBS={};r.data.forEach(c=>COBS[c.profissional_id]=c)}}
const cobAberta=p=>{const c=COBS[p.id],d=new Date(Date.now()-10*864e5).toISOString().slice(0,10);return c&&['pendente','vencida'].includes(c.status)&&c.vencimento>=d};
const sitEf=p=>p.situacao==='teste'&&p.teste_ate&&p.teste_ate<hojeISO()&&!cobAberta(p)?'leitura':p.situacao||'ativa'; // igual a situacao_efetiva do banco
const PLANO={'':'sem plano',essencial:'Essencial',completo:'Completo',contador:'Com contador',empresa:'Empresa'};
const profsUnicos=()=>[...new Map(PROFS.map(p=>[p.id,p])).values()];
function admTela(){
  const em7=new Date(Date.now()+7*864e5).toISOString().slice(0,10), todos=profsUnicos();
  const F={conferir:p=>!p.conselho_ok&&sitEf(p)!=='cancelada',procuracao:p=>p.procuracao!=='conferida'&&sitEf(p)!=='cancelada',teste:p=>sitEf(p)==='teste',vence:p=>sitEf(p)==='teste'&&p.teste_ate<=em7,
    ativa:p=>sitEf(p)==='ativa',leitura:p=>sitEf(p)==='leitura',cancelada:p=>sitEf(p)==='cancelada'};
  $('adm-kpi').innerHTML=[['Em teste','teste'],['Ativas','ativa'],['Conselho a conferir','conferir']]
    .map(([n,k])=>`<div class="kpi"><span class="sub">${n}</span><b>${todos.filter(F[k]).length}</b></div>`).join('');
  const ps=todos.filter(F[$('adm-filtro').value]||(()=>true)).sort((a,b)=>(b.criado_em||'').localeCompare(a.criado_em||''));
  const op=(o,v)=>Object.entries(o).map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('');
  $('adm-lista').innerHTML=ps.length?ps.map(p=>{const s=sitEf(p), zap=p.telefone?`https://wa.me/55${so(p.telefone)}?text=${encodeURIComponent(`Olá, ${(p.nome||'').split(' ')[0]}! Aqui é da Assessoria Lado a Lado, da Lado a Lado Saúde.`)}`:'';
    return `<div class="item"><div><b>${esc(p.nome||'(sem nome)')}</b><div class="meta">${esc(OCUP[p.ocupacao]||'')}${p.registro?' · '+esc(p.registro):''}${p.cidade?' · '+esc(p.cidade):''}</div>
      <div class="meta">${[p.email&&esc(p.email),p.telefone&&fmtTel(p.telefone)].filter(Boolean).join(' · ')||'sem contato'}</div>
      ${p.plano_pedido||COBS[p.id]||p.fundadora?`<div class="meta">${[p.plano_pedido&&`pediu ${PLANO[p.plano_pedido]} (${p.ciclo||'mensal'})`,p.fundadora&&'fundadora −30%',
        COBS[p.id]&&`cobrança ${brl(+COBS[p.id].valor)} · vence ${dBR(COBS[p.id].vencimento).slice(0,5)} · ${COBS[p.id].status}`].filter(Boolean).join(' · ')}</div>`:''}</div>
      ${p.pretende_cnpj||p.aceita_novidades?`<div class="meta">${[p.pretende_cnpj&&`CNPJ em 2027: ${{sim:'pretende',talvez:'talvez',nao:'não pretende'}[p.pretende_cnpj]}`,p.aceita_novidades&&'aceita novidades no zap'].filter(Boolean).join(' · ')}</div>`:''}</div>
      <div style="text-align:right"><span class="pill ${s==='ativa'?'':'pend'}">${SIT[s]}${s==='teste'&&p.teste_ate?' até '+dBR(p.teste_ate).slice(0,5):''}</span><div class="meta">${p.conselho_ok?'conselho conferido':'conselho a conferir'}</div>${p.origem?`<div class="meta">origem: ${esc(p.origem)}</div>`:''}${p.ciclo?`<div class="meta">ciclo: ${esc(p.ciclo)}</div>`:''}${(p.formas_atuacao||[]).length?`<div class="meta">atua: ${esc(p.formas_atuacao.join(', ').replace(/_/g,' '))}</div>`:''}<div class="meta">${PROC[p.procuracao||'pendente']}</div>${p.cnpj?`<div class="meta">CNPJ · nota: ${p.nfse_acesso==='a1'?(p.cert_validade?`A1 até ${dBR(p.cert_validade)}${p.cert_validade<=dISO(new Date(Date.now()+30*864e5))?' ⚠️ vence':''}`:'A1 sem validade'):p.nfse_acesso==='gov'?'login gov.br':'acesso não informado'}${p.simples_codigo_em?' · código do Simples ok':' · sem código do Simples'}</div>`:''}</div>
      <div style="grid-column:1/-1" class="btns">${zap?`<a class="btn" target="_blank" rel="noopener" href="${zap}">WhatsApp</a>`
          :`<input data-fone-in="${p.id}" inputmode="tel" placeholder="WhatsApp com DDD" style="width:auto;max-width:170px;padding:6px 8px"><button class="small" data-fone="${p.id}" type="button">Salvar WhatsApp</button>`}
        ${p.drive_contas&&/^https:\/\/drive\.google\.com\//.test(p.drive_contas)?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.drive_contas)}" title="Pasta do Drive dela com as contas fixas (item 31)">Contas no Drive</a>`:''}
        ${p.situacao==='pausada'?`<button class="small" data-retomar="${p.id}" type="button" title="Retoma a conta e fecha o pedido; a cobrança no Asaas é retomada por você">Retomar plano (assistido)</button>`:p.situacao==='ativa'&&p.plano?`<button class="small" data-pausar="${p.id}" type="button" title="Pausa a conta por 60 dias; pause também a cobrança no Asaas">Pausar plano (60 dias)</button>`:''}
        ${p.asaas_assinatura?`<button class="small" data-cobcancela="${p.id}" type="button" title="Encerra a assinatura no Asaas e cancela as cobranças em aberto. Não muda a situação da conta.">Cancelar assinatura (Asaas)</button>`:''}
        <button class="small" data-cobestorna="${p.id}" type="button" title="Estorna no Asaas a última cobrança PAGA (valor total). Estorno parcial: faça no Asaas.">Estornar última cobrança paga</button>
        <input data-excl-motivo="${p.id}" placeholder="Motivo da exclusão (10 letras ou mais)" style="width:auto;max-width:230px;padding:6px 8px" aria-label="Motivo da exclusão da conta"><button class="small" data-excluir="${p.id}" type="button" title="Exclusão formal LGPD: encerra a conta e anonimiza contato e perfil. Os lançamentos ficam pela guarda fiscal.">Excluir conta (LGPD)</button>
        <button class="small" data-conselho="${p.id}" type="button">${p.conselho_ok?'Desfazer conferência':'Conselho conferido'}</button>
        <select data-sit="${p.id}" style="width:auto;padding:6px 8px" aria-label="Situação">${op(Object.fromEntries(Object.entries(SIT).filter(([k])=>k!=='pausada'||p.situacao==='pausada')),p.situacao||'ativa')}</select>
        <select data-plano="${p.id}" style="width:auto;padding:6px 8px" aria-label="Plano">${op(PLANO,p.plano||'')}</select>
        <button class="small" data-proc="${p.id}" type="button">${p.procuracao==='conferida'?'Desfazer procuração':'Procuração conferida'}</button>
        <label class="sub" style="display:inline-flex;gap:4px;align-items:center">Validade da procuração <input type="date" data-procate="${p.id}" value="${esc(p.procuracao_ate||'')}" style="width:auto;padding:6px 8px" aria-label="Validade da procuração"></label>
        <button class="small" data-procsal="${p.id}" type="button">Salvar validade</button>
        <button class="small" data-pin="${p.id}" type="button">Zerar PIN</button>
        ${p.cnpj?`<button class="small" data-simples="${p.id}" type="button">${p.simples_codigo_em?'Desfazer código do Simples':'Código do Simples recebido'}</button>`:''}
        <button class="small" data-fundadora="${p.id}" type="button">${p.fundadora?'Tirar fundadora':'Fundadora −30%'}</button>
        ${s==='teste'||s==='leitura'?`<button class="small" data-mais30="${p.id}" type="button">+30 dias de teste</button>`:''}</div></div>`}).join('')
    :'<div class="sub">Nenhuma profissional neste filtro.</div>';
  $('ct-prof').innerHTML=todos.map(p=>`<option value="${p.id}">${esc(p.nome||'(sem nome)')}</option>`).join('');
}
$('adm-filtro').onchange=admTela;
// Pedidos (supabase/016): quero conversar sobre CNPJ e aviso de procuração feita
const PROC={pendente:'procuração pendente',enviada:'procuração a conferir',conferida:'procuração conferida'};
const SERVNOME={ir:'Imposto de Renda',cnpj_avulso:'Abertura de CNPJ (avulsa)',cnpj_plano12:'Abertura de CNPJ com o plano Empresa de 12 meses',redes:'Presença nas redes',redes_base:'Presença nas redes: Base',redes_completa:'Presença nas redes: Completa',apoio:'Consultoria de apoio',apoio_diag:'Consultoria: Diagnóstico',apoio_plano:'Consultoria: Plano de ação',apoio_pacote:'Consultoria: Pacote Diagnóstico + Plano',apoio_acomp:'Consultoria: Acompanhamento mensal'};
const PSIT={novo:'novo',conversando:'conversando',emitindo:'emitindo',feito:'feito (entregue)',nao_consegui:'não consegui (motivo)',desistiu:'desistiu'},PTIPO={servico:'SERVIÇO À PARTE',recibo:'PEDIDO DE RECIBO (prazo 1 dia útil)',nota:'PEDIDO DE NOTA FISCAL (prazo 1 dia útil)',cnpj:'Quero conversar: CNPJ',procuracao:'Fiz a procuração',suporte:'Suporte (responder em 1 dia útil)'};
// Andamento da declaração do IR (SQL 066): a equipe escolhe o estado e guarda o número do recibo. Só a equipe escreve (RLS).
async function irEqTela(){const c=$('ir-card');if(!c||!EQUIPE)return;const sel=$('ir-ano-eq');if(!sel.options.length){const a=new Date().getFullYear();sel.innerHTML=[a,a-1,a-2].map(x=>`<option${x===a-1?' selected':''}>${x}</option>`).join('')}
  const ano=+sel.value,r=await sb.from('ir_declaracao').select('*').eq('ano',ano);if(r.error){c.hidden=true;return}c.hidden=false;
  const por=Object.fromEntries((r.data||[]).map(x=>[x.profissional_id,x])),E={nao_iniciada:'Não iniciada',em_andamento:'Em andamento',transmitida:'Transmitida'};
  $('ir-lista').innerHTML=PROFS.filter(p=>!['cancelada','excluida'].includes(p.situacao||'')).map(p=>{const x=por[p.id]||{estado:'',recibo:''};
    return `<div class="item"><div><b>${esc(p.nome)}</b></div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select data-irest="${p.id}" style="width:auto;padding:6px 8px" aria-label="Estado da declaração de ${esc(p.nome)}"><option value="">(sem registro)</option>${Object.entries(E).map(([k,n])=>`<option value="${k}"${k===x.estado?' selected':''}>${n}</option>`).join('')}</select>
      <input data-irrec="${p.id}" value="${esc(x.recibo||'')}" placeholder="Nº do recibo" maxlength="40" style="width:11em" aria-label="Número do recibo"><button type="button" class="small" data-irsal="${p.id}">Salvar</button></div></div>`}).join('')}
// Pedidos do titular (LGPD, 21/11/2026): antes a tabela existia e nenhuma tela a mostrava. Só a equipe lê (RLS).
async function lgpdTela(){const c=$('lg-card');if(!c)return;const r=await sb.from('pedidos_titular').select('*').in('situacao',['aberto','em_analise']).order('prazo_ate',{ascending:true}).limit(50);
  if(r.error){c.hidden=true;return}c.hidden=false;const nome=id=>(PROFS.find(p=>p.id===id)||{}).nome||'(profissional)',T={excluir:'Exclusão dos dados',exportar:'Cópia dos dados'};
  $('lg-lista').innerHTML=r.data.length?r.data.map(x=>{const dias=x.prazo_ate?Math.ceil((new Date(x.prazo_ate)-new Date())/86400000):null,atraso=dias!==null&&dias<0;
    return `<div class="item"><div><b>${esc(nome(x.profissional_id))}</b><div class="sub">${T[x.tipo]||esc(x.tipo)} · pedido em ${new Date(x.criado_em).toLocaleDateString('pt-BR')} · ${dias===null?'sem prazo':atraso?'<b>PRAZO ESTOURADO há '+(-dias)+' dia(s)</b>':'faltam '+dias+' dia(s)'}</div></div><button type="button" class="small" data-lgpd="${x.id}">Marcar atendido</button></div>`}).join(''):'<div class="sub">Nenhum pedido aberto.</div>'}
async function pedTela(){lgpdTela();irEqTela();const f=$('adm-ped-filtro').value;let q=sb.from('pedidos').select('*').order('criado_em',{ascending:false}).limit(100);
  if(f==='aberto')q=q.in('situacao',['novo','conversando','emitindo']);const ft=($('adm-ped-tipo')||{}).value;if(ft)q=q.eq('tipo',ft);const r=await q;if(r.error){$('adm-ped-card').hidden=true;return}
  if(f==='aberto'){const p=await sb.from('pedido_item').select('pedido_id').eq('situacao','emitido');const falta=[...new Set(((p&&p.data)||[]).map(i=>i.pedido_id))].filter(id=>id&&!r.data.some(x=>x.id===id));
    if(falta.length){let q2=sb.from('pedidos').select('*').in('id',falta);if(ft)q2=q2.eq('tipo',ft);const mais=await q2;if(mais.data)r.data=r.data.concat(mais.data.filter(x=>!r.data.some(y=>y.id===x.id)))}}
  await pedItens(r.data.filter(x=>x.tipo==='recibo').map(x=>x.id));
  const nome=id=>(PROFS.find(p=>p.id===id)||{}).nome||'(profissional)',op=v=>Object.entries(PSIT).map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('');
  $('adm-ped').innerHTML=r.data.length?r.data.map(x=>`<div class="item"><div><b>${esc(nome(x.profissional_id))}</b><div class="meta">${PTIPO[x.tipo]} · pelo ${x.origem} · ${new Date(x.criado_em).toLocaleDateString('pt-BR')}</div>
      ${['recibo','nota'].includes(x.tipo)&&!['feito','nao_consegui','desistiu'].includes(x.situacao)?`<input data-motivo="${x.id}" placeholder="Se não conseguir: motivo e nova previsão (vai ao zap dela)" aria-label="Motivo" style="width:100%;margin-top:6px">`:''}${x.motivo?`<div class="meta">Motivo: ${esc(x.motivo)}</div>`:''}
      ${['recibo','nota'].includes(x.tipo)&&x.prazo_ate&&!['feito','nao_consegui','desistiu'].includes(x.situacao)?`<div class="meta"><b>${(()=>{const h=(new Date(x.prazo_ate)-Date.now())/36e5;return h<0?'PRAZO ESTOURADO há '+Math.ceil(-h)+' h':'Faltam '+Math.floor(h)+' h para o prazo'})()}</b> (até ${new Date(x.prazo_ate).toLocaleString('pt-BR')})</div>`:''}
      ${x.tipo==='servico'?`<div class="meta"><b>${esc(SERVNOME[x.servico]||x.servico||'')}</b>${x.valor!=null?' · '+brl(+x.valor):' · valor sob consulta'}${x.aceite_em?' · aceitou a condição em '+new Date(x.aceite_em).toLocaleDateString('pt-BR'):''}</div>${/^(apoio|redes)/.test(x.servico||'')?`<details class="meta" data-qprof="${x.profissional_id}"><summary>Ver o questionário dela</summary><div data-qbox="${x.profissional_id}" class="sub" style="white-space:pre-wrap">Carregando…</div></details>`:''}`:''}
      ${x.obs&&x.tipo==='suporte'?`<div class="meta" style="white-space:pre-wrap">${esc(x.obs)}</div>`+bibForm(x):''}
      ${x.media?`<div class="meta">média ${brl(+x.media)}/mês · economia estimada ${brl(+x.economia||0)}/mês</div>`:''}${pedItensHtml(x)}</div>
      <div><select data-ped="${x.id}" style="width:auto;padding:6px 8px" aria-label="Situação do pedido">${op(x.situacao)}</select></div></div>`).join('')
    :'<div class="sub">Nenhum pedido aberto.</div>'}
// ---------- Itens do pedido (supabase/113): registrar a emissão com o PDF, recusar com motivo e mandar os PDFs pelo zap ----------
const PIS={solicitado:'a emitir',emitido:'emitido, falta enviar',entregue:'entregue',recusado:'recusado'};
let PITENS={},PFECH={};
async function pedItens(ids){PITENS={};PFECH={};if(!ids.length)return;
  const [i,f]=await Promise.all([sb.from('pedido_item').select('*').in('pedido_id',ids).order('data'),sb.from('pedido_fechamento').select('*').in('pedido_id',ids)]);
  if(i.error){console.warn('[rs] itens do pedido',i.error);return}
  (i.data||[]).forEach(x=>(PITENS[x.pedido_id]=PITENS[x.pedido_id]||[]).push(x));((f&&f.data)||[]).forEach(x=>PFECH[x.pedido_id]=x)}
function pedItensHtml(x){const L=PITENS[x.id];if(!L)return '';const f=PFECH[x.id]||{},n=s=>L.filter(i=>s.includes(i.situacao)).length;
  return `<div class="meta" style="margin-top:8px"><b>${esc(f.referencia||'')}</b> · ${n(['emitido','entregue'])} de ${L.length} emitidos · ${n(['recusado'])} recusado(s) · ${n(['entregue'])} entregue(s)${f.fechamento?' · '+esc(f.fechamento):''}</div>`
    +L.map(i=>{const semPdf=i.tipo_documento==='recibo'&&(i.situacao==='solicitado'||(i.situacao==='emitido'&&!i.pdf_nome)),quem=esc(i.paciente);
      return `<div data-pi="${i.id}" style="border-top:1px solid rgba(127,127,127,.3);padding:8px 0"><div>${quem} · ${dBR(i.data)} · ${brl(+(i.valor_emitido||i.valor))}</div>
        <div class="meta">${PIS[i.situacao]||esc(i.situacao)}${i.pdf_nome?' · '+esc(i.pdf_nome):''}${i.motivo?' · '+esc(i.motivo):''}</div>
        ${semPdf?`<input type="file" accept="application/pdf" data-pi-pdf="${i.id}" aria-label="PDF do recibo de ${quem}" style="width:100%;margin-top:4px">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><input data-pi-valor="${i.id}" inputmode="decimal" placeholder="Valor emitido, só se for outro" aria-label="Valor emitido de ${quem}" style="width:15em"><button type="button" class="small" data-pi-emitir="${i.id}">Registrar emissão</button></div>`:''}
        ${i.situacao==='solicitado'?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><input data-pi-motivo="${i.id}" placeholder="Motivo da recusa (ela recebe)" aria-label="Motivo da recusa de ${quem}" maxlength="300" style="flex:1;min-width:12em"><button type="button" class="small" data-pi-recusar="${i.id}">Recusar</button></div>`:''}</div>`}).join('')
    +(L.some(i=>i.situacao==='emitido'&&i.pdf_nome)?`<button type="button" class="small" data-pi-enviar="${x.id}" style="margin-top:6px">Enviar os PDFs pelo zap</button><div class="meta">Vão os PDFs guardados do mês desta profissional.</div>`:'')}
const piCampo=(k,id)=>document.querySelector(`[data-pi-${k}="${id}"]`);
async function piEmitir(i){const f=piCampo('pdf',i.id).files[0];if(!f){avisa('Escolha o PDF do recibo deste item.',true);return}
  if(!/\.pdf$/i.test(f.name)){avisa('O arquivo precisa ser PDF.',true);return}
  const txt=piCampo('valor',i.id).value.trim(),v=txt?(txt.includes(',')?num(txt):Number(txt)):null;
  if(txt&&!(v>0)){avisa('Valor emitido inválido. Escreva como 180,00.',true);return}
  const nome=f.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w.\-]+/g,'_').slice(-200),mes=i.data.slice(0,7);
  // dois itens com o mesmo nome de arquivo no mesmo mês: o segundo apagaria o PDF do primeiro
  const rep=await sb.from('pedido_item').select('id,data').eq('profissional_id',i.profissional_id).eq('pdf_nome',nome);
  if(falhou(rep,'conferir o nome do PDF'))return;
  if((rep.data||[]).some(o=>o.id!==i.id&&String(o.data).slice(0,7)===mes)){avisa('Outro recibo deste mês já usa o arquivo '+nome+'. Renomeie o PDF e escolha de novo.',true);return}
  const u=await sb.storage.from('recibos').upload(`${i.profissional_id}/${mes}/${nome}`,f,{upsert:true,contentType:'application/pdf'});
  if(falhou(u,'guardar o PDF'))return;
  const r=await sb.rpc('pedido_item_emitir',{p_item:i.id,p_pdf_nome:nome,p_valor_emitido:v});
  if(falhou(r,'registrar a emissão (o PDF ficou guardado)'))return;
  // a tela do fechamento já pode estar com esta profissional: marca o atendimento como emitido para não entrar em outro lote
  if(i.atendimento_id){const a=await sb.from('atendimentos').select('id,lote_id').eq('id',i.atendimento_id).maybeSingle(),x=S.at.find(y=>y.id===i.atendimento_id);if(x&&a.data&&a.data.lote_id)x.lote_id=a.data.lote_id}
  await pedTela();avisa('Emissão registrada.')}
async function piRecusar(i){const m=piCampo('motivo',i.id).value.trim();if(m.length<5){avisa('Escreva o motivo da recusa.',true);return}
  if(falhou(await sb.rpc('pedido_item_recusar',{p_item:i.id,p_motivo:m}),'recusar o item'))return;await pedTela();avisa('Item recusado com o motivo.')}
async function piEnviar(pid){const L=(PITENS[pid]||[]).filter(i=>i.situacao==='emitido'&&i.pdf_nome);if(!L.length)return;
  let n=0,ensaio=false;for(const mes of [...new Set(L.map(i=>i.data.slice(0,7)))]){const r=await sb.functions.invoke('zap',{body:{acao:'pdfs',prof:L[0].profissional_id,mes}});
    if(r.error||!r.data||r.data.erro||r.data.motivo){avisa('O envio falhou: '+((r.data&&(r.data.erro||r.data.motivo))||'sem resposta'),true);return}
    ensaio=ensaio||!!r.data.ensaio;n+=r.data.enviados||0}
  await pedTela();avisa(ensaio?'WhatsApp oficial ainda não ligado: nada foi enviado e os itens seguem como "falta enviar".':`Enviados ${n} PDF(s) pelo WhatsApp.`)}
document.addEventListener('click',async e=>{const b=e.target,d=b.dataset||{},id=d.piEmitir||d.piRecusar,item=id&&Object.values(PITENS).flat().find(i=>i.id===id);
  if(!item&&!d.piEnviar)return;b.disabled=true;
  try{if(d.piEnviar)await piEnviar(d.piEnviar);else if(d.piEmitir)await piEmitir(item);else await piRecusar(item)}finally{b.disabled=false}});
$('adm-ped-filtro').onchange=pedTela;if($('adm-ped-tipo'))$('adm-ped-tipo').onchange=pedTela;
// Biblioteca do zap (reunião o contador consultor 31/10, itens 18-19, supabase/028): a resposta aprovada aqui passa a valer no zap para todas.
// Pergunta nova ("Biblioteca nova") é preparada com a fonte; uma pessoa aprova. Nada vai à cliente só com a IA.
const bibForm=x=>/Biblioteca nova/.test(x.obs)&&!['feito','desistiu'].includes(x.situacao)?`<details style="margin-top:6px"><summary class="meta">Responder e guardar na biblioteca</summary>
  <input data-bib-p="${x.id}" placeholder="Pergunta, sem nome de paciente" value="${esc((x.obs.match(/\] (.*)$/m)||[])[1]||'').replace(/\d{3,}/g,'…')}">
  <input data-bib-c="${x.id}" placeholder="Palavras-chave, separadas por vírgula (ex.: domicílio, unimed)">
  <textarea data-bib-r="${x.id}" rows="4" placeholder="Resposta que vai no zap (curta, com o que fazer)"></textarea>
  <input data-bib-f="${x.id}" placeholder="Fonte (lei, IN, Perguntas e Respostas IRPF nº)">
  <button type="button" class="small" data-bib="${x.id}">Aprovar e guardar</button></details>`:'';
// Lote (item 19): junta as perguntas novas abertas, sem números (CPF, telefone), num pedido para a IA preparar as respostas com a fonte
async function bibLote(){const r=await sb.from('pedidos').select('obs').eq('tipo','suporte').in('situacao',['novo','conversando']).ilike('obs','%Biblioteca nova%');
  if(falhou(r,'juntar as perguntas'))return;const qs=r.data.flatMap(x=>x.obs.split('\n').filter(l=>/Biblioteca nova\]/.test(l)).map(l=>l.replace(/^.*?\] /,'').replace(/\d{3,}/g,'…')));
  if(!qs.length){avisa('Nenhuma pergunta nova aberta.');return}
  const txt=`Prepare a resposta de cada pergunta abaixo para profissionais da saúde pessoa física (Receita Saúde, Carnê-Leão, livro-caixa). Para cada uma: palavras-chave, resposta curta para o WhatsApp (o que fazer) e a fonte oficial (lei, IN, Perguntas e Respostas IRPF). Se a resposta depender de parecer do contador, diga isso.\n\n`+qs.map((q,i)=>`${i+1}. ${q}`).join('\n');
  try{await navigator.clipboard.writeText(txt);avisa(`${qs.length} pergunta${qs.length===1?'':'s'} copiada${qs.length===1?'':'s'}: cole na IA, confira a fonte e aprove cada resposta aqui.`)}catch(e){prompt('Copie o texto:',txt)}}
if($('adm-bib-lote'))$('adm-bib-lote').onclick=bibLote;
document.addEventListener('click',async e=>{const id=(e.target.dataset||{}).bib;if(!id)return;const v=k=>document.querySelector(`[data-bib-${k}="${id}"]`).value.trim();
  const chaves=v('c').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),reg={pergunta:v('p'),chaves,resposta:v('r'),fonte:v('f')||null};
  if(!chaves.length||reg.resposta.length<10||reg.pergunta.length<3){avisa('Preencha a pergunta, as palavras-chave e a resposta.',true);return}
  if(falhou(await sb.from('biblioteca').insert(reg),'guardar na biblioteca'))return;
  await sb.from('pedidos').update({situacao:'feito',atualizado:new Date().toISOString()}).eq('id',id);pedTela();
  avisa('Guardada: o zap já responde essa pergunta. Mande a resposta a ela pelo WhatsApp.')});
async function admMuda(id,novo,msg){
  if(falhou(await sb.from('profissionais').update(novo).eq('id',id),'mudar a conta'))return;
  PROFS.filter(p=>p.id===id).forEach(p=>Object.assign(p,novo));admTela();avisa(msg);}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='ir-ano-eq')irEqTela()});
document.addEventListener('click',async e=>{const t=e.target.dataset||{};
  if(t.pausar||t.retomar){const id=t.pausar||t.retomar,p=PROFS.find(x=>x.id===id),pausa=!!t.pausar;
    if(!confirm(pausa?`Pausar o plano de ${p.nome}? A conta fica só para consulta por até 60 dias. Pause TAMBÉM a cobrança no Asaas.`:`Retomar o plano de ${p.nome}? Confirme antes que a cobrança no Asaas foi retomada.`))return;
    const r=await sb.rpc(pausa?'equipe_pausar_plano':'equipe_retomar_plano',{p_prof:id});
    if(r.error){avisa('Não consegui: '+r.error.message,true);return}
    Object.assign(p,pausa?{situacao:'pausada'}:{situacao:'ativa',pausa_desde:null,pausa_ate:null});admTela();avisa(pausa?'Plano pausado. Lembre de pausar a cobrança no Asaas.':'Plano retomado. Confira se a cobrança no Asaas voltou.')}
  // 14/12/2026 (Lote 16): cancelar assinatura, estornar e excluir conta, todos com confirmacao e so com a sessao da equipe (2o fator)
  if(t.cobcancela||t.cobestorna){const id=t.cobcancela||t.cobestorna,p=PROFS.find(x=>x.id===id),cancela=!!t.cobcancela;let corpo;
    if(cancela){if(!confirm(`Cancelar a ASSINATURA de ${p.nome} no Asaas? As cobranças em aberto serão canceladas. A situação da conta não muda.`))return;corpo={acao:'cancelar',prof:id}}
    else{const q=await sb.from('cobrancas').select('asaas_id,valor,vencimento').eq('profissional_id',id).eq('status','paga').order('vencimento',{ascending:false}).limit(1);
      const c=q.data&&q.data[0];if(q.error||!c||!c.asaas_id){avisa('Não achei cobrança paga para estornar.',true);return}
      if(!confirm(`Estornar ${brl(+c.valor)} (vencimento ${dBR(c.vencimento)}) de ${p.nome} no Asaas? O valor total volta ao cartão ou à conta dela.`))return;corpo={acao:'estornar',asaas_id:c.asaas_id,valor:+c.valor,motivo:'Estorno pedido pela equipe no painel'}}
    const ses=await sb.auth.getSession(),tk=ses&&ses.data&&ses.data.session&&ses.data.session.access_token;
    try{const r=await fetch(CONFIG.url+'/functions/v1/cobranca',{method:'POST',headers:{'Content-Type':'application/json',apikey:CONFIG.chave,Authorization:'Bearer '+tk},body:JSON.stringify(corpo)});const j=await r.json().catch(()=>({}));
      if(!r.ok){avisa('Não consegui: '+(j.erro||r.status),true);return}
      if(cancela)p.asaas_assinatura=null;admTela();avisa(cancela?'Assinatura cancelada no Asaas.':'Estorno enviado ao Asaas.')}catch(err){avisa('Sem conexão com o Asaas agora. Tente de novo.',true)}}
  if(t.excluir){const id=t.excluir,p=PROFS.find(x=>x.id===id),m=document.querySelector(`[data-excl-motivo="${id}"]`),motivo=m?m.value.trim():'';
    if(motivo.length<10){avisa('Escreva o motivo da exclusão (10 letras ou mais).',true);return}
    if(!confirm(`EXCLUIR a conta de ${p.nome}? Contato e perfil são anonimizados e os acessos caem. Os lançamentos ficam pela guarda fiscal. NÃO dá para desfazer. Antes, cancele a assinatura no Asaas.`))return;
    const r=await sb.rpc('equipe_executar_exclusao_profissional',{p_prof:id,p_motivo:motivo});
    if(r.error){avisa('Não consegui: '+r.error.message,true);return}
    Object.assign(p,{situacao:'cancelada',email:null,telefone:null});admTela();avisa('Conta encerrada. Storage na fila: '+((r.data&&r.data.storage_enfileirado)||0)+'. Guarda fiscal até '+((r.data&&r.data.guarda_fiscal_ate)||'sem lançamentos')+'.')}
  if(t.fundadora){const p=PROFS.find(x=>x.id===t.fundadora);admMuda(p.id,{fundadora:!p.fundadora},p.fundadora?'Desconto de fundadora retirado.':'Fundadora: 30% de desconto na próxima assinatura.')}
  if(t.proc){const p=PROFS.find(x=>x.id===t.proc),conf=p.procuracao!=='conferida';
    admMuda(p.id,{procuracao:conf?'conferida':'pendente'},conf?'Procuração conferida: já dá para emitir por ela.':'Procuração voltou para pendente.');
    if(conf)sb.from('pedidos').update({situacao:'feito',atualizado:new Date().toISOString()}).eq('profissional_id',p.id).eq('tipo','procuracao').in('situacao',['novo','conversando']).then(pedTela)}
  if(t.procsal){const p=PROFS.find(x=>x.id===t.procsal),i=document.querySelector(`[data-procate="${t.procsal}"]`),v=i&&i.value?i.value:null;
    if(v&&v<hojeISO()){avisa('A validade já passou. Confira a data da procuração no e-CAC.',true);return}
    admMuda(p.id,{procuracao_ate:v},v?'Validade da procuração guardada: o sistema avisa 30, 7 e 1 dia antes.':'Validade da procuração removida.')}
  if(t.irsal){const id=t.irsal,est=document.querySelector(`[data-irest="${id}"]`).value,rec=document.querySelector(`[data-irrec="${id}"]`).value.trim(),ano=+$('ir-ano-eq').value;
    if(!est){avisa('Escolha o estado da declaração.',true);return}if(est==='transmitida'&&!rec){avisa('Informe o número do recibo da declaração transmitida.',true);return}
    sb.from('ir_declaracao').upsert({profissional_id:id,ano,estado:est,recibo:rec||null},{onConflict:'profissional_id,ano'}).then(r=>{if(r.error)avisa('Não consegui salvar agora. Tente de novo.',true);else{avisa('Andamento da declaração guardado.');irEqTela()}})}
  if(t.lgpd){sb.from('pedidos_titular').update({situacao:'atendido',atendido_em:new Date().toISOString()}).eq('id',t.lgpd).then(r=>{if(r.error)avisa('Não consegui marcar agora. Tente de novo.',true);else{avisa('Pedido marcado como atendido.');lgpdTela()}})}
  if(t.simples){const p=PROFS.find(x=>x.id===t.simples);admMuda(p.id,{simples_codigo_em:p.simples_codigo_em?null:hojeISO()},p.simples_codigo_em?'Código do Simples desmarcado.':'Código do Simples marcado como recebido (guarde no cofre da Assessoria, nunca no Git).')}
  if(t.conselho){const p=PROFS.find(x=>x.id===t.conselho);admMuda(p.id,{conselho_ok:!p.conselho_ok},p.conselho_ok?'Conferência desfeita.':'Conselho marcado como conferido.')}
  if(t.fone){const f=so(document.querySelector(`[data-fone-in="${t.fone}"]`).value).replace(/^55(?=\d{10,11}$)/,'');
    if(!/^\d{10,11}$/.test(f)){avisa('WhatsApp com DDD, ex.: 27 99999-9999.',true);return}
    sb.rpc('prof_whatsapp',{p_prof:t.fone,p_fone:f}).then(r=>{if(falhou(r,'salvar o WhatsApp'))return;
      PROFS.filter(p=>p.id===t.fone).forEach(p=>p.telefone=f);admTela();avisa('WhatsApp salvo: o zap já reconhece este número.')})}
  if(t.pin&&confirm('Zerar o PIN desta profissional? Os aparelhos e o link antigo dela saem; você recebe um link NOVO para enviar a ela, e ela cria outro PIN por ele.'))
    sb.rpc('pin_zerar',{p_prof:t.pin}).then(async r=>{if(falhou(r,'zerar o PIN'))return;   // 04/12 (150): o link antigo é desligado e o banco devolve o novo
      const u=r.data?urlLink(r.data):'';try{if(u)await navigator.clipboard.writeText(u)}catch(e){console.error(e)}
      avisa(u?'PIN zerado. O link antigo foi desligado. Link novo (copiado, envie a ela): '+u:'PIN zerado: peça o link novo em "Link novo".')});
  if(t.mais30){const d=new Date(Math.max(Date.now(),new Date(PROFS.find(x=>x.id===t.mais30).teste_ate+'T12:00')));d.setDate(d.getDate()+30);
    admMuda(t.mais30,{situacao:'teste',teste_ate:d.toISOString().slice(0,10)},`Teste até ${d.toLocaleDateString('pt-BR')}.`)}});
document.addEventListener('change',e=>{const t=e.target.dataset||{};
  if(t.sit)admMuda(t.sit,{situacao:e.target.value},`Situação: ${SIT[e.target.value]}.`);
  if(t.plano!==undefined)admMuda(t.plano,{plano:e.target.value||null},'Plano salvo.');
  if(t.ped){const v=e.target.value,u={situacao:v,atualizado:new Date().toISOString()};
    // SLA 24 h (supabase/039): "feito" grava a entrega; "não consegui" exige o motivo, que a profissional recebe no zap
    if(v==='feito')u.entregue_em=new Date().toISOString();
    if(v==='nao_consegui'){const m=(document.querySelector(`[data-motivo="${t.ped}"]`)||{}).value||'';if(m.trim().length<5){avisa('Escreva o motivo antes (ex.: Receita fora do ar, previsão amanhã 10h).',true);pedTela();return}u.motivo=m.trim()}
    sb.from('pedidos').update(u).eq('id',t.ped).then(r=>{if(r.error&&/pedido nao fecha/.test(r.error.message||'')){avisa('Este pedido ainda não fecha: registre a emissão ou a recusa de cada item abaixo.',true);pedTela();return}if(!falhou(r,'mudar o pedido')){avisa('Pedido: '+PSIT[v]+'.');pedTela()}});return}
});
// Convite (29/11: "não pode passar despercebido"): confirmação fixa na tela, mensagem pronta para copiar e a lista do que já foi enviado
const CV_PAPEL={contador:'Contador',assessoria:'Assessoria'};
function cvDiz(t,err){const c=$('cv-ok');c.textContent=t;c.className='msg'+(err?' err':'');c.hidden=false}
async function cvEnvia(em){try{const {data}=await sb.auth.getSession();const r=await fetch(CONFIG.url+'/functions/v1/convite',{method:'POST',
  headers:{'Content-Type':'application/json',apikey:CONFIG.chave,Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({email:em})});return r.ok}catch(e){console.warn('[rs] convite',e);return false}}
async function convitesTela(){const box=$('cv-lista');if(!box)return;const r=await sb.from('convites').select('email,papel,criado_em,usado_em').order('criado_em',{ascending:false});
  if(r.error){box.innerHTML='<div class="sub">Não consegui carregar a lista de convites agora.</div>';return}
  const q=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  box.innerHTML=(r.data||[]).length?r.data.map(c=>`<div class="item" style="grid-template-columns:1fr;gap:2px"><b>${esc(c.email)}</b><div class="sub">${esc(CV_PAPEL[c.papel]||c.papel)} · convidado em ${q(c.criado_em)} · ${c.usado_em?'✅ convite usado em '+q(c.usado_em):'⏳ aguardando a pessoa entrar'}</div></div>`).join(''):'<div class="sub">Nenhum convite ainda.</div>'}
$('b-convidar').onclick=async()=>{const em=$('cv-email').value.trim().toLowerCase(),papel=$('cv-papel').value,b=$('b-convidar');$('cv-copiar').hidden=true;
  if(!mailOk(em)){cvDiz('E-mail inválido. Nada foi enviado.',true);avisa('E-mail inválido.',true);return}
  b.disabled=true;b.textContent='Salvando...';const r=await sb.rpc('convidar',{p_email:em,p_papel:papel});b.disabled=false;b.textContent='Convidar';
  if(r.error){cvDiz('O convite NÃO foi salvo. Confira a internet e tente de novo.',true);falhou(r,'convidar');return}
  const hora=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),txt=String(r.data||'convite criado');
  const base=`✅ Convite salvo às ${hora} para ${em} (${CV_PAPEL[papel]||papel}). ${txt.replace(/^./,c=>c.toUpperCase())}.`;cvDiz(base+' Enviando o e-mail...');
  const saiu=await cvEnvia(em);cvDiz(base+(saiu?' 📧 E-mail com o passo a passo ENVIADO.':' ⚠️ O e-mail NÃO saiu: copie a mensagem abaixo e mande à pessoa.'),!saiu);
  $('cv-copiar').hidden=false;$('cv-copiar').onclick=()=>copia(`Seu acesso está liberado. Abra ${new URL('painel.html',location.href).href} no Chrome, digite ${em} e toque em "Receber link de acesso". O código chega nesse e-mail (veja também o lixo eletrônico). Depois toque em "Ligar o 2º fator" e use o Google ou Microsoft Authenticator.`);
  $('cv-email').value='';avisa('Convite salvo.');convitesTela()};
async function carteira(dar){const em=$('ct-email').value.trim();if(!mailOk(em)){avisa('E-mail do contador inválido.',true);return}
  const r=await sb.rpc('carteira',{p_prof:$('ct-prof').value,p_email:em,p_dar:dar});
  if(r.error){avisa(/nao entrou/.test(r.error.message)?'Esse contador ainda não entrou no painel. Convide e peça para ele entrar uma vez.':'Não consegui mudar a carteira.',true);return}
  avisa(dar?'Profissional posta na carteira do contador.':'Profissional tirada da carteira do contador.');}
$('b-ct-dar').onclick=()=>carteira(true);$('b-ct-tirar').onclick=()=>carteira(false);

// ---------- Link da profissional ----------
const urlLink=tok=>new URL('lancar.html#'+tok,location.href).href;
async function linkTela(){
  const r=await sb.from('links').select('token').eq('profissional_id',S.prof.id).eq('ativo',true).limit(1);
  $('lk-url').value=r.data&&r.data[0]?urlLink(r.data[0].token):'';
}
$('b-link').onclick=async()=>{const r=await sb.rpc('gerar_link',{prof:S.prof.id});
  if(falhou(r,'gerar o link'))return;$('lk-url').value=urlLink(r.data);avisa('Link novo gerado. O anterior parou de funcionar.');};
$('b-link-copiar').onclick=()=>$('lk-url').value&&copia($('lk-url').value,$('lk-url'));
// Reunião o contador consultor 31/10 (item 40): link de acesso (pessoal) separado do link de indicação (para divulgar)
const indTelaP=()=>{$('ind-url').value=S.prof&&S.prof.codigo_indicacao?`${SITE}/venda.html?ind=${S.prof.codigo_indicacao}`:''};
// Acesso master (reunião o contador consultor 31/10, item 43, supabase/032): só o administrador com o 2º fator dele
$('b-master').onclick=async()=>{const em=$('ms-email').value.trim().toLowerCase();if(!mailOk(em)){avisa('E-mail inválido.',true);return}
  if(!confirm(`Zerar o 2º fator de ${em}? Confirme antes que é a própria pessoa.`))return;
  const r=await sb.rpc('admin_zerar_fator',{p_email:em});
  if(r.error){avisa(/nao encontrado/.test(r.error.message)?'Esse e-mail não tem conta.':/proprio/.test(r.error.message)?'Não dá para zerar o seu próprio.':'Só o administrador, com o 2º fator dele confirmado.',true);return}
  $('ms-email').value='';avisa(r.data?`2º fator zerado (${r.data}). Ela entra com o código do e-mail e liga um novo.`:'Esse e-mail não tinha 2º fator ligado.')};
$('b-ind-copiar').onclick=()=>$('ind-url').value?copia($('ind-url').value,$('ind-url')):avisa('Ela ainda não tem código: aparece quando abrir a aba Ajuda do app.',true);
$('b-link-zap').onclick=()=>{if(!$('lk-url').value)return;
  location.href='https://wa.me/?text='+encodeURIComponent(`Olá! Este é o seu link da Lado a Lado Saúde. Salve esta mensagem. Depois de cada atendimento, abra o link e lance paciente e valor. No fim, toque em "Enviar para a Assessoria pelo WhatsApp" que nós emitimos os recibos. No primeiro acesso você cria um PIN de 4 números. Não encaminhe este link:\n${$('lk-url').value}`);};

// ---------- Início ----------
const h=hojeISO();$('a-data').value=h;$('a-mes').value=h.slice(0,7);$('f-mes').value=h.slice(0,7);$('d-data').value=h;$('d-mes').value=h.slice(0,7);{const d=new Date(h+'T12:00');d.setMonth(d.getMonth()-1);$('d-comp').value=d.toISOString().slice(0,7)}
sb.auth.getSession().then(({data})=>{if(data.session)entrar();else{$('t-login').hidden=false;
  try{if(sessionStorage.getItem('rs_painel_expirou')){sessionStorage.removeItem('rs_painel_expirou');$('l-msg').textContent='Sua sessão expirou por inatividade (30 minutos sem uso). Entre de novo para continuar.'}}catch(e){console.warn('[rs] app.js:aviso',e)}}});
sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_IN'&&!S.prof)entrar();});

// ---------- PDFs pelo WhatsApp (supabase/012 + função zap): sobe na pasta privada recibos/<profissional>/<mês>/ e pede o envio ----------
$('b-pdfs').onclick=async()=>{const fs=[...$('f-pdfs').files],mes=$('f-mes').value,st=$('f-pdfs-st');
  if(!fs.length){avisa('Escolha os PDFs primeiro.',true);return}
  st.textContent=`Guardando ${fs.length} PDF(s)...`;
  for(const f of fs){const nome=f.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_');
    const r=await sb.storage.from('recibos').upload(`${S.prof.id}/${mes}/${nome}`,f,{upsert:true,contentType:'application/pdf'});
    if(r.error){st.textContent='';falhou(r,'guardar '+f.name);return}}
  const r=await sb.functions.invoke('zap',{body:{acao:'pdfs',prof:S.prof.id,mes}});
  if(r.error||!r.data||r.data.erro){st.textContent='PDFs guardados, mas o envio falhou: '+((r.data&&r.data.erro)||'sem resposta');return}
  st.textContent=r.data.ensaio?`${fs.length} PDF(s) guardados. O WhatsApp oficial ainda não está ligado: quando o número entrar, clique de novo (eles ficam guardados).`
    :r.data.enviados?`Enviados ${r.data.enviados} PDF(s) pelo WhatsApp.`:'Nada enviado: '+r.data.motivo;
  $('f-pdfs').value='';};

// Travas ao digitar no painel (14/11): CPF e CNPJ com máscara e limite; CPF inválido fica vermelho
(()=>{const mCpf=v=>{v=so(v).slice(0,11);return v.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1-$2')};
  const mCnpj=v=>{v=so(v).slice(0,14);return v.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d)/,'$1-$2')};
  const cpfValido=c=>{c=so(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true};
  ['p-cpf','c-cpf','gs-cpf'].forEach(id=>{const e=document.getElementById(id);if(!e)return;e.maxLength=14;e.autocomplete='off';
    e.addEventListener('input',()=>{e.value=mCpf(e.value);e.classList.toggle('bad',so(e.value).length===11&&!cpfValido(e.value))});
    e.addEventListener('blur',()=>e.classList.toggle('bad',so(e.value).length>0&&!cpfValido(e.value)))});
  const n=document.getElementById('nc-cnpj');if(n){n.maxLength=18;n.addEventListener('input',()=>{n.value=mCnpj(n.value)})}})();

// Questionário do profissional (supabase/041): a equipe lê as respostas quando abre o pedido de apoio ou de redes
document.addEventListener('toggle',async e=>{const d=e.target;if(!d.dataset||!d.dataset.qprof||!d.open)return;const box=d.querySelector('[data-qbox]');
  const r=await sb.from('questionario_profissional').select('respostas,concluido_em').eq('profissional_id',d.dataset.qprof).maybeSingle();
  if(r.error||!r.data){box.textContent='Ela ainda não respondeu o questionário.';return}
  const o=r.data.respostas||{};d.dataset.o=JSON.stringify(o);if(!d.querySelector('[data-raiox]')){const b=document.createElement('button');b.type='button';b.className='small';b.dataset.raiox=d.dataset.qprof;b.textContent='Copiar rascunho do Raio-X';d.appendChild(b)}
  box.textContent=(r.data.concluido_em?'Enviado em '+new Date(r.data.concluido_em).toLocaleDateString('pt-BR')+'\n\n':'RASCUNHO (não enviado)\n\n')+Object.entries(o).sort((a,b)=>+a[0].slice(1)-+b[0].slice(1)).map(([k,v])=>k.toUpperCase()+': '+v).join('\n\n')},true);

// Rascunho do Raio-X do profissional (H3, 30/12/2026): app/raiox.js (montaRaioX) organiza as respostas e sugere a Matriz GUT; é rascunho para a equipe revisar (nunca vai direto à profissional)
document.addEventListener('click',e=>{const id=(e.target.dataset||{}).raiox;if(!id)return;const d=e.target.closest('details'),o=JSON.parse(d.dataset.o||'{}'),x=montaRaioX(o);
  if(!x.ok){avisa(x.motivo,true);return}
  const t=x.texto;
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>avisa('Rascunho copiado. Revise antes de enviar.'),()=>{prompt('Copie o rascunho:',t)})});

// ===== Números do mês (Parte 6, item 5): indicadores fixos, calculados dos pedidos e das profissionais =====
async function indicadoresTela(){const box=$('adm-ind-lista');if(!box)return;
  const ini=new Date();ini.setDate(1);ini.setHours(0,0,0,0);
  const r=await sb.from('pedidos').select('tipo,situacao,criado_em,prazo_ate,entregue_em,motivo').eq('tipo','recibo').gte('criado_em',ini.toISOString());
  const L=(r.error?[]:r.data||[]).filter(x=>x.tipo==='recibo'&&new Date(x.criado_em)>=ini),agora=Date.now();
  const feitos=L.filter(x=>x.situacao==='feito'&&x.entregue_em),noPrazo=feitos.filter(x=>new Date(x.entregue_em)<=new Date(x.prazo_ate));
  const abertos=L.filter(x=>['novo','conversando','emitindo'].includes(x.situacao)),atraso=abertos.filter(x=>x.prazo_ate&&new Date(x.prazo_ate)<agora);
  const falhas=L.filter(x=>x.situacao==='nao_consegui'),semMotivo=falhas.filter(x=>!(x.motivo||'').trim());
  const med=feitos.length?feitos.reduce((s,x)=>s+(new Date(x.entregue_em)-new Date(x.criado_em)),0)/feitos.length/36e5:null;
  const pct=feitos.length?Math.round(100*noPrazo.length/feitos.length):null,ativas=(PROFS||[]).filter(p=>p.situacao==='ativa').length;
  const orig={};(PROFS||[]).forEach(p=>{if(p.origem)orig[p.origem]=(orig[p.origem]||0)+1});
  const lin=(n,t,v,meta,ok)=>`<div class="item"><span>${n}. ${t}<div class="meta">meta: ${meta}</div></div></span><span class="num" style="${ok===false?'color:#b00020':ok===true?'color:#2e7d32':''}">${v}</span></div>`;
  box.innerHTML=[
    lin(1,'Recibos entregues no prazo prometido (1 dia útil)',pct==null?'sem entregas no mês':pct+'% ('+noPrazo.length+' de '+feitos.length+')','95% ou mais',pct==null?null:pct>=95),
    lin(2,'Tempo médio de entrega',med==null?'—':med.toFixed(1).replace('.',',')+' h','até 12 h',med==null?null:med<=12),
    lin(3,'Pedidos em atraso agora (e falhas sem motivo)',atraso.length+' em atraso · '+semMotivo.length+' sem motivo','zero sem motivo comunicado',atraso.length===0&&semMotivo.length===0),
    lin(4,'Dúvidas respondidas em 1 dia útil','a medir','95% ou mais',null),
    lin(5,'Recibos com erro nosso (por 100)','a medir','zero',null),
    lin(6,'Profissionais ativas',String(ativas),'dentro do limite definido',null),
    lin(7,'Receita recorrente e dos serviços à parte','a medir (Asaas real)','acompanhar',null),
    lin(8,'Teste que virou plano','a medir no piloto','acompanhar',null),
    lin(9,'Cancelamentos e motivo','a medir','acompanhar',null),
    lin(10,'Origem dos cadastros',Object.keys(orig).length?Object.entries(orig).map(([k,v])=>k+' '+v).join(' · '):'sem origem registrada ainda','acompanhar',null),
    lin(11,'Satisfação ("recomendaria a uma colega?")','a medir','acompanhar',null)].join('')}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('nav button[data-t=t-adm]'))setTimeout(indicadoresTela,900)});
// 28/12/2026 (pedido do dono): campos de dinheiro do painel com máscara: digita só números, vírgula e ponto entram sozinhos (já aparecem como 0,00)
document.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-din]')&&window.Dinheiro){const n=Dinheiro.mascaraDigitada(t.value);if(n!==t.value)t.value=n}},true);
