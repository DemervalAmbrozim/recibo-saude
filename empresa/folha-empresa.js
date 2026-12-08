// Folha da empresa (29/11/2026, pedidos 1, 2, 3, 5, 7, 11, 12, 17 e 25 do contador). Só regra de negócio; a tela está em folha-empresa-tela.js.
// Reaproveita: folha.js (cálculo, pró-labore, holerite), folha-extras.js (pensão, consignado, adiantamento) e folha-faltas.js (DSR e feriado). Sem limite de funcionários.
(function(){
const f=n=>globalThis[n]; // usa as funções globais de regras.js, folha.js, folha-extras.js e folha-faltas.js
const c=v=>Math.round((v+Number.EPSILON)*100)/100,soma=(L,k)=>c(L.reduce((s,x)=>s+(+x[k]||0),0));
// forma: auto (sai sozinha), horas, valor, falta (por data), justificada, cadastro (vem da ficha do funcionário)
const RUBRICAS=[
 {cod:'001',nome:'Salário',tipo:'provento',forma:'auto',inss:1,irrf:1,fgts:1},
 {cod:'010',nome:'Horas extras 50%',tipo:'provento',forma:'horas',campo:'heNormais',inss:1,irrf:1,fgts:1},
 {cod:'011',nome:'Horas extras 100%',tipo:'provento',forma:'horas',campo:'heDescanso',inss:1,irrf:1,fgts:1},
 {cod:'020',nome:'Adicional noturno 20%',tipo:'provento',forma:'horas',campo:'horasNoturnas',inss:1,irrf:1,fgts:1},
 {cod:'030',nome:'Comissão',tipo:'provento',forma:'valor',campo:'comissao',inss:1,irrf:1,fgts:1},
 {cod:'040',nome:'DSR sobre variáveis',tipo:'provento',forma:'auto',inss:1,irrf:1,fgts:1},
 {cod:'050',nome:'Salário-família',tipo:'provento',forma:'auto',inss:0,irrf:0,fgts:0},
 {cod:'101',nome:'Falta injustificada',tipo:'desconto',forma:'falta',inss:1,irrf:1,fgts:1},
 {cod:'102',nome:'DSR e feriado perdidos',tipo:'desconto',forma:'auto',inss:1,irrf:1,fgts:1},
 {cod:'103',nome:'Atrasos',tipo:'desconto',forma:'horas',campo:'atrasoHoras',inss:1,irrf:1,fgts:1},
 {cod:'106',nome:'Falta justificada (atestado, licença)',tipo:'informativo',forma:'justificada',inss:0,irrf:0,fgts:0},
 {cod:'110',nome:'INSS',tipo:'desconto',forma:'auto'},{cod:'120',nome:'IRRF',tipo:'desconto',forma:'auto'},
 {cod:'130',nome:'Vale-transporte (até 6%)',tipo:'desconto',forma:'cadastro'},
 {cod:'140',nome:'Pensão alimentícia (judicial)',tipo:'desconto',forma:'cadastro'},
 {cod:'141',nome:'Empréstimo consignado',tipo:'desconto',forma:'cadastro'},
 {cod:'150',nome:'Adiantamento salarial',tipo:'desconto',forma:'valor',campo:'adiantamento'}];
function validaRubrica(r,existentes){const e=[];
  if(!/^[A-Za-z0-9]{1,12}$/.test(r.cod||''))e.push('código: até 12 letras ou números');
  if((existentes||[]).concat(RUBRICAS).some(x=>x.cod===r.cod))e.push('já existe rubrica com o código '+r.cod);
  if(String(r.nome||'').trim().length<3)e.push('nome com pelo menos 3 letras');
  if(!['provento','desconto','informativa','informativa_dedutora'].includes(r.tipo))e.push('escolha o tipo da rubrica');
  return e}
function cpfValido(v){const d=String(v||'').replace(/\D/g,'');if(d.length!==11||/^(\d)\1+$/.test(d))return false;
  for(const n of[9,10]){let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);if((s*10)%11%10!==+d[n])return false}return true}
function validaFuncionario(x,outros){const e=[];
  if(String(x.nome||'').trim().length<5)e.push('nome completo');
  if(!cpfValido(x.cpf))e.push('CPF inválido');
  else if((outros||[]).some(o=>o.id!==x.id&&String(o.cpf).replace(/\D/g,'')===String(x.cpf).replace(/\D/g,'')))e.push('CPF já cadastrado nesta empresa');
  if(!(+x.salario>0))e.push('salário');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(x.admissao||''))e.push('data de admissão');
  if(!(+x.divisor>0&&+x.divisor<=300))e.push('divisor da jornada');
  return e}
// dias de descanso (domingos e feriados) e dias úteis do mês, para o DSR
function diasDoMes(comp,feriados){const [a,m]=comp.split('-').map(Number),n=new Date(Date.UTC(a,m,0)).getUTCDate();let d=0;
  for(let i=1;i<=n;i++){const x=comp+'-'+String(i).padStart(2,'0');if(new Date(x+'T00:00:00Z').getUTCDay()===0||(feriados||[]).includes(x))d++}
  return {diasUteis:n-d,diasDescanso:d}}
// lan: {heNormais, heDescanso, horasNoturnas, atrasoHoras, comissao, adiantamento, faltas:[datas], justificadas:[datas], itens:[{cod, valor}]}
function folhaDoFuncionario(func,lan,comp,rubricas,feriados){
  lan=lan||{};feriados=feriados||[];
  const adm=String(func.admissao||''),mesAdm=adm.slice(0,7),mesSai=String(func.desligamento||'').slice(0,7);
  if(mesAdm>comp)return {ok:false,fora:true,erros:['admitido depois desta competência']};
  if(mesSai&&mesSai<comp)return {ok:false,fora:true,erros:['desligado antes desta competência']};
  if(mesSai===comp)return {ok:false,erros:['desligado neste mês: calcular a rescisão (calculadoras de verbas), não a folha mensal']};
  const alertas=[],S=+func.salario;
  const faltas=lan.faltas||[],just=lan.justificadas||[];
  if(faltas.some(d=>d.slice(0,7)!==comp)||just.some(d=>d.slice(0,7)!==comp))return {ok:false,erros:['há falta com data fora da competência']};
  if(faltas.some(d=>d<adm))return {ok:false,erros:['há falta antes da admissão']};
  if(faltas.some(d=>just.includes(d)))return {ok:false,erros:['o mesmo dia está como falta injustificada e justificada']};
  let ft=null;if(faltas.length){ft=f('calcFaltas')({salario:S,dias:faltas,feriados:feriados.filter(d=>d.slice(0,7)===comp)});if(!ft.ok)return ft}
  const mov={...diasDoMes(comp,feriados),faltasDias:ft?ft.faltas:0,dsrPerdidos:ft?ft.dsr+ft.feriadosPerdidos:0,outrosProventos:[],outrosDescontos:[]};
  for(const k of['heNormais','heDescanso','horasNoturnas','atrasoHoras','comissao'])mov[k]=+lan[k]||0;
  // hora noturna reduzida (CLT art. 73 §1º): 52min30s = 1 hora; quem informa as horas de relógio trabalhadas das 22h às 5h tem a conversão automática (60/52,5), salvo se já informou as horas convertidas
  if(!(+lan.horasNoturnas)&&+lan.horasNoturnasRelogio>0)mov.horasNoturnas=Math.round(+lan.horasNoturnasRelogio*60/52.5*100)/100;
  if(lan.adicHE!=null)mov.adicHE=+lan.adicHE;
  if(+lan.fgtsExtra>0)mov.fgtsExtra=+lan.fgtsExtra;
  if(+lan.diasFerias>0){mov.diasFerias=+lan.diasFerias;mov.ferias=lan.ferias||null}
  if(mesAdm===comp){mov.diasForaContrato=Math.min(30,+adm.slice(8,10)-1);if(mov.diasForaContrato)alertas.push('Admissão no mês: salário proporcional (base de 30 dias). Conferir.')}
  const infos={informativa:0,informativa_dedutora:0};
  for(const it of lan.itens||[]){const r=(rubricas||[]).find(x=>x.cod===it.cod),v=+it.valor;
    if(!r)return {ok:false,erros:['rubrica '+it.cod+' não cadastrada']};if(!(v>0))return {ok:false,erros:['valor inválido na rubrica '+r.nome]};
    if(r.tipo in infos){infos[r.tipo]=c(infos[r.tipo]+v);continue}
    if(r.tipo==='provento')mov.outrosProventos.push({cod:r.cod,desc:r.nome,valor:v,inss:!!r.inss,irrf:!!r.irrf,fgts:!!r.fgts});
    else mov.outrosDescontos.push({cod:r.cod,desc:r.nome,valor:v,reduzBase:!!r.reduzBase})}
  let custoBen=0;(func.beneficios||[]).forEach((b,i)=>{custoBen+=+b.custoEmpresa||0;if(+b.desconto>0)mov.outrosDescontos.push({cod:'B'+(i+1),desc:b.nome+' (parte do empregado)',valor:+b.desconto})});
  let psESocial=null;
  if(func.planoSaude&&f('planoSaudeFolha')){const ps=f('planoSaudeFolha')(func.planoSaude);if(!ps.ok)return {ok:false,erros:ps.erros};ps.linhas.forEach(l=>mov.outrosDescontos.push(l));custoBen+=ps.custoEmpresa;ps.avisos.forEach(x=>alertas.push(x));psESocial=ps.esocial}
  const opc={};
  if(func.pensaoTipo&&+func.pensaoValor>0)opc.pensao=func.pensaoTipo==='valor_fixo'?{tipo:'valor_fixo',valor:+func.pensaoValor}:{tipo:func.pensaoTipo,percentual:+func.pensaoValor/100};
  if(+func.consignado>0)opc.consignado={parcela:+func.consignado};
  if(+lan.adiantamento>0)opc.adiantamento={valor:+lan.adiantamento};
  const r=f('calculaFolhaCompleta')({salario:S,divisor:+func.divisor||220,dependentes:+func.dependentes||0,filhosSF:+func.filhosSF||0,vtCusto:+func.vtCusto||0,...(/aprendiz/i.test(func.vinculo||'')?{fgtsAliq:.02}:{})},mov,+comp.slice(0,4),opc);
  if(!r.ok)return r;
  return {...r,informativa:infos.informativa,informativaDedutora:infos.informativa_dedutora,alertas:alertas.concat(r.alertas||[]),justificadas:just.length,custoBeneficios:c(custoBen),planoSaudeESocial:psESocial}}
function calculaEmpresa(estado,comp){
  const mes=(estado.meses||{})[comp]||{},itens=[];
  for(const x of estado.funcionarios||[]){const r=folhaDoFuncionario(x,(mes.lancamentos||{})[x.id],comp,estado.rubricas,mes.feriados);if(r.fora)continue;itens.push({id:x.id,nome:x.nome,r})}
  const socios=(estado.socios||[]).filter(s=>+s.proLabore>0).map(s=>({id:s.id,nome:s.nome,r:f('calculaProLabore')(s,+comp.slice(0,4))}));
  const erros=itens.filter(i=>!i.r.ok).map(i=>i.nome+': '+i.r.erros.join('; ')).concat(socios.filter(i=>!i.r.ok).map(i=>i.nome+': '+i.r.erros.join('; ')));
  if(!itens.length&&!socios.length)erros.push('cadastre um funcionário ou um sócio com pró-labore');
  const ok=itens.filter(i=>i.r.ok).map(i=>i.r),so=socios.filter(i=>i.r.ok).map(i=>i.r);
  const t={funcionarios:ok.length,proventos:soma(ok,'totalProventos'),descontos:soma(ok,'totalDescontos'),liquido:soma(ok,'liquido'),bruto:soma(ok,'bruto'),
    inssEmpregados:c(soma(ok,'inss')+soma(ok,'inssFerias')),inssFerias:soma(ok,'inssFerias'),irrfEmpregados:soma(ok,'irrf'),fgts:soma(ok,'fgts'),salarioFamilia:soma(ok,'salarioFamilia'),beneficios:soma(ok,'custoBeneficios'),
    proLabore:soma(so,'bruto'),inssSocios:soma(so,'inss'),irrfSocios:soma(so,'irrf'),liquidoSocios:soma(so,'liquido'),
    pensao:c(ok.reduce((s,r)=>s+(r.pensao?r.pensao.valor:0),0)),consignado:c(ok.reduce((s,r)=>s+(r.consignado?r.consignado.desconto:0),0))};
  t.inssRecolher=c(Math.max(0,t.inssEmpregados+t.inssSocios-t.salarioFamilia));t.irrfRecolher=c(t.irrfEmpregados+t.irrfSocios);
  // 04/12/2026: custo patronal da empresa (custoPatronal, folha.js) sobre a base de INSS dos empregados. Só se a ficha da empresa tiver o regime; sem RAT, FAP ou terceiros fica incompleto e avisa. Pró-labore dos sócios NÃO entra aqui (o contador confere).
  const pe=estado.empresa&&estado.empresa.patronal;let patronal=null;
  if(pe&&pe.regime&&ok.length){patronal=f('custoPatronal')(soma(ok,'baseINSS'),pe);
    if(patronal.ok){t.patronal=patronal.total;t.custoMensalComPatronal=c(soma(ok,'custoMensal')+patronal.total);
      if(pe.regime!=='simples_anexos_i_ii_iii_v'&&so.length)patronal={...patronal,avisos:patronal.avisos.concat(['O pró-labore dos sócios não está na base do patronal: a conferir com o contador.'])}}}
  t.folhaFatorR=c(t.bruto+t.proLabore+t.fgts+soma(ok,'feriasBase')); // remuneração, pró-labore e FGTS (Res. CGSN 140, art. 26 §1º); conta o que for efetivamente pago e recolhido
  return {ok:!erros.length,erros,comp,itens,socios,totais:t,patronal}}
const mais=(comp,n)=>{const [a,m]=comp.split('-').map(Number),d=new Date(Date.UTC(a,m-1+n,1));return d.toISOString().slice(0,7)};
// DAS em que a folha deste mês começa a pesar: até 2026, o mês seguinte; apuração de 2027 em diante, dois meses depois (janela encerra no mês anterior ao anterior da apuração).
function dasAfetado(comp){const p=mais(comp,1);return p<'2027-01'?p:mais(comp,2)}
// receita12: 12 meses terminando nesta competência; folha11: folha que conta no Fator R nos 11 meses anteriores
function avisoFatorR({comp,receita12,folha11,folhaMes,socio,jaFechada}){
  const R=+receita12,F11=+folha11,FM=+folhaMes;
  if(!(R>0)||!(F11>=0)||folha11===''||folha11==null)return {ok:false,erros:['informe a receita dos 12 meses e a folha dos 11 meses anteriores']};
  const fr=(F11+FM)/R,falta=c(Math.max(0,.28*R-F11-FM)),anexo=falta>0?'V':'III';
  let custo=null;if(falta>0&&socio&&+socio.proLabore>=0){const ano=+comp.slice(0,4),base=+socio.proLabore||0,calc=v=>v>0?f('calculaProLabore')({...socio,proLabore:v},ano):{inss:0,irrf:0},a=calc(base),b=calc(c(base+falta+.004));
    custo={proLaboreNovo:c(base+falta+.004),inss:c(b.inss-a.inss),irrf:c(b.irrf-a.irrf)}}
  return {ok:true,fatorR:Math.floor(fr*10000)/10000,anexo,falta:falta>0?c(falta+.004):0,afeta:dasAfetado(comp),custo,
    alerta:falta>0?(jaFechada?'A folha deste mês já está fechada: o ajuste só vale a partir do mês que ainda será pago.':'Só conta o pró-labore pago e informado dentro do mês: ajuste antes de fechar.'):''}}
function eventosDoFechamento(res){const L=[];for(const i of res.itens)L.push({tipo:'S-1200',quem:i.nome},{tipo:'S-1210',quem:i.nome});for(const s of res.socios)L.push({tipo:'S-1200',quem:s.nome+' (sócio)'},{tipo:'S-1210',quem:s.nome+' (sócio)'});if(L.length)L.push({tipo:'S-1299',quem:'fechamento do mês'});return L}
const apiFolhaEmp={FE_RUBRICAS:RUBRICAS,validaRubrica,validaFuncionario,cpfValido,diasDoMes,folhaDoFuncionario,calculaEmpresa,dasAfetado,avisoFatorR,eventosDoFechamento};
if(typeof module!=='undefined')module.exports=apiFolhaEmp;
if(typeof window!=='undefined')Object.assign(window,apiFolhaEmp);
})();
