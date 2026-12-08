// Tela dos cadastros. Ensaio: guarda só neste navegador (nada vai ao banco).
(function(){
'use strict';
const CH='cadastrosEnsaio:v1',$=i=>document.getElementById(i),C=window.apiCadastros;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ABAS=[['clientes','Clientes','cliente'],['fornecedores','Fornecedores','fornecedor'],['itens','Produtos e serviços','item']];
const CONTAS=Object.fromEntries(PLANO.map(p=>[p[0],p[2]]));
const vazio=()=>({clientes:[],fornecedores:[],itens:[],seq:1});
let E=vazio(),aba='clientes',edit=null,busca='',apagar=null,previa=null,podeGravar=true;
try{const x=JSON.parse(localStorage.getItem(CH)||'null');if(x&&x.clientes)E=Object.assign(vazio(),x)}catch(e){podeGravar=false}
function grava(){try{localStorage.setItem(CH,JSON.stringify(E));podeGravar=true}catch(e){podeGravar=false}}
function msg(t,ok){$('msg').innerHTML=t?'<div class="alerta'+(ok?' ok':' crit')+'">'+t+'</div>':''}
const nomeConta=c=>{const p=PLANO.find(p=>p[0]===c);return p?p[0]+' '+p[1]:c};

function campo(k,rot,obr,v){const r=esc(rot)+(obr?' *':''),a=' data-k="'+k+'" id="f-'+k+'"';
  if(k==='conta'){const g=aba==='fornecedores'?'despesa':'receita';
    return '<label>'+r+'<select'+a+'><option value="">escolha</option>'+PLANO.filter(p=>p[2]===g).map(p=>'<option value="'+p[0]+'"'+(v===p[0]?' selected':'')+'>'+esc(p[0]+' '+p[1])+'</option>').join('')+'</select></label>'}
  if(k==='tipo')return '<label>'+r+'<select'+a+'><option value="servico"'+(v!=='produto'?' selected':'')+'>Serviço</option><option value="produto"'+(v==='produto'?' selected':'')+'>Produto</option></select></label>';
  if(k==='uf')return '<label>'+r+'<select'+a+'><option value=""></option>'+C.UFS.map(u=>'<option'+(v===u?' selected':'')+'>'+u+'</option>').join('')+'</select></label>';
  const modo=['cep','ibge','ncm','ctribnac','nbs','cclasstrib'].includes(k)?' inputmode="numeric"':k==='preco'?' inputmode="decimal"':k==='email'?' type="email"':k==='telefone'?' type="tel"':'';
  return '<label>'+r+'<input'+a+modo+' maxlength="'+(k==='obs'?500:150)+'" value="'+esc(k==='documento'?C.formataDoc(v):v)+'"></label>'}

const acha=()=>{const q=busca.toLowerCase(),d=C.limpaDoc(busca);return E[aba].filter(r=>!q||Object.values(r).join(' ').toLowerCase().includes(q)||(d&&r.documento&&r.documento.includes(d)))};
function tabela(){const l=acha(),it=aba==='itens';
  if(!E[aba].length)return '<p class="sub">Nada cadastrado ainda. Use o formulário acima, cole do Excel abaixo ou toque em "Preencher com exemplo".</p>';
  if(!l.length)return '<p class="sub">Nada encontrado para essa busca.</p>';
  return '<div class="tbl"><table><thead><tr>'+(it?'<th>Código</th><th>Descrição</th><th>Tipo</th><th class="n">Preço</th><th>Conta</th>':'<th>CPF ou CNPJ</th><th>Nome</th><th>Cidade</th><th>'+(aba==='fornecedores'?'Conta de despesa':'Contato')+'</th>')+'<th></th></tr></thead><tbody>'+
  l.map(r=>'<tr>'+(it?'<td>'+esc(r.codigo)+'</td><td>'+esc(r.descricao)+'</td><td>'+(r.tipo==='produto'?'Produto':'Serviço')+'</td><td class="n">'+(r.preco?'R$ '+esc(r.preco):'')+'</td><td>'+esc(nomeConta(r.conta))+'</td>'
    :'<td>'+esc(C.formataDoc(r.documento))+'</td><td>'+esc(r.nome)+'</td><td>'+esc([r.municipio,r.uf].filter(Boolean).join(' / '))+'</td><td>'+esc(aba==='fornecedores'?nomeConta(r.conta):[r.email,r.telefone].filter(Boolean).join(' · '))+'</td>')+
    '<td class="ac"><button class="s" type="button" data-ed="'+r.id+'">Editar</button> <button class="s" type="button" data-ap="'+r.id+'">'+(apagar===r.id?'Confirmar apagar':'Apagar')+'</button></td></tr>').join('')+'</tbody></table></div>'}
function conferencia(){if(!previa)return '';
  if(previa.falha)return '<div class="alerta crit">'+esc(previa.falha)+'</div>';
  return '<p><b>'+previa.novos.length+'</b> linha(s) prontas para gravar; <b>'+previa.erros.length+'</b> com problema.</p>'+
    (previa.ignoradas.length?'<p class="sub">Colunas não usadas: '+esc(previa.ignoradas.join(', '))+'.</p>':'')+
    previa.erros.slice(0,50).map(x=>'<div class="alerta">Linha '+x.linha+': '+esc(x.msgs.join(' '))+'</div>').join('')+
    (previa.erros.length>50?'<p class="sub">Mostrando as 50 primeiras.</p>':'')+
    (previa.novos.length?'<p style="margin-top:8px"><button class="p" type="button" id="gravar-imp">Gravar as '+previa.novos.length+' válidas</button></p>':'')}

function desenha(){
  $('abas').innerHTML=ABAS.map(a=>'<button role="tab" type="button" data-aba="'+a[0]+'" aria-selected="'+(a[0]===aba)+'">'+a[1]+' ('+E[a[0]].length+')</button>').join('');
  const a=ABAS.find(x=>x[0]===aba),r=edit!=null?E[aba].find(x=>x.id===edit)||{}:{};
  $('tela').innerHTML='<div class="card"><h2>'+(edit!=null?'Alterar ':'Novo ')+a[2]+'</h2><form id="form" novalidate><div class="grid">'+C.CAMPOS[aba].map(c=>campo(c[0],c[1],c[2],r[c[0]]||'')).join('')+'</div>'+
    '<p class="sub" style="margin-top:8px">* obrigatório.'+(aba==='itens'?' O plano de contas atual só tem conta de venda de serviços: a conta de venda de produto o contador define.':'')+'</p>'+
    '<p style="margin-top:10px"><button class="p" type="submit">Gravar</button>'+(edit!=null?' <button class="s" type="button" id="cancela">Cancelar</button>':'')+'</p></form></div>'+
    '<div class="card"><h2>'+a[1]+'</h2><div class="linha" style="margin:0 0 10px"><label>Buscar<input id="busca" value="'+esc(busca)+'"></label><button class="s" type="button" id="baixar"'+(E[aba].length?'':' disabled')+'>Baixar para Excel</button></div><div id="lista">'+tabela()+'</div></div>'+
    '<div class="card"><h2>Trazer do Excel</h2><p class="sub">Selecione no Excel a linha de títulos e as linhas, copie e cole aqui. Títulos aceitos: '+esc(C.CAMPOS[aba].map(c=>c[1]+(c[2]?' *':'')).join('; '))+'.</p><label>Colar<textarea id="colar" spellcheck="false"></textarea></label><p style="margin-top:10px"><button class="s" type="button" id="conferir">Conferir antes de gravar</button></p><div id="conf" role="status" aria-live="polite">'+conferencia()+'</div></div>';
  if(!podeGravar)msg('Este navegador não deixa guardar o ensaio: o que você cadastrar some ao fechar a página.')}

function exemplo(){const add=(t,r)=>{if(!C.valida(t,r,E[t],null,CONTAS).length)E[t].push(Object.assign({id:E.seq++},C.normaliza(t,r)))};
  add('clientes',{documento:'111.444.777-35',nome:'Paciente de Exemplo (FICTÍCIO)',email:'paciente@exemplo.com',municipio:'Vitória',uf:'ES'});
  add('clientes',{documento:'11.222.333/0001-81',nome:'Clínica de Exemplo Ltda (FICTÍCIA)',municipio:'Vila Velha',uf:'ES'});
  add('fornecedores',{documento:'12.ABC.345/01DE-35',nome:'Imobiliária de Exemplo (FICTÍCIA, CNPJ com letras)',municipio:'Serra',uf:'ES',conta:'3.2.2.01.001'});
  add('itens',{codigo:'CONS',descricao:'Consulta (exemplo)',tipo:'servico',unidade:'sessão',preco:'200,00',conta:'3.1.1.03'});grava();desenha();msg('Exemplo fictício incluído.',true)}

document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.aba){aba=b.dataset.aba;edit=apagar=previa=null;busca='';msg('');desenha()}
  else if(b.dataset.ed){edit=+b.dataset.ed;apagar=null;msg('');desenha();$('form').scrollIntoView();$('form').querySelector('input,select').focus()}
  else if(b.dataset.ap){const id=+b.dataset.ap;if(apagar!==id){apagar=id;$('lista').innerHTML=tabela()}else{E[aba]=E[aba].filter(x=>x.id!==id);if(edit===id)edit=null;apagar=null;grava();desenha();msg('Apagado.',true)}}
  else if(b.id==='cancela'){edit=null;msg('');desenha()}
  else if(b.id==='exemplo')exemplo();
  else if(b.id==='baixar'){const u=URL.createObjectURL(new Blob([C.csv(aba,E[aba])],{type:'text/csv;charset=utf-8'})),l=document.createElement('a');l.href=u;l.download=aba+'.csv';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
  else if(b.id==='conferir'){previa=C.importa(aba,$('colar').value,E[aba],CONTAS);$('conf').innerHTML=conferencia()}
  else if(b.id==='gravar-imp'&&previa){const n=previa.novos.length;previa.novos.forEach(o=>E[aba].push(Object.assign({id:E.seq++},o)));previa=null;grava();desenha();msg(n+' registro(s) gravado(s).',true)}});
document.addEventListener('input',ev=>{if(ev.target.id==='busca'){busca=ev.target.value;apagar=null;$('lista').innerHTML=tabela()}
  else if(ev.target.id==='colar'&&previa){previa=null;$('conf').innerHTML=''}});
document.addEventListener('submit',ev=>{ev.preventDefault();const r={};ev.target.querySelectorAll('[data-k]').forEach(i=>r[i.dataset.k]=i.value);
  const e=C.valida(aba,r,E[aba],edit,CONTAS);if(e.length){msg(e.map(esc).join('<br>'));$('msg').scrollIntoView({block:'nearest'});return}
  const o=C.normaliza(aba,r);if(edit!=null){const i=E[aba].findIndex(x=>x.id===edit);E[aba][i]=Object.assign({id:edit},o)}else E[aba].push(Object.assign({id:E.seq++},o));
  edit=null;grava();desenha();msg('Gravado neste navegador.',true)});
desenha();
})();
