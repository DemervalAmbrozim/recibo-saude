// Tela da Folha da empresa: 1 Empresa > 2 Pessoas > 3 Rubricas > 4 Lançamentos > 5 Calcular > 6 Fechar. Ensaio: guarda só no navegador.
(function(){
'use strict';
const CH='folhaEmpresaEnsaio:v1',$=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>{const s=String(v==null?'':v).trim();if(!s)return 0;const n=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s);return isNaN(n)?NaN:n};
const BR=d=>String(d||'').split('-').reverse().join('/');
const vazio=()=>({empresa:{razao:'',cnpj:''},funcionarios:[],socios:[],rubricas:[],meses:{},venc:{},seq:1});
let E=vazio(),passo=0,sel=0,edit=null,editS=null,podeGravar=true;
function leLocal(){try{const x=JSON.parse(localStorage.getItem(CH)||'null');if(x&&x.funcionarios)return Object.assign(vazio(),x)}catch(e){podeGravar=false}return vazio()}
E=leLocal();
// Banco (SQL 117): BANCO preenchido quando há login; EMP = empresa escolhida (vazio = ensaio local). Nada da empresa fica guardado no navegador.
let BANCO=null,EMP='',versao=0,salvo='',gravando=false,pendente=false,textoBanco='',novaVersao=false;
const CHE='folhaEmpresaEscolhida';
// meses só abertos para olhar não contam como alteração
function limpo(){const c=JSON.parse(JSON.stringify(E));for(const k of Object.keys(c.meses)){const m=c.meses[k];if(!m.fechada&&!(m.feriados||[]).length&&!Object.keys(m.lancamentos||{}).length&&!(m.reaberturas||[]).length&&!Object.keys(m.fatorR||{}).length)delete c.meses[k]}return c}
function grava(){if(EMP){salvaBanco();return}try{localStorage.setItem(CH,JSON.stringify(E));podeGravar=true}catch(e){podeGravar=false}status()}
const hora=()=>new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const traduz=e=>typeof traduzErroPj==='function'?traduzErroPj(e):String(e&&e.message||e);
async function salvaBanco(){pendente=true;if(gravando)return;gravando=true;const emp=EMP;
  try{while(pendente&&EMP===emp){pendente=false;const c=limpo(),t=JSON.stringify(c);if(t===salvo)continue;textoBanco='gravando...';status();
      versao=await BANCO.gravar(emp,versao,c);salvo=t;textoBanco='salvo no banco às '+hora();novaVersao=false}}
  catch(e){if(/alterada por outra pessoa/.test(String(e.message))){await carrega(emp);msg(traduz(e))}else{pendente=true;textoBanco='NÃO SALVO';msg('Não gravei: '+traduz(e)+' Toque em Atualizar ou tente de novo.')}}
  finally{gravando=false;status()}}
async function carrega(emp){const r=await BANCO.ler(emp);if(EMP!==emp)return;
  E=Object.assign(vazio(),r?r.estado:{});if(!E.empresa.razao){const x=BANCO.empresas.find(k=>k.id===emp);E.empresa={razao:x?x.razao_social:'',cnpj:x&&x.cnpj||''}}
  versao=r?r.versao:0;salvo=r?JSON.stringify(limpo()):'';pendente=false;novaVersao=false;textoBanco=r?'carregado do banco':'ainda sem lançamentos no banco';desenha()}
async function escolhe(emp){EMP=emp;try{localStorage.setItem(CHE,emp||'ensaio')}catch(e){podeGravar=false}sel=0;edit=editS=null;msg('');
  $('apagar').hidden=!!emp;$('atualizar').hidden=!emp;
  $('aviso-modo').innerHTML=emp?'<b>Folha compartilhada de teste.</b> Os dados ficam no banco e são vistos pelo dono, pela equipe e pelo contador designado. Nada vai ao governo e esta ainda não é a folha oficial. Os valores são estimativas para o contador conferir.':'<b>Ensaio.</b> Os dados ficam só neste navegador: nada vai ao banco nem ao governo. Os valores são estimativas para o contador conferir.';
  if(!emp){E=leLocal();desenha();return}
  try{await carrega(emp)}catch(e){EMP='';$('onde').value='';await escolhe('');msg('Não consegui abrir a empresa: '+traduz(e))}}
// outra pessoa gravou: carrega sozinho se ninguém está digitando; senão, avisa
async function confere(){if(!EMP||gravando||pendente||document.hidden)return;try{const r=await BANCO.versao(EMP);if(!r||r.versao<=versao||gravando)return;
    const a=document.activeElement,digitando=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.id!=='comp'&&a.id!=='onde',sujo=passo===3&&mudouLanc();
    if(digitando||sujo){if(!novaVersao){novaVersao=true;msg('Outra pessoa alterou esta folha. Toque em Atualizar antes de continuar.')}return}
    await carrega(EMP);msg('Folha atualizada com a alteração da outra pessoa.',true)}catch(e){textoBanco='sem conexão com o banco';status()}}
async function iniciaBanco(){const o=$('onde-info');let b;
  try{b=await window.folhaBanco.ligar()}catch(e){o.textContent='Não consegui conectar ao banco agora: '+traduz(e);return}
  if(b.modo!=='ok'){o.innerHTML=b.modo==='sem-login'?'Para trabalhar na folha compartilhada, <a href="../painel.html">entre no painel com o seu e-mail e o 2º fator</a> e volte a esta página.':b.modo==='sem-2fator'?'Confirme o código do 2º fator no <a href="../painel.html">painel</a> e volte a esta página.':b.modo==='sem-empresa'?'Sua conta não tem empresa liberada para a folha.':'Sem conexão com o banco: modo ensaio.';return}
  BANCO=b;const s=$('onde');s.innerHTML=b.empresas.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.razao_social||'Empresa sem nome')+' (no banco)</option>').join('')+'<option value="">Ensaio só neste navegador</option>';
  let ant=null;try{ant=localStorage.getItem(CHE)}catch(e){ant=null}
  s.value=ant==='ensaio'?'':b.empresas.some(e=>e.id===ant)?ant:b.empresas[0].id;s.disabled=false;o.textContent='';
  s.addEventListener('change',()=>{if(EMP&&(gravando||pendente)){s.value=EMP;msg('Aguarde a gravação terminar para trocar de empresa.');return}escolhe(s.value)});
  await escolhe(s.value);setInterval(confere,15000);document.addEventListener('visibilitychange',confere)}
const comp=()=>$('comp').value;
const mes=()=>E.meses[comp()]||(E.meses[comp()]={feriados:[],lancamentos:{},fechada:null,reaberturas:[],fatorR:{}});
const fechada=()=>!!mes().fechada;
function status(){const f=!!(E.meses[comp()]||{}).fechada;$('status').textContent=(E.empresa.razao||'Empresa sem nome')+' · '+E.funcionarios.length+' funcionário(s) · mês '+(f?'FECHADO':'aberto')+(EMP?' · '+textoBanco:podeGravar?'':' · este navegador não está guardando os dados')}
function msg(t,ok){$('msg').innerHTML=t?'<div class="alerta'+(ok?'':' crit')+'">'+esc(t)+'</div>':''}
const tab=(h,L,n)=>'<div class="tbl"><table><tr>'+h.map((x,i)=>'<th'+(n&&n[i]?' class="n"':'')+'>'+esc(x)+'</th>').join('')+'</tr>'+L.map(r=>'<tr>'+r.map((x,i)=>'<td'+(n&&n[i]?' class="n"':'')+'>'+x+'</td>').join('')+'</tr>').join('')+'</table></div>';
const campo=(id,rot,val,extra)=>'<label>'+esc(rot)+'<input id="'+id+'" value="'+esc(val==null?'':val)+'" '+(extra||'')+'></label>';
const lista=(id,rot,val,ops)=>'<label>'+esc(rot)+'<select id="'+id+'">'+ops.map(o=>'<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
const bt=(a,t,cls,dado)=>'<button type="button" class="'+(cls||'s')+'" data-a="'+a+'"'+(dado!=null?' data-d="'+esc(dado)+'"':'')+'>'+esc(t)+'</button>';
const v=id=>$(id)?$(id).value.trim():'';
const NOMES=['1 Empresa','2 Funcionários e sócios','3 Rubricas','4 Lançamentos do mês','5 Calcular','6 Fechar e apurar'];
const calc=()=>calculaEmpresa(E,comp());
const aviso=t=>'<div class="alerta">'+esc(t)+'</div>';
const travado=()=>fechada()?aviso('Mês fechado em '+mes().fechada.em+'. Para alterar, reabra em Fechar e apurar.'):'';

function patronalHtml(res){const p=res&&res.patronal;if(!p)return '<p class="sub">Custo patronal: informe o regime da empresa no passo 1 (Empresa) para ver o custo mensal com a patronal.</p>';
  if(!p.ok)return '<div class="alerta crit" role="alert">'+esc((p.erros||[]).join(' '))+'</div>';
  const t=res.totais,col=x=>x==null?'<b>não informado</b>':B(x);
  return '<h3>Custo mensal com a patronal</h3>'+tab(['Item','Valor'],[['Base (INSS dos empregados)',B(p.base)],['Patronal (20%)',B(p.patronal)],['RAT x FAP',col(p.rat)],['Terceiros',col(p.terceiros)],['Patronal total',B(p.total)],['Custo mensal da equipe com a patronal','<b>'+B(t.custoMensalComPatronal)+'</b>']],[0,1])
    +(p.completo?'':'<div class="alerta" role="alert"><b>Custo patronal incompleto:</b> faltam RAT, FAP ou terceiros na ficha da empresa. O valor acima soma só o que foi informado: a conferir com o contador.</div>')+(p.avisos||[]).map(aviso).join('')}
const REG_PAT=[['','Não informado'],['simples_anexos_i_ii_iii_v','Simples, Anexos I, II, III ou V (a patronal já está no DAS)'],['simples_anexo_iv','Simples, Anexo IV (a patronal é paga fora do DAS)'],['demais','Lucro Presumido, Lucro Real ou outro regime']];
function tEmpresa(){const p=E.empresa.patronal||{},tc=(p.terceiros&&p.terceiros[0])?p.terceiros[0].aliquota:'';
  return '<h2>Empresa</h2><div class="grid">'+campo('e-razao','Razão social',E.empresa.razao)+campo('e-cnpj','CNPJ',E.empresa.cnpj,'inputmode="numeric"')+'</div>'
  +'<h3>Contribuição patronal (custo da empresa)</h3><p class="sub">Serve para mostrar o custo mensal com a patronal. O que ficar vazio NÃO é chutado: o custo aparece como incompleto, a conferir com o contador.</p><div class="grid">'
  +lista('e-reg','Regime da empresa',p.regime||'',REG_PAT)+campo('e-rat','RAT: 1, 2 ou 3 (pelo CNAE; vazio se não souber)',p.rat==null?'':p.rat,'inputmode="decimal"')+campo('e-fap','FAP: de 0,5 a 2 (vazio se não souber)',p.fap==null?'':p.fap,'inputmode="decimal"')+campo('e-terc','Terceiros (Sistema S): soma das alíquotas em % (vazio se não souber)',tc,'inputmode="decimal"')+'</div>'
  +'<div class="linha">'+bt('empresa','Guardar e continuar','p')+'</div>'}
function tPessoas(){const f=E.funcionarios.find(x=>x.id===edit)||{divisor:220},s=E.socios.find(x=>x.id===editS)||{},ben=(f.beneficios||[]).map(b=>[b.nome,b.custoEmpresa||0,b.desconto||0].join('; ')).join('\n');
  return '<h2>Funcionários ('+E.funcionarios.length+')</h2>'+(E.funcionarios.length?tab(['Nome','Cargo','Admissão','Salário',''],E.funcionarios.map(x=>[esc(x.nome),esc(x.cargo),BR(x.admissao),B(x.salario),bt('f-edit','Editar','s',x.id)+' '+bt('f-del','Excluir','s',x.id)]),[0,0,0,1,0]):'<p class="sub">Nenhum funcionário ainda.</p>')
  +'<h3>'+(edit?'Editar funcionário':'Novo funcionário')+'</h3><div class="grid">'+campo('f-nome','Nome completo',f.nome)+campo('f-cpf','CPF',f.cpf,'inputmode="numeric"')+campo('f-cargo','Cargo',f.cargo)+campo('f-adm','Admissão',f.admissao,'type="date"')+campo('f-sai','Desligamento (se houver)',f.desligamento,'type="date"')+campo('f-sal','Salário (R$)',f.salario,'inputmode="decimal"')
  +lista('f-div','Jornada (divisor)',f.divisor,[[220,'44 h por semana (220)'],[200,'40 h (200)'],[180,'36 h (180)'],[150,'30 h (150)']])+campo('f-dep','Dependentes do IRRF',f.dependentes||0,'inputmode="numeric"')+campo('f-sf','Filhos para salário-família',f.filhosSF||0,'inputmode="numeric"')+campo('f-vt','Custo do vale-transporte no mês (R$)',f.vtCusto||0,'inputmode="decimal"')
  +lista('f-pt','Pensão alimentícia (ofício)',f.pensaoTipo||'',[['','Sem pensão'],['valor_fixo','Valor fixo (R$)'],['percentual_bruto','% do bruto'],['percentual_liquido','% do líquido'],['percentual_sm','% do salário mínimo']])+campo('f-pv','Pensão: valor ou percentual',f.pensaoValor||0,'inputmode="decimal"')+campo('f-cons','Parcela do consignado (R$)',f.consignado||0,'inputmode="decimal"')+'</div>'
  +'<label style="margin-top:10px">Benefícios, um por linha: nome; custo da empresa; desconto do funcionário<textarea id="f-ben" style="min-height:80px" placeholder="Plano de saúde; 200; 50">'+esc(ben)+'</textarea></label><div class="linha">'+bt('f-salva',edit?'Guardar alterações':'Cadastrar funcionário','p')+(edit?bt('f-novo','Cancelar'):'')+'</div>'
  +'<h2 style="margin-top:22px">Sócios com pró-labore</h2>'+(E.socios.length?tab(['Nome','Pró-labore',''],E.socios.map(x=>[esc(x.nome),B(x.proLabore),bt('s-edit','Editar','s',x.id)+' '+bt('s-del','Excluir','s',x.id)]),[0,1,0]):'<p class="sub">Nenhum sócio.</p>')
  +'<div class="grid" style="margin-top:8px">'+campo('s-nome','Nome do sócio',s.nome)+campo('s-pl','Pró-labore (R$)',s.proLabore,'inputmode="decimal"')+campo('s-dep','Dependentes do IRRF',s.dependentes||0,'inputmode="numeric"')+'</div><div class="linha">'+bt('s-salva','Guardar sócio','p')+bt('ir','Continuar','s',2)+'</div>'}
function tRubricas(){const todas=FE_RUBRICAS.concat(E.rubricas),forma={auto:'automática',horas:'horas no mês',valor:'valor no mês',falta:'datas da falta',justificada:'datas',cadastro:'ficha do funcionário'},sn=x=>x?'sim':'não';
  return '<h2>Rubricas</h2><p class="sub">Cada linha da folha, com o tipo, de onde vem o valor e onde incide. As do sistema já estão prontas; cadastre as suas abaixo.</p>'
  +tab(['Código','Rubrica','Tipo','Como entra','INSS','IRRF','FGTS',''],todas.map(r=>{const m=E.rubricas.includes(r);return [esc(r.cod),esc(r.nome),esc(r.tipo),forma[r.forma]||'valor no mês',r.tipo==='provento'||r.inss!=null?sn(r.inss):'-',r.tipo==='provento'||r.irrf!=null?sn(r.irrf):'-',r.tipo==='provento'||r.fgts!=null?sn(r.fgts):'-',m?bt('r-del','Excluir','s',r.cod):'']}))
  +'<h3>Nova rubrica</h3><div class="grid">'+campo('r-cod','Código','','maxlength="12"')+campo('r-nome','Nome','')+lista('r-tipo','Tipo','provento',[['provento','Provento'],['desconto','Desconto']])+'</div><div class="linha">'+['inss','irrf','fgts'].map(k=>'<label class="chk" style="flex:0 0 auto"><input type="checkbox" id="r-'+k+'" checked> Incide '+k.toUpperCase()+'</label>').join('')+'</div>'
  +'<p class="sub">As incidências valem para proventos. Desconto cadastrado aqui só reduz o líquido, não a base. Confira a incidência de cada rubrica nova.</p><div class="linha">'+bt('r-salva','Cadastrar rubrica','p')+bt('ir','Continuar','s',3)+'</div>'}
function tLanc(){if(!E.funcionarios.length)return '<h2>Lançamentos do mês</h2>'+aviso('Cadastre os funcionários em Funcionários e sócios.')+'<div class="linha">'+bt('ir','Ir para Funcionários e sócios','p',1)+'</div>';
  sel=Math.max(0,Math.min(sel,E.funcionarios.length-1));const M=mes(),f=E.funcionarios[sel],l=M.lancamentos[f.id]||{},d=fechada()?'disabled':'';
  const datas=(k,rot)=>'<div><div class="linha"><label>'+rot+'<input type="date" id="d-'+k+'" min="'+comp()+'-01" max="'+comp()+'-31" '+d+'></label>'+(d?'':bt('d-add','Acrescentar','s',k))+'</div><div class="chips">'+((k==='feriados'?M.feriados:l[k]||[]).map(x=>d?'<span class="tag">'+BR(x)+'</span>':bt('d-del',BR(x)+' ✕','s',k+'|'+x)).join('')||'<span class="sub">nenhum</span>')+'</div></div>';
  const rubV=E.rubricas;
  return '<h2>Lançamentos de '+BR(comp()).replace(/^\//,'')+'</h2>'+travado()+datas('feriados','Feriado do mês (vale para todos)')
  +'<div class="linha">'+lista('l-func','Funcionário '+(sel+1)+' de '+E.funcionarios.length,sel,E.funcionarios.map((x,i)=>[i,x.nome+(M.lancamentos[x.id]?' ✓':'')]))+'</div><p class="sub">Salário de '+B(f.salario)+' entra sozinho.</p>'
  +datas('faltas','Falta injustificada')+datas('justificadas','Falta justificada (atestado)')
  +'<div class="grid" style="margin-top:12px">'+[['heNormais','Horas extras 50% (horas)'],['heDescanso','Horas extras 100% (horas)'],['horasNoturnasRelogio','Horas noturnas de relógio (22h às 5h; converto em hora reduzida de 52min30s)'],['horasNoturnas','Adicional noturno (ou informe aqui as horas já convertidas)'],['atrasoHoras','Atrasos (horas)'],['comissao','Comissão (R$)'],['adiantamento','Adiantamento já pago (R$)']].map(c=>campo('l-'+c[0],c[1],l[c[0]]||'','inputmode="decimal" '+d)).join('')+'</div>'
  +'<h3>Outras rubricas</h3>'+(rubV.length?'<div class="grid">'+rubV.map(r=>{const it=(l.itens||[]).find(i=>i.cod===r.cod);return campo('i-'+r.cod,r.nome+' ('+r.tipo+', R$)',it?it.valor:'','inputmode="decimal" data-rub="'+esc(r.cod)+'" '+d)}).join('')+'</div>':'<p class="sub">Sem rubricas próprias (crie em Rubricas).</p>')
  +'<div class="linha">'+(d?'':bt('l-salva',sel<E.funcionarios.length-1?'Salvar e ir ao próximo':'Salvar','p'))+(sel>0?bt('l-ant','Anterior'):'')+bt('ir','Calcular a folha','s',4)+'</div>'}
function resultado(res){const t=res.totais;
  return res.erros.map(x=>'<div class="alerta crit">'+esc(x)+'</div>').join('')
  +tab(['Quem','Proventos','Descontos','Líquido','FGTS'],res.itens.filter(i=>i.r.ok).map(i=>[esc(i.nome),B(i.r.totalProventos),B(i.r.totalDescontos),B(i.r.liquido),B(i.r.fgts)]).concat(res.socios.filter(i=>i.r.ok).map(i=>[esc(i.nome)+' (pró-labore)',B(i.r.bruto),B(i.r.inss+i.r.irrf),B(i.r.liquido),B(0)])).concat([['<b>Total</b>','<b>'+B(t.proventos+t.proLabore)+'</b>','<b>'+B(t.descontos+t.inssSocios+t.irrfSocios)+'</b>','<b>'+B(t.liquido+t.liquidoSocios)+'</b>','<b>'+B(t.fgts)+'</b>']]),[0,1,1,1,1])
  +res.itens.filter(i=>i.r.ok).map(i=>'<details><summary><b>'+esc(i.nome)+'</b>: líquido '+B(i.r.liquido)+'</summary>'+tab(['Cód.','Rubrica','Referência','Provento','Desconto'],i.r.proventos.map(p=>[esc(p.cod),esc(p.desc),esc(p.ref||''),B(p.valor),'']).concat(i.r.descontos.map(p=>[esc(p.cod),esc(p.desc),esc(p.ref||''),'',B(p.valor)])),[0,0,0,1,1])+(i.r.justificadas?'<p class="sub">Faltas justificadas: '+i.r.justificadas+' (sem desconto).</p>':'')+i.r.alertas.map(aviso).join('')+'</details>').join('')}
function tCalc(){const res=fechada()?mes().fechada.res:calc();return '<h2>Folha calculada (prévia)</h2>'+travado()+resultado(res)+'<div class="linha">'+bt('ir','Ajustar lançamentos','s',3)+(res.ok?bt('ir','Ir ao fechamento','p',5):'')+'</div>'}
function tFechar(){const F=mes().fechada,res=F?F.res:calc(),t=res.totais,c=comp();
  if(!res.ok)return '<h2>Fechar e apurar</h2>'+res.erros.map(x=>'<div class="alerta crit">'+esc(x)+'</div>').join('')+'<div class="linha">'+bt('ir','Voltar aos lançamentos','p',3)+'</div>';
  const venc=VENC_PADRAO.filter(p=>['esocial','fgts','inss'].includes(p.id)).map(p=>{const q=Object.assign({},p,E.venc[p.id]||{}),r=vencimento(q,c);return [esc(p.nome),BR(r.data)+(r.moveu?' <span class="sub">(dia '+q.dia+' não é útil)</span>':''),'<input id="v-dia-'+p.id+'" value="'+q.dia+'" inputmode="numeric" style="width:70px" aria-label="Dia de '+esc(p.nome)+'">','<select id="v-reg-'+p.id+'" aria-label="Regra">'+['antecipa','posterga'].map(x=>'<option'+(q.regra===x?' selected':'')+'>'+x+'</option>').join('')+'</select>']});
  const fr=mes().fatorR||{},so=E.socios.find(s=>+s.proLabore>0)||E.socios[0];let aFR='';
  if(fr.receita12){const a=avisoFatorR({comp:c,receita12:num(fr.receita12),folha11:num(fr.folha11),folhaMes:t.folhaFatorR,socio:so,jaFechada:!!F});
    aFR=!a.ok?a.erros.map(aviso).join(''):'<p>Fator R: <span class="big">'+(a.fatorR*100).toFixed(2).replace('.',',')+'%</span> · <span class="tag'+(a.anexo==='V'?' ruim':'')+'">Anexo '+a.anexo+'</span> · pesa no DAS de <b>'+BR(a.afeta).replace(/^\//,'')+'</b></p>'+(a.falta?aviso('Faltam '+B(a.falta)+' de folha neste mês para o Anexo III.'+(a.custo?' Se for pró-labore de '+esc(so.nome)+': passaria a '+B(a.custo.proLaboreNovo)+', com mais '+B(a.custo.inss)+' de INSS e '+B(a.custo.irrf)+' de IRRF.':'')+' '+a.alerta):'')}
  return '<h2>Apurações de '+BR(c).replace(/^\//,'')+'</h2>'+travado()
  +tab(['Apuração','Valor'],[['Líquido a pagar aos funcionários',B(t.liquido)],['Líquido de pró-labore',B(t.liquidoSocios)],['INSS a recolher (descontado, menos salário-família)','<b>'+B(t.inssRecolher)+'</b>'],['IRRF a recolher',B(t.irrfRecolher)],['FGTS a recolher','<b>'+B(t.fgts)+'</b>'],['Pensão a repassar',B(t.pensao)],['Consignado a repassar',B(t.consignado)],['Benefícios pagos pela empresa',B(t.beneficios)],['Folha que conta no Fator R (remuneração, pró-labore e FGTS)',B(t.folhaFatorR)]],[0,1])
  +patronalHtml(res)+'<p class="sub">No Simples (Anexos I, II, III e V) a contribuição patronal já está no DAS. A compensação do salário-família é do contador.</p>'
  +'<h3>Vencimentos</h3>'+tab(['Obrigação','Vence em','Dia','Se não for útil'],venc)+'<div class="linha">'+bt('v-salva','Aplicar vencimentos')+'</div><p class="sub">Feriados nacionais e Sexta-feira Santa já contam; os locais o contador confere.</p>'
  +'<h3>Fator R</h3><div class="grid">'+campo('fr-rec','Receita dos 12 meses até este (R$)',fr.receita12||'','inputmode="decimal"')+campo('fr-fol','Folha do Fator R nos 11 meses anteriores (R$)',fr.folha11||'','inputmode="decimal"')+'</div><div class="linha">'+bt('fr-calc','Calcular o Fator R')+'</div>'+aFR
  +(F?'<h3>Holerites</h3><div class="linha">'+res.itens.map(i=>bt('hol','Holerite de '+i.nome,'s',i.id)).join('')+'</div><div id="hol-out"></div>'
     +'<h3>eSocial: eventos deste fechamento</h3>'+tab(['Ordem','Evento','Quem'],eventosDoFechamento(res).map((x,i)=>[i+1,x.tipo,esc(x.quem)]))+'<p class="sub">Lista do que precisa ir ao eSocial; este ensaio não gera nem transmite. Admissões (S-2200) precisam estar aceitas antes.</p>'
     +'<h3>Reabrir</h3><div class="grid">'+campo('re-mot','Motivo da reabertura (mínimo 10 letras)','')+'</div><div class="linha">'+bt('reabrir','Reabrir o mês')+'</div>'
    :'<h3>Fechamento</h3><p class="sub">Depois de fechar, os lançamentos e os valores deste mês não mudam sem reabertura com motivo.</p><div class="linha">'+bt('fechar','Fechar a folha do mês','p')+bt('ir','Voltar à prévia','s',4)+'</div>')
  +((mes().reaberturas||[]).length?'<p class="sub">Reaberturas: '+mes().reaberturas.map(r=>esc(r.em+' ('+r.motivo+')')).join('; ')+'</p>':'')}
const TELAS=[tEmpresa,tPessoas,tRubricas,tLanc,tCalc,tFechar];

// S-36: com empresa conectada, a prévia é cruzada com a folha oficial (pj_folha_mes) e a diferença aparece na própria tela.
let cruzaSeq=0;
async function cruzaOficial(){const meu=++cruzaSeq,emp=EMP;const t=$('tela');if(!t)return;const caixa=document.createElement('div');caixa.id='cruza-oficial';caixa.className='alerta';caixa.textContent='Conferindo com a folha oficial...';t.insertBefore(caixa,t.firstChild);
  try{const res=fechada()?mes().fechada.res:calc();if(!res||!res.ok){caixa.remove();return}
    const d=await BANCO.oficial(emp,comp()+'-01');if(meu!==cruzaSeq||emp!==EMP){caixa.remove();return}
    const itens=res.itens.map(i=>{const f=E.funcionarios.find(y=>y.id===i.id);return Object.assign({},i,{cpf:f&&f.cpf||''})});const x=window.cruzaFolhaOficial({itens:itens,oficiais:d.oficiais,empregados:d.empregados});caixa.className='alerta'+(x.confere?'':' crit');caixa.innerHTML='<b>Folha oficial:</b> '+esc(x.aviso)}
  catch(e){if(meu===cruzaSeq){caixa.className='alerta crit';caixa.textContent='Não consegui conferir com a folha oficial ('+e.message+'). Não pague por esta prévia.'}}}
function desenha(){$('passos').innerHTML=NOMES.map((n,i)=>'<button role="tab" type="button" data-p="'+i+'" aria-selected="'+(i===passo)+'">'+n+'</button>').join('');
  try{$('tela').innerHTML=TELAS[passo]()}catch(e){$('tela').innerHTML='';msg('Não consegui montar a tela: '+e.message)}status();
  if(EMP&&BANCO&&BANCO.oficial&&(passo===4||passo===5))cruzaOficial();
  const s=$('l-func');if(s)s.onchange=()=>{guardaLanc();sel=+s.value;desenha()}}
const CAMPOS_L=['heNormais','heDescanso','horasNoturnasRelogio','horasNoturnas','atrasoHoras','comissao','adiantamento'];
function mudouLanc(){if(fechada()||!$('l-heNormais'))return false;const f=E.funcionarios[sel],l=(mes().lancamentos[f.id])||{};
  return CAMPOS_L.some(k=>(num(v('l-'+k))||0)!==(+l[k]||0))||[...document.querySelectorAll('[data-rub]')].some(i=>(num(i.value)||0)!==+(((l.itens||[]).find(x=>x.cod===i.dataset.rub)||{}).valor||0))}
function guardaLanc(forca){if(passo!==3||fechada()||!$('l-heNormais'))return true;if(!forca&&!mudouLanc())return true;const M=mes(),f=E.funcionarios[sel],l=M.lancamentos[f.id]||{};
  for(const k of CAMPOS_L){const n=num(v('l-'+k));if(isNaN(n)||n<0){msg('Valor inválido em um dos campos.');return false}l[k]=n}
  const itens=[];for(const i of document.querySelectorAll('[data-rub]')){const n=num(i.value);if(isNaN(n)||n<0){msg('Valor inválido em uma rubrica.');return false}if(n>0)itens.push({cod:i.dataset.rub,valor:n})}
  l.itens=itens;M.lancamentos[f.id]=l;grava();return true}
const A={
  ir:d=>{if(!guardaLanc())return false;passo=+d},
  empresa:()=>{if(v('e-razao').length<3)return msg('Informe a razão social.');
    const rat=v('e-rat'),fap=v('e-fap'),tc=v('e-terc'),r=num(rat),fp=num(fap),t=num(tc),reg=v('e-reg');
    if(reg&&reg!=='simples_anexos_i_ii_iii_v'&&((rat&&![1,2,3].includes(r))||(fap&&!(fp>=0.5&&fp<=2))||(tc&&!(t>=0&&t<=100))))return msg('Confira os números da patronal: RAT é 1, 2 ou 3; FAP vai de 0,5 a 2; terceiros é uma porcentagem.');
    const emp={razao:v('e-razao'),cnpj:v('e-cnpj')};
    if(reg){emp.patronal={regime:reg};if(rat)emp.patronal.rat=r;if(fap)emp.patronal.fap=fp;if(tc)emp.patronal.terceiros=[{cr:'total',aliquota:t}]}
    E.empresa=emp;passo=1;grava()},
  'f-edit':d=>{edit=d},'f-novo':()=>{edit=null},'s-edit':d=>{editS=d},
  'f-del':d=>{if(Object.values(E.meses).some(m=>m.fechada&&m.fechada.res.itens.some(i=>i.id===d)))return msg('Este funcionário está em mês fechado: informe o desligamento em vez de excluir.');E.funcionarios=E.funcionarios.filter(x=>x.id!==d);for(const m of Object.values(E.meses))delete m.lancamentos[d];if(edit===d)edit=null;grava()},
  'f-salva':()=>{const ben=[];for(const l of v('f-ben').split('\n').map(x=>x.trim()).filter(Boolean)){const p=l.split(';').map(x=>x.trim()),c=num(p[1]),d=num(p[2]);if(!p[0]||isNaN(c)||isNaN(d)||c<0||d<0)return msg('Benefício inválido: '+l);ben.push({nome:p[0],custoEmpresa:c,desconto:d})}
    const x={id:edit||'f'+E.seq,nome:v('f-nome'),cpf:v('f-cpf'),cargo:v('f-cargo'),admissao:v('f-adm'),desligamento:v('f-sai'),salario:num(v('f-sal')),divisor:+v('f-div'),dependentes:num(v('f-dep')),filhosSF:num(v('f-sf')),vtCusto:num(v('f-vt')),pensaoTipo:v('f-pt'),pensaoValor:num(v('f-pv')),consignado:num(v('f-cons')),beneficios:ben};
    if(['dependentes','filhosSF','vtCusto','pensaoValor','consignado'].some(k=>!(x[k]>=0)))return msg('Há número inválido na ficha.');
    const er=validaFuncionario(x,E.funcionarios);if(er.length)return msg('Corrija: '+er.join('; '));
    if(edit)E.funcionarios=E.funcionarios.map(o=>o.id===edit?x:o);else{E.funcionarios.push(x);E.seq++}edit=null;grava();msg('Funcionário guardado.',true)},
  's-salva':()=>{const p=num(v('s-pl'));if(v('s-nome').length<5||!(p>=0))return msg('Informe o nome completo e o pró-labore.');const x={id:editS||'s'+E.seq,nome:v('s-nome'),proLabore:p,dependentes:num(v('s-dep'))||0};if(editS)E.socios=E.socios.map(o=>o.id===editS?x:o);else{E.socios.push(x);E.seq++}editS=null;grava();msg('Sócio guardado.',true)},
  's-del':d=>{E.socios=E.socios.filter(x=>x.id!==d);if(editS===d)editS=null;grava()},
  'r-salva':()=>{const r={cod:v('r-cod').toUpperCase(),nome:v('r-nome'),tipo:v('r-tipo')};if(r.tipo==='provento')for(const k of['inss','irrf','fgts'])r[k]=$('r-'+k).checked;const er=validaRubrica(r,E.rubricas);if(er.length)return msg('Corrija: '+er.join('; '));E.rubricas.push(r);grava()},
  'r-del':d=>{if(Object.values(E.meses).some(m=>Object.values(m.lancamentos).some(l=>(l.itens||[]).some(i=>i.cod===d))))return msg('Rubrica usada em lançamento: apague o valor lançado antes.');E.rubricas=E.rubricas.filter(r=>r.cod!==d);grava()},
  'd-add':k=>{const x=v('d-'+k);if(!x||x.slice(0,7)!==comp())return msg('Escolha uma data dentro do mês.');if(!guardaLanc())return false;const M=mes();let L;if(k==='feriados')L=M.feriados;else{const f=E.funcionarios[sel],l=M.lancamentos[f.id]||(M.lancamentos[f.id]={});L=l[k]||(l[k]=[])}if(!L.includes(x)){L.push(x);L.sort()}grava()},
  'd-del':d=>{const [k,x]=d.split('|');if(!guardaLanc())return false;const M=mes(),L=k==='feriados'?M.feriados:M.lancamentos[E.funcionarios[sel].id][k],i=L.indexOf(x);if(i>=0)L.splice(i,1);grava()},
  'l-salva':()=>{if(!guardaLanc(true))return false;const f=E.funcionarios[sel],r=folhaDoFuncionario(f,mes().lancamentos[f.id],comp(),E.rubricas,mes().feriados);if(!r.ok)return msg(f.nome+': '+r.erros.join('; '));msg('Lançamentos de '+f.nome+' salvos. Líquido '+B(r.liquido)+'.',true);if(sel<E.funcionarios.length-1)sel++},
  'l-ant':()=>{if(!guardaLanc())return false;sel--},
  'v-salva':()=>{for(const id of['esocial','fgts','inss']){const d=Math.floor(num(v('v-dia-'+id)));if(!(d>=1&&d<=31))return msg('Dia de vencimento inválido.');E.venc[id]={dia:d,regra:v('v-reg-'+id)}}grava()},
  'fr-calc':()=>{const r=num(v('fr-rec')),f=num(v('fr-fol'));if(!(r>0)||!(f>=0)||v('fr-fol')==='')return msg('Informe a receita e a folha anteriores.');mes().fatorR={receita12:r,folha11:f};grava()},
  fechar:()=>{const res=calc();if(!res.ok)return msg('Há erro na folha.');mes().fechada={em:new Date().toLocaleString('pt-BR'),res:JSON.parse(JSON.stringify(res))};grava();msg('Folha fechada.',true)},
  reabrir:()=>{const m=v('re-mot');if(m.length<10)return msg('Escreva o motivo (mínimo 10 letras).');mes().reaberturas.push({em:new Date().toLocaleString('pt-BR'),motivo:m});mes().fechada=null;grava()},
  hol:id=>{const F=mes().fechada,i=F.res.itens.find(x=>x.id===id),f=E.funcionarios.find(x=>x.id===id)||{nome:i.nome};const o=$('hol-out');o.innerHTML='<iframe id="hol-q" title="Holerite" style="width:100%;height:520px;border:1px solid var(--line);background:#fff;border-radius:10px;margin-top:8px"></iframe><div class="linha"><button type="button" class="p" id="hol-imp">Imprimir ou salvar em PDF</button></div>';
    $('hol-q').srcdoc=holeriteHTML(i.r,{nome:E.empresa.razao,cnpj:E.empresa.cnpj},{nome:f.nome,cpf:f.cpf,cargo:f.cargo},comp());$('hol-imp').onclick=()=>$('hol-q').contentWindow.print();return false}};
$('tela').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;msg('');const r=A[b.dataset.a](b.dataset.d);if(r===undefined&&!$('msg').querySelector('.crit'))desenha();else status()});
$('passos').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;msg('');if(!guardaLanc())return;passo=+b.dataset.p;desenha()});
$('comp').value=new Date().toISOString().slice(0,7);
$('comp').addEventListener('change',()=>{if(!/^\d{4}-\d{2}$/.test(comp()))$('comp').value=new Date().toISOString().slice(0,7);if(comp()<'2026-01'||comp()>'2026-12'){msg('As tabelas de INSS e IRRF cadastradas são de 2026: escolha um mês de 2026.');$('comp').value='2026-11'}else msg('');sel=0;desenha()});
$('exemplo').addEventListener('click',()=>{if(E.funcionarios.length&&!confirm(EMP?'Substituir a folha compartilhada desta empresa pelo exemplo? A outra pessoa também verá a troca.':'Substituir o ensaio atual pelo exemplo?'))return;const emp0=E.empresa;E=vazio();E.empresa=EMP?emp0:{razao:'Clínica Exemplo Ltda',cnpj:''};
  E.funcionarios=[{id:'f1',nome:'Ana Exemplo',cpf:'529.982.247-25',cargo:'Recepcionista',admissao:'2025-03-01',salario:2200,divisor:220,dependentes:1,vtCusto:200,beneficios:[{nome:'Plano de saúde',custoEmpresa:200,desconto:50}]},{id:'f2',nome:'Bruno Exemplo',cpf:'111.444.777-35',cargo:'Fisioterapeuta',admissao:'2024-08-05',salario:4200,divisor:220,dependentes:0}];
  E.socios=[{id:'s3',nome:'Sócia Exemplo',proLabore:2500,dependentes:0}];E.seq=4;grava();passo=3;sel=0;desenha();msg('Exemplo com dados fictícios carregado.',true)});
$('apagar').addEventListener('click',()=>{if(!confirm('Apagar todos os dados deste ensaio?'))return;E=vazio();grava();passo=0;sel=0;edit=editS=null;desenha()});
$('atualizar').addEventListener('click',async()=>{if(!EMP||gravando)return;msg('');try{await carrega(EMP);msg('Folha atualizada.',true)}catch(e){msg('Não consegui atualizar: '+traduz(e))}});
window.addEventListener('beforeunload',e=>{if(EMP&&(gravando||pendente)){e.preventDefault();e.returnValue=''}});
desenha();
iniciaBanco();
})();
