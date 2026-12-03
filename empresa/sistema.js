// Menu no esqueleto do sistema que o contador já usa (01/12/2026). Dados em sistema-dados.js.
(function(){
'use strict';
const $=i=>document.getElementById(i),T=window.TELAS;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MD=window.MODULOS;let mod=2,M=MD[mod].menus,MENUS=M.map(m=>m.n);
const CL={'TEM':'tem','PARCIAL':'par','NÃO TEM':'nao','FORA':'fora'},NOME={'TEM':'Temos','PARCIAL':'Temos parte','NÃO TEM':'Não temos','FORA':'Fora (decisão de 27/11)','A COMPARAR':'Ainda não comparada'};CL['A COMPARAR']='semtela';
// Empresas e Parâmetros já têm tela nova em prévia
const NOVAS={'Empresas':'cadastro','Parâmetros':'parametros'};
const NOSSA=[];
let aberto=null,atual=null;
// menus iguais aos das fotos: divisórias, ▸ para submenu, atalhos; a bolinha mostra a situação em 27/11
const NOS=[];MD.forEach(d=>(d.menus||[]).forEach(m=>(function p(l,pre){l.forEach(no=>{if(no.sep)return;no.id=NOS.push(no)-1;no.menu=m.n;no.mod=d.n;no.rota=pre+'/'+no.n;p(no.f||[],no.rota)})})(m.itens,m.n)));
// telas da Folha que já funcionam (folha-sistema.js)
const viva=no=>no.mod==='Folha'?window.FOLHA&&window.FOLHA.telas[no.rota]:window.BASE&&window.BASE.viva(no);
const novaDe=no=>no.mod==='Folha'&&NOVAS[no.n];
const abertos=new Set();
const todasDe=no=>[...(no.t||[]),...(no.f||[]).flatMap(todasDe)];
const expande=no=>no.f&&!novaDe(no)&&!viva(no);
function ponto(no){if(novaDe(no)||viva(no))return '<i class="novo" title="Tela nova"></i>';const t=todasDe(no);if(!t.length)return '<i class="semtela" title="Ainda sem tela"></i>';
  const s=T[t[0]].sit;return '<i class="'+CL[s]+'" title="'+NOME[s]+' (27/11)"></i>'}
function desce(l){return '<ul>'+l.map(no=>{if(no.sep)return '<li class="sep"></li>';const ab=abertos.has(no.id),dir=(no.atalho?'<kbd>'+no.atalho+'</kbd>':'')+(no.sub||expande(no)?'<b>'+(ab?'▾':'▸')+'</b>':'');
  return '<li><button type="button" class="item'+(no.cinza?' cinza':'')+'" '+(expande(no)?'data-sub="'+no.id+'" aria-expanded="'+ab+'"':'data-item="'+no.id+'"')+'>'+(expande(no)?'<i></i>':ponto(no))+'<span>'+esc(no.n)+'</span>'+dir+'</button>'+
    (expande(no)&&ab?(no.t?'<ul><li><button type="button" class="item" data-item="'+no.id+'">'+ponto(no)+'<span>'+esc(no.n)+' (geral)</span></button></li></ul>':'')+desce(no.f):'')+'</li>'}).join('')+'</ul>'}
function troca(i){mod=i;M=MD[i].menus||[];MENUS=M.map(m=>m.n);aberto=MENUS[0]||null;atual=null;$('tela').innerHTML='';barra()}
function barra(){$('modulos').innerHTML=MD.map((d,i)=>'<button type="button" data-mod="'+i+'" aria-pressed="'+(i===mod)+'"'+(d.menus?'':' class="vazio"')+'>'+(i+1)+' '+esc(d.n)+'</button>').join('');
  $('aviso-mod').hidden=!MD[mod].aviso;$('aviso-mod').textContent=MD[mod].aviso||'';$('menu').hidden=!MENUS.length;$('menu').innerHTML=MENUS.map(m=>'<button type="button" data-menu="'+m+'" aria-expanded="'+(aberto===m)+'">'+m+'</button>').join('');
  const l=$('lista');l.hidden=!aberto;if(!aberto){l.innerHTML='';return}
  const m=M.find(x=>x.n===aberto);
  l.innerHTML=m.itens.length?desce(m.itens)+'<p class="sub legenda"><i class="novo"></i> funcionando ou tela nova <i class="tem"></i> temos <i class="par"></i> temos parte <i class="nao"></i> não temos <i class="fora"></i> fora <i class="semtela"></i> falta a tela</p>':'<p class="sub">Ainda não recebi os itens deste menu.</p>'}
const rico=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<br><b>$1</b>').replace(/^<br>/,'');
function ficha(t){return '<details><summary>'+esc(t.nome)+' <em class="'+CL[t.sit]+'">'+NOME[t.sit]+' em 27/11</em></summary><p><b>Para que serve:</b> '+esc(t.serve)+'</p><p><b>Texto do estudo:</b> '+rico(t.campos)+'</p><p><b>O que falta construir:</b> '+esc(t.falta||'—')+'</p><p class="sub">Prioridade: '+esc(t.prio||'—')+'</p></details>'}
// janela da tela: campos de cima, abas e subabas, botões ao lado
const CH='sistemaEnsaio:v1';let V={};try{V=JSON.parse(localStorage.getItem(CH)||'{}')}catch(e){V={}}
let sel=[];
function controle(t,aba,i,sub){const k=[t.nome,aba.c.join('>'),i.r,sub||''].join('|'),d=' data-v="'+esc(k)+'"',v=V[k]||'';
  const lb=(r,c,dica)=>'<label>'+esc(r)+c+(dica?'<small>'+esc(dica)+'</small>':'')+'</label>';
  if(sub!==undefined)return lb(sub,'<input'+d+' value="'+esc(v)+'">');
  if(i.t==='segredo')return lb(i.r,'<input disabled placeholder="não é pedido nem guardado aqui">');
  if(i.t==='nota')return '<p class="sub largo">'+esc(i.r)+'</p>';
  if(i.t==='chave')return '<label class="chk"><input type="checkbox"'+d+(v?' checked':'')+'>'+esc(i.r)+'</label>';
  if(i.t==='lista')return lb(i.r,'<select'+d+'><option value="">Não informado</option>'+i.o.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>');
  if(i.t==='grupo')return '<fieldset class="largo"><legend>'+esc(i.r)+'</legend><div class="grid">'+i.o.map(o=>controle(t,aba,i,o)).join('')+'</div></fieldset>';
  if(i.t==='grade')return '<div class="largo tbl"><table><thead><tr>'+i.o.map(o=>'<th>'+esc(o)+'</th>').join('')+'</tr></thead><tbody><tr>'+i.o.map(o=>'<td><input aria-label="'+esc(o)+'"'+' data-v="'+esc(k+o)+'" value="'+esc(V[k+o]||'')+'"></td>').join('')+'</tr></tbody></table></div>';
  return lb(i.r,'<input'+d+' value="'+esc(v)+'">',i.dica)}
function janela(t,n){const topo=t.abas.find(a=>!a.c.length),abas=t.abas.filter(a=>a.c.length);let h='';
  const campos=a=>'<div class="grid">'+a.itens.map(i=>controle(t,a,i)).join('')+'</div>';
  if(topo)h+=campos(topo);
  if(abas.length){const s=sel[n]||[];let pre=[],atualAba=null;
    for(let nivel=0;;nivel++){const op=[...new Set(abas.filter(a=>pre.every((p,i)=>a.c[i]===p)&&a.c.length>nivel).map(a=>a.c[nivel]))];if(!op.length)break;
      const e=op.includes(s[nivel])?s[nivel]:op[0];
      h+='<nav role="tablist" class="n'+nivel+'">'+op.map(o=>'<button type="button" role="tab" data-t="'+n+'" data-nivel="'+nivel+'" data-aba="'+esc(o)+'" aria-selected="'+(o===e)+'">'+esc(o)+'</button>').join('')+'</nav>';
      pre.push(e);atualAba=abas.find(a=>a.c.length===pre.length&&pre.every((p,i)=>a.c[i]===p));
      if(atualAba&&!abas.some(a=>a.c.length>pre.length&&pre.every((p,i)=>a.c[i]===p)))break}
    sel[n]=pre;if(atualAba)h+=campos(atualAba)}
  const bt=t.botoes.length?'<aside>'+t.botoes.map(b=>'<button type="button" class="s" disabled title="Ainda não funciona">'+esc(b)+'</button>').join('')+'</aside>':'';
  return '<div class="janela"><div class="area">'+h+'</div>'+bt+'</div>'}
function mostra(){const no=atual,nova=novaDe(no),v=(nova?todasDe(no):no.t||[]).map(i=>T[i]);let h='<div class="titulo">'+esc(no.mod+' › '+no.menu+' › '+no.n)+'</div><div class="corpo">';
  if(nova)h+='<iframe title="'+esc(no.n)+'" src="ficha-empresa.html?quadro#'+nova+'"></iframe><h2>Comparação de 27/11 (antes da tela nova)</h2>';
  else if(viva(no)){$('tela').innerHTML=h+'<div id="fs-area" class="viva"></div>'+(v.length?'<details><summary>Estudo e comparação desta tela</summary>'+v.map(ficha).join('')+'</details>':'')+'</div>';
    if(no.mod!=='Folha'){window.BASE.abre(no,$('fs-area'));return}
    window.FOLHA.abre(no.rota,$('fs-area'),(el,id)=>{ // demais abas do estudo, gravadas por empregado
      const t=v[0];if(!t||!id)return;const copia={...t,nome:'emp:'+id,abas:t.abas.filter(a=>a.c.length),botoes:[]};const pinta=()=>{el.innerHTML=janela(copia,0)};pinta();el.onclick=ev=>{const b=ev.target.closest('[data-aba]');if(!b)return;ev.stopPropagation();const i=+b.dataset.nivel;sel[0]=(sel[0]||[]).slice(0,i).concat(b.dataset.aba);pinta()}});return}
  else if(!v.length)h+='<p class="rasc">O item aparece na foto do menu, mas ainda não tenho a tela dele. Envie a foto da tela, com cada aba.</p>';
  else{if(NOSSA.includes(no.n))h+='<p><a class="botao" href="folha-empresa.html">Abrir o que já temos: Folha da empresa</a></p>';
    h+='<p class="rasc">Tela montada automaticamente a partir do estudo: conferir campo a campo. O que se digita fica só neste navegador; os botões ainda não funcionam.</p>'+
      v.map((t,n)=>(v.length>1?'<h2>'+esc(t.nome)+'</h2>':'')+janela(t,n)).join('')}
  $('tela').innerHTML=h+v.map(ficha).join('')+'</div>'}
function abre(id){atual=NOS[id];sel=[];aberto=null;barra();mostra()}
function guarda(x){if(!x.dataset||!x.dataset.v)return;const v=x.type==='checkbox'?(x.checked?'1':''):x.value;if(v)V[x.dataset.v]=v;else delete V[x.dataset.v];try{localStorage.setItem(CH,JSON.stringify(V))}catch(e){}}
document.addEventListener('input',ev=>guarda(ev.target));document.addEventListener('change',ev=>guarda(ev.target));
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b){if(ev.target.isConnected&&!ev.target.closest('#lista')&&aberto){aberto=null;barra()}return}
  if(b.dataset.mod!==undefined){troca(+b.dataset.mod);return}
  if(b.dataset.menu){aberto=aberto===b.dataset.menu?null:b.dataset.menu;barra()}else if(b.dataset.item)abre(+b.dataset.item);
  else if(b.dataset.sub){const k=+b.dataset.sub;abertos.has(k)?abertos.delete(k):abertos.add(k);barra()}
  else if(b.dataset.aba!==undefined){const n=+b.dataset.t,i=+b.dataset.nivel;sel[n]=(sel[n]||[]).slice(0,i).concat(b.dataset.aba);mostra()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&aberto){aberto=null;barra()}});
aberto=MENUS[0];barra();
})();
