// Base comum dos módulos que funcionam dentro do menu do sistema (01/12/2026). Ensaio: guarda só neste navegador.
// Cada módulo chama BASE.modulo(nome,{aviso,menus,telas,acoes,muda}). Ação que falha: throw Error (a tela não é redesenhada, nada digitado se perde).
(function(){
try{void window.top.location.href}catch(e){if(window.top){document.documentElement.innerHTML='';throw new Error('emoldurada por outro site')}}  // 04/12 (due diligence): sem frame-ancestors no GitHub Pages, bloqueia moldura de OUTRO site (a do mesmo domínio segue valendo)
'use strict';
const CF='fichaEmpresaEnsaio:v1',CH='sistemaModulos:v1',CFO='sistemaFolha:v1';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const le=(k,p)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||p}catch(e){return p}};
const poe=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){throw new Error('Não consegui gravar: o espaço do navegador acabou. Gere a cópia de segurança (Importar Arquivos › Segurança), guarde o arquivo e libere espaço antes de continuar. Nada foi perdido do que já estava salvo.')}};
// uso do espaço do navegador (limite perto de 5 MB por site): avisa a partir de 70% e pede ao navegador para não apagar os dados sozinho
function usoEspaco(){let n=0;for(const k of Object.keys(localStorage))n+=(k.length+(localStorage.getItem(k)||'').length)*2;return {bytes:n,pct:Math.round(n/5242880*100)}}
if(typeof navigator!=='undefined'&&navigator.storage&&navigator.storage.persist)Promise.resolve(navigator.storage.persist()).catch(()=>0);   // pede ao navegador para não apagar os dados sozinho
const dois=n=>Math.round((n+(n<0?-1e-7:1e-7))*100)/100;
const R=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),N=(v,c)=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:c===undefined?2:c,maximumFractionDigits:c===undefined?2:c});
const pct=(v,c)=>N(v*100,c===undefined?2:c)+'%',BR=d=>String(d||'').split('-').reverse().join('/');
const num=v=>{const s=String(v==null?'':v).replace(/R\$|\s/g,'');if(!s)return 0;return Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>iso(new Date());
const mesMais=(m,k)=>{const [a,b]=m.split('-').map(Number),d=new Date(a,b-1+k,1);return iso(d).slice(0,7)};
const dataOk=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+'T12:00:00'))&&iso(new Date(s+'T12:00:00'))===s;
const soDig=s=>String(s||'').replace(/\D/g,'');
const dv=(d,pesos)=>{const r=pesos.reduce((s,p,i)=>s+p*d[i],0)%11;return r<2?0:11-r};
const cpfOk=s=>{const d=soDig(s).split('').map(Number);return d.length===11&&new Set(d).size>1&&dv(d,[10,9,8,7,6,5,4,3,2])===d[9]&&dv(d,[11,10,9,8,7,6,5,4,3,2])===d[10]};
const cnpjOk=s=>{const d=soDig(s).split('').map(Number),p=[6,5,4,3,2,9,8,7,6,5,4,3,2];return d.length===14&&new Set(d).size>1&&dv(d,p.slice(1))===d[12]&&dv(d,p)===d[13]};
const fmtDoc=s=>{const d=soDig(s);return d.length===11?d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):d.length===14?d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'):String(s||'')};
// empresa ativa (mesmo cadastro usado pela Folha)
const fichas=()=>{const d=le(CF,null);return d&&d.empresas?d:{atual:'e1',empresas:{e1:{v:{},listas:{cnaes:[],socios:[]},vig:{},hist:[]}}}};
const ctx=()=>ctxDe(fichas().atual);
function ctxDe(id){const F=fichas(),e=F.empresas[id],v=k=>(e.v||{})[k]||'';
  return {F,id,e,v,nome:v('empresa|Razão social')||'Empresa sem nome',cnpj:v('empresa|CNPJ'),inicio:v('empresa|Início das atividades'),
    folha:(le(CFO,{})[id])||{funcionarios:[],rubricas:[],meses:{}}}}
const gravaFicha=(c,quem)=>{(c.e.hist||(c.e.hist=[])).unshift({quando:new Date().toISOString(),campo:'Cadastro',antes:'',depois:quem,origem:'sistema'});poe(CF,c.F)};
const dados=()=>le(CH,{});
// área do módulo dentro da empresa ativa (ou global, para o que é do escritório)
function area(mod,padrao,global){const D=dados(),id=global?'_escritorio':fichas().atual,e=D[id]||(D[id]={}),a=e[mod]||(e[mod]=JSON.parse(JSON.stringify(padrao)));
  for(const k in padrao)if(a[k]===undefined)a[k]=JSON.parse(JSON.stringify(padrao[k]));
  return {d:a,salva:()=>{const N=dados();(N[id]||(N[id]={}))[mod]=a;poe(CH,N)}}} // grava só a área deste módulo, sem desfazer o que outro gravou no meio
const lerArea=(mod,id,padrao)=>Object.assign({},padrao,(dados()[id]||{})[mod]);
// peças de tela
const aviso=(t,ruim)=>'<div class="alerta'+(ruim?' crit':'')+'" role="alert">'+esc(t)+'</div>';
const bt=(a,rot,d,cl)=>'<button type="button" class="'+(cl||'s')+'" data-ma="'+a+'"'+(d!==undefined?' data-d="'+esc(d)+'"':'')+'>'+esc(rot)+'</button>';
const campo=(id,rot,val,extra)=>'<label>'+esc(rot)+'<input id="'+id+'" value="'+esc(val==null?'':val)+'" '+(extra||'')+'></label>';
const lista=(id,rot,val,op,extra)=>'<label>'+esc(rot)+'<select id="'+id+'" '+(extra||'')+'>'+op.map(o=>Array.isArray(o)?o:[o,o]).map(o=>'<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
const marca=(id,rot,v)=>'<label class="chk"><input type="checkbox" id="'+id+'"'+(v?' checked':'')+'>'+esc(rot)+'</label>';
const tab=(cab,linhas,dir,vazio)=>'<div class="tbl"><table><thead><tr>'+cab.map((c,i)=>'<th'+(dir&&dir[i]?' class="n"':'')+'>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+(linhas.length?linhas.map(l=>'<tr>'+l.map((x,i)=>'<td'+(dir&&dir[i]?' class="n"':'')+'>'+x+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+cab.length+'" class="sub">'+(vazio||'Nenhum registro.')+'</td></tr>')+'</tbody></table></div>';
const grade=h=>'<div class="grid">'+h+'</div>',linha=h=>'<div class="linha">'+h+'</div>';
const caixa=(t,h)=>'<fieldset><legend>'+esc(t)+'</legend>'+h+'</fieldset>';
const cab=c=>'<p class="sub">Empresa ativa: <b>'+esc(c.nome)+'</b>'+(c.cnpj?' · '+esc(c.cnpj):'')+'</p><p class="sub" style="font-size:12px"><b>Ensaio:</b> treine só com dados fictícios. O que você digita fica neste navegador. Para limpar: Cópia de segurança › Apagar os dados deste aparelho.</p>'+(()=>{const u=usoEspaco();return u.pct>=70?aviso('O espaço deste navegador está em '+u.pct+'% do limite. Gere a cópia de segurança (Importar Arquivos › Segurança) e libere espaço antes que a gravação falhe.',u.pct>=90):''})();
const v=i=>{const x=document.getElementById(i);return !x?'':x.type==='checkbox'?x.checked:x.value.trim()};
const exige=(c,t)=>{if(!c)throw new Error(t)};
const S={comp:hoje().slice(0,7),sel:{},edit:null,msg:'',erro:false};
const comp=()=>'<label>Competência<input type="month" id="m-comp" value="'+S.comp+'"></label>';
const baixa=(nome,texto,tipo)=>{const u=URL.createObjectURL(new Blob([texto],{type:tipo||'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
const reg={};let alvo=null,rota=null,mod=null;
const toast=()=>{if(S.msg)alvo.insertAdjacentHTML('beforeend','<div class="alerta fs-aviso'+(S.erro?' crit':'')+'" role="alert">'+esc(S.msg)+'</div>')};
function desenha(){if(!alvo||!alvo.isConnected)return;let h;try{h=mod.telas[rota](ctx(),S)}catch(e){console.warn(e);h=aviso('Não consegui montar a tela: '+e.message,true)}alvo.innerHTML=h;toast()}
async function executa(a,d){alvo.querySelectorAll('.fs-aviso').forEach(x=>x.remove());S.msg='';S.erro=false;
  if(a==='imprime'){window.print();return}
  try{const r=await mod.acoes[a](ctx(),d,S);if(r==='fica')return;S.msg=r||'';desenha()}catch(e){console.warn(e);S.msg=e.message;S.erro=true;toast()}}
function abre(no,el){mod=reg[no.mod];rota=no.rota;alvo=el;S.msg='';S.edit=null;S.sel={};
  if(!el.dataset.ouveM){el.dataset.ouveM=1;
    el.addEventListener('click',ev=>{const b=ev.target.closest('[data-ma]');if(b)executa(b.dataset.ma,b.dataset.d)});
    el.addEventListener('change',ev=>{const x=ev.target;if(x.id==='m-comp'){if(/^\d{4}-\d{2}$/.test(x.value)){S.comp=x.value;S.msg='';desenha()}return}
      if(x.dataset.mc!==undefined){S.msg='';const f=mod.muda&&mod.muda[x.dataset.mc];if(x.type==='file'){if(x.files.length)executa(x.dataset.mc,x.files);return}try{if(f)f(ctx(),x,S);else S.sel[x.dataset.mc]=x.value;desenha()}catch(e){S.msg=e.message;S.erro=true;toast()}}})}
  desenha()}
function modulo(nome,def){reg[nome]=def;const m=(window.MODULOS||[]).find(x=>x.n===nome);if(!m)return;
  const estudo=(m.menus||[]).filter(x=>x.itens&&x.itens.length).map(x=>({n:x.n,f:x.itens}));
  m.menus=Object.entries(def.menus).map(([n,itens])=>({n,itens:itens.map(i=>({n:i}))}));
  if(estudo.length)m.menus.push({n:'Estudo',itens:estudo});m.aviso=def.aviso||''}
const viva=no=>!!(reg[no.mod]&&reg[no.mod].telas[no.rota]);
window.BASE={usoEspaco,modulo,viva,abre,ctx,ctxDe,def:n=>reg[n],fichas,gravaFicha,area,lerArea,dados,le,poe,esc,R,N,pct,BR,num,dois,iso,hoje,mesMais,dataOk,soDig,cpfOk,cnpjOk,fmtDoc,aviso,bt,campo,lista,marca,tab,grade,linha,caixa,cab,v,exige,comp,baixa};
})();
