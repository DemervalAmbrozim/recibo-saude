// Tela do Cadastro e dos Parâmetros da empresa. Ensaio: guarda só neste navegador. Nada vai ao banco.
(function(){
'use strict';
const CH='fichaEmpresaEnsaio:v1',F=window.FICHA,$=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nova=()=>({v:{},listas:{cnaes:[],socios:[]},vig:{},hist:[]});
let D,tela='cadastro',iv=0,podeGravar=true;
try{D=JSON.parse(localStorage.getItem(CH)||'null')}catch(e){D=null;podeGravar=false}
if(!D||!D.empresas)D={atual:'e1',empresas:{e1:nova()}};
const E=()=>D.empresas[D.atual];
function grava(){try{localStorage.setItem(CH,JSON.stringify(D));podeGravar=true}catch(e){podeGravar=false}
  $('estado').textContent=podeGravar?'Gravado neste navegador às '+new Date().toLocaleTimeString('pt-BR'):'Não consegui gravar neste navegador. Não feche a página.'}
function registra(campo,antes,depois,origem){E().hist.unshift({quando:new Date().toISOString(),campo,antes,depois,origem:origem||'digitado'});E().hist.length=Math.min(E().hist.length,500)}
// árvore de abas: caminho = ids do nível 1 até a aba que tem campos
let caminho=[];
function trilha(){const out=[];let l=F[tela],i=0;while(l){const n=l.find(a=>a.id===caminho[i])||l.find(a=>!a.inativa);out.push({lista:l,no:n});l=n.subs;i++}caminho=out.map(x=>x.no.id);return out}
const abaAtual=()=>{if(!F[tela])return null;const t=trilha(),n=t[t.length-1].no,v=t.map(x=>x.no).find(x=>x.vigencia);
  return Object.assign({},n,{nome:t.map(x=>x.no.nome).join(' › '),vigencia:!!v,idv:v&&v.id,nomev:v&&v.nome})};
// folhas na ordem, para o botão Próximo
function folhas(l,pre){return l.filter(a=>!a.inativa).flatMap(a=>a.subs?folhas(a.subs,pre.concat(a.id)):[{c:pre.concat(a.id),nome:a.nome}])}
function vigencias(a){const e=E(),k=a.idv;if(!e.vig[k])e.vig[k]=[{de:'',v:{}}];return e.vig[k]}
function valores(a){return a.vigencia?vigencias(a)[Math.min(iv,vigencias(a).length-1)].v:E().v}
const chave=(a,rot)=>a.id+'|'+rot;
function define(a,rot,val,origem){const o=valores(a),k=chave(a,rot),antes=o[k]||'';if(antes===val)return false;if(val==='')delete o[k];else o[k]=val;
  registra(a.nome+' › '+rot,antes,val,origem);return true}
function campo(a,txt){const [rot,t='']=txt.split('~'),v=valores(a)[chave(a,rot)]||'',d='data-rot="'+esc(rot)+'"';let c;
  if(t==='s'||t[0]==='{'){const op=t==='s'?['Sim','Não']:t.slice(1,-1).split(';');c='<select '+d+'><option value="">Não informado</option>'+op.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'}
  else if(t==='t')c='<textarea '+d+'>'+esc(v)+'</textarea>';
  else c='<input '+d+' type="'+(t==='d'?'date':t==='m'?'month':'text')+'"'+(t==='p'?' data-mascara="percentual" inputmode="numeric"':'')+' value="'+esc(v)+'" autocomplete="off">';
  return '<label'+(t==='t'?' class="largo"':'')+'>'+esc(rot)+c+'</label>'}
const LISTAS={cnaes:{titulo:'Atividades secundárias',cols:[['codigo','CNAE'],['descricao','Descrição']]},
  socios:{titulo:'Sócios',cols:[['nome','Nome'],['documento','CPF ou CNPJ'],['qualificacao','Qualificação'],['participacao','Participação (%)'],['administrador','Administrador (sim ou não)'],['prolabore','Pró-labore (R$)']]}};
function lista(id){const L=LISTAS[id],l=E().listas[id];
  return '<div class="card"><h2>'+L.titulo+' ('+l.length+')</h2><div class="tbl"><table><thead><tr>'+L.cols.map(c=>'<th>'+c[1]+'</th>').join('')+'<th></th></tr></thead><tbody>'+
  (l.length?l.map((x,i)=>'<tr>'+L.cols.map(c=>'<td><input'+(String(x[c[0]]||'').includes('*')?' data-sem-mascara':'')+' aria-label="'+c[1]+'" data-lista="'+id+'" data-i="'+i+'" data-col="'+c[0]+'" value="'+esc(x[c[0]]||'')+'"></td>').join('')+'<td><button type="button" class="s" data-tira="'+id+'" data-i="'+i+'">Excluir</button></td></tr>').join(''):'<tr><td colspan="'+(L.cols.length+1)+'" class="sub">Nenhum registro.</td></tr>')+
  '</tbody></table></div><p><button type="button" class="s" data-poe="'+id+'">Incluir</button></p></div>'}
function nomeEmp(e,i){return e.v['empresa|Razão social']||e.v['empresa|CNPJ']||'Empresa '+(i+1)+' (sem nome)'}
function desenha(){
  $('quem').innerHTML=Object.keys(D.empresas).map((k,i)=>'<option value="'+k+'"'+(k===D.atual?' selected':'')+'>'+esc(nomeEmp(D.empresas[k],i))+'</option>').join('');
  document.querySelectorAll('#telas button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tela===tela));
  const t=$('tela');
  if(tela==='historico'){$('abas').innerHTML='';const h=E().hist;
    t.innerHTML='<div class="card"><h2>Alterações ('+h.length+')</h2><div class="tbl"><table><thead><tr><th>Quando</th><th>Campo</th><th>Antes</th><th>Depois</th><th>Origem</th></tr></thead><tbody>'+(h.length?h.map(x=>'<tr><td>'+new Date(x.quando).toLocaleString('pt-BR')+'</td><td>'+esc(x.campo)+'</td><td>'+esc(x.antes)+'</td><td>'+esc(x.depois)+'</td><td>'+esc(x.origem)+'</td></tr>').join(''):'<tr><td colspan="5" class="sub">Nenhuma alteração ainda.</td></tr>')+'</tbody></table></div></div>';return}
  $('abas').innerHTML=trilha().map((x,i)=>'<nav role="tablist" class="n'+i+'">'+x.lista.map(a=>'<button type="button" role="tab" data-nivel="'+i+'" data-aba="'+a.id+'" aria-selected="'+(a.id===x.no.id)+'"'+(a.inativa?' disabled title="Aba inativa nesta empresa"':'')+'>'+a.nome+'</button>').join('')+'</nav>').join('');
  const a=abaAtual();let h='';
  if(a.id==='empresa')h+='<div class="card"><div class="linha"><label>CNPJ para buscar<input id="busca" data-mascara="cnpj" inputmode="numeric" maxlength="18" value="'+esc(E().v['empresa|CNPJ']||'')+'"></label><button type="button" class="p" id="receita">Puxar da Receita</button></div><p class="sub">Dados públicos do CNPJ, pela BrasilAPI ou pela Minha Receita. Só o número do CNPJ é enviado. Confira antes de usar.</p><p id="receita-msg" role="status" class="sub"></p></div>';
  if(a.vigencia){const l=vigencias(a);iv=Math.min(iv,l.length-1);
    h+='<div class="card"><div class="linha"><label>Vigência<select id="vig">'+l.map((x,i)=>'<option value="'+i+'"'+(i===iv?' selected':'')+'>'+(x.de?'A partir de '+x.de.split('-').reverse().join('/'):'Vigência sem data')+'</option>').join('')+'</select></label><label>Começa em<input type="month" id="vig-de" value="'+esc(l[iv].de)+'"></label><button type="button" class="s" id="vig-nova">Nova vigência (copia esta)</button></div></div>'}
  if(a.nota)h+='<p class="rasc">'+esc(a.nota)+'</p>';
  h+=(a.secoes||[]).map(s=>'<div class="card"><h2>'+esc(s.titulo)+'</h2><div class="grid">'+s.campos.split('|').map(c=>campo(a,c)).join('')+'</div></div>').join('');
  if(a.lista)h+=lista(a.lista);
  const fl=folhas(F[tela],[]),i=fl.findIndex(x=>x.c.join()===caminho.join()),prox=fl[i+1];
  h+='<p>'+(prox?'<button type="button" class="p" id="prox" data-vai="'+prox.c.join('/')+'">Próximo: '+prox.nome+'</button>':tela==='cadastro'?'<button type="button" class="p" id="prox" data-vai="parametros">Ir aos Parâmetros</button>':'')+'</p>';
  t.innerHTML=h}
const so=s=>String(s==null?'':s).replace(/\D/g,'');
const dataBR=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d:'';
async function receita(){const m=$('receita-msg'),n=so($('busca').value);if(n.length!==14){m.textContent='Digite os 14 números do CNPJ.';return}
  const quem=D.atual;m.textContent='Consultando…';let d,fonte='',naoAchou=0;
  // duas fontes públicas com o mesmo formato: se a primeira recusar, tenta a segunda
  for(const [nome,url] of [['BrasilAPI','https://brasilapi.com.br/api/cnpj/v1/'+n],['Minha Receita','https://minhareceita.org/'+n]]){
    try{const r=await fetch(url,{signal:(()=>{const ac=new AbortController();setTimeout(()=>ac.abort(),15000);return ac.signal})(),referrerPolicy:'no-referrer'});if(r.status===404){naoAchou++;continue}if(!r.ok)continue;d=await r.json();fonte=nome;break}catch(e){console.warn('[receita]',nome,e.message)}}
  if(!d){m.textContent=naoAchou===2?'CNPJ não encontrado na consulta.':'A consulta não respondeu. Tente de novo em instantes ou digite os dados.';return}
  if(quem!==D.atual){m.textContent='';return}
  const emp=F.cadastro[0],atv=F.cadastro[1];let q=0;
  const p=(a,rot,val)=>{val=val==null?'':String(val).trim();if(val&&define(a,rot,val,'Receita ('+fonte+')'))q++};
  const cn=s=>{s=so(s);return s.length>=6?s.padStart(7,'0').replace(/^(\d{4})(\d)(\d{2})$/,'$1-$2/$3'):''};
  const tel=so(d.ddd_telefone_1),fax=so(d.ddd_fax);
  [['Tipo de inscrição','CNPJ'],['CNPJ',n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5')],['Razão social',d.razao_social],['Nome',d.razao_social],['Nome fantasia',d.nome_fantasia],
   ['Natureza jurídica',[d.codigo_natureza_juridica,d.natureza_juridica].filter(Boolean).join(' - ')],['Tipo do endereço',d.descricao_tipo_de_logradouro],['Endereço',d.logradouro],['Número',d.numero],['Bairro',d.bairro],['Complemento',d.complemento],
   ['Código do município',d.codigo_municipio_ibge],['Município',d.municipio],['UF',d.uf],['CEP',so(d.cep).replace(/^(\d{5})(\d{3})$/,'$1-$2')],['DDD',tel.slice(0,2)],['Fone',tel.slice(2)],['Fax',fax],['E-mail',d.email],
   ['Início das atividades',dataBR(d.data_inicio_atividade)],['Situação',d.descricao_situacao_cadastral],['Data da situação',dataBR(d.data_situacao_cadastral)],['Motivo da situação',d.descricao_motivo_situacao_cadastral]].forEach(x=>p(emp,x[0],x[1]));
  p(atv,'CNAE principal',cn(d.cnae_fiscal));p(atv,'Descrição da atividade principal',d.cnae_fiscal_descricao);
  const sec=(d.cnaes_secundarios||[]).filter(x=>+x.codigo).map(x=>({codigo:cn(x.codigo),descricao:x.descricao||''}));
  const junta=(id,itens,k)=>{const l=E().listas[id];itens.forEach(x=>{if(x[k]&&!l.some(y=>y[k]===x[k])){l.push(x);registra(LISTAS[id].titulo,'',x[k],'Receita ('+fonte+')');q++}})};
  junta('cnaes',sec,'codigo');junta('socios',(d.qsa||[]).map(x=>({nome:x.nome_socio||'',documento:x.cnpj_cpf_do_socio||'',qualificacao:x.qualificacao_socio||''})),'nome');
  grava();desenha();$('receita-msg').textContent=q?q+' dados preenchidos ou atualizados pela '+fonte+'. Confira também Atividades e Quadro societário. As mudanças estão em Alterações.':'Nada mudou: os dados já estavam iguais.'}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const ds=b.dataset;
  if(ds.tela){tela=ds.tela;caminho=[];iv=0;desenha()}
  else if(ds.aba){const n=+ds.nivel;caminho=caminho.slice(0,n).concat(ds.aba);iv=0;desenha()}
  else if(ds.vai){if(ds.vai==='parametros'){tela='parametros';caminho=[]}else caminho=ds.vai.split('/');iv=0;desenha();scrollTo(0,0)}
  else if(ds.poe){E().listas[ds.poe].push({});registra(LISTAS[ds.poe].titulo,'','linha incluída');grava();desenha()}
  else if(ds.tira){const x=E().listas[ds.tira].splice(+ds.i,1)[0];registra(LISTAS[ds.tira].titulo,Object.values(x).filter(Boolean).join(', '),'excluído');grava();desenha()}
  else if(b.id==='receita')receita();
  else if(b.id==='nova'){const k='e'+Date.now();D.empresas[k]=nova();D.atual=k;tela='cadastro';caminho=[];iv=0;grava();desenha()}
  else if(b.id==='vig-nova'){const a=abaAtual(),l=vigencias(a);l.push({de:'',v:Object.assign({},l[iv].v)});iv=l.length-1;registra(a.nomev+' › Vigência','','nova vigência');grava();desenha()}});
document.addEventListener('change',ev=>{const x=ev.target,ds=x.dataset;
  if(x.id==='quem'){D.atual=x.value;iv=0;grava();desenha()}
  else if(x.id==='vig'){iv=+x.value;desenha()}
  else if(x.id==='vig-de'){const a=abaAtual(),v=vigencias(a)[iv];registra(a.nomev+' › Vigência',v.de,x.value);v.de=x.value;grava();desenha()}
  else if(ds.rot){if(define(abaAtual(),ds.rot,x.value.trim())){grava();if(caminho[0]==='empresa'&&(ds.rot==='Razão social'||ds.rot==='CNPJ')){const o=$('quem').selectedOptions[0];o.textContent=nomeEmp(E(),$('quem').selectedIndex)}}}
  else if(ds.lista){const it=E().listas[ds.lista][+ds.i],antes=it[ds.col]||'';if(antes!==x.value){it[ds.col]=x.value;registra(LISTAS[ds.lista].titulo+' › '+ds.col,antes,x.value);grava()}}});
// dentro do menu do sistema: abre direto na parte pedida e sem cabeçalho repetido
if(location.search.includes('quadro'))document.body.classList.add('quadro');
if(F[location.hash.slice(1)])tela=location.hash.slice(1);
desenha();
})();
