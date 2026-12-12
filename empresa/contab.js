// Contabilidade PJ da saúde (protótipo, 17/11/2026): cálculos do onboarding, do Simples (Anexo III/V pelo Fator R), da folha de empregados (sem limite desde a 117),
// do calendário fiscal, da abertura do CNPJ e dos alertas ao contador. Depende de regras.js (carneLeao, A3, SM, TETO, ultimoDiaUtil, dISO).
// ESTIMATIVAS para a profissional se organizar; quem apura, assina e transmite é o contador responsável (CRC). Nada aqui é promessa de economia.
// Fontes lidas: LC 123/2006 art. 3º, 18 §5º-B XVI/XIX/XX/XXI e §5º-M (Anexo III; abaixo de 28% de folha, Anexo V), art. 26 §2º; CGSN art. 6º §5º I (opção
// pelo Simples: 30 dias do último deferimento, no máximo 60 dias da abertura do CNPJ). Ver projeto/contabilidade-pj-conferencia-oficial-2026-11-16.md.

// ATENÇÃO: tabelas dos Anexos III e V e base do Fator R VIGENTES EM 2026. A Res. CGSN 190/2026 reescreve os Anexos I a V e muda o Fator R a partir de 2027, e a DEFIS é substituída por informações dentro do PGDAS-D (art. 72 revogado em 01/01/2027): ATUALIZAR antes de 01/01/2027.
const A5=[[180e3,.155,0],[360e3,.18,4500],[720e3,.195,9900],[1.8e6,.205,17100],[3.6e6,.23,62100],[4.8e6,.305,540000]]; // Anexo V, LC 155/2016 (igual a ferramentas/das.py)
// 2027 e 2028 (Res. CGSN 190/2026, art. 6º, lido nos PDFs oficiais em 17/11/2026, projeto/simples-2027-res-cgsn-190-2026-11-17.md): só a 6ª faixa muda (III 32,9%, V 30,4%); de 2029 voltam 33% e 30,5%.
const A3_2027=A3.slice(0,5).concat([[4.8e6,.329,648000]]),A5_2027=A5.slice(0,5).concat([[4.8e6,.304,540000]]);
const tabelaAnexo=(anexo,ano)=>{const a=ano&&ano>=2027&&ano<=2028;return anexo==='III'?(a?A3_2027:A3):(a?A5_2027:A5)};
const LIM_ME=360e3, LIM_EPP=4.8e6;
// INSS do empregado 2026 (progressivo; teto = TETO de regras.js): faixas sobre o salário mínimo e o teto da Portaria MPS/MF 13/2026
const INSS_EMP=[[1621,.075],[2902.84,.09],[4354.27,.12],[8475.55,.14]];
const DEP_IR=189.59;           // dedução por dependente, IRRF mensal
const HONORARIO={0:299,1:349,2:399,3:449}; // faixa SUGERIDA (pesquisa 16/11, projeto/contabilidade-pj-pesquisa-precos-folha): é estimativa, não preço fechado
const r2c=x=>Math.round(x*100)/100;

function efetivaAnexo(tab,rbt){const f=tab.find(x=>rbt<=x[0])||tab[tab.length-1];return rbt>0?Math.max(0,(rbt*f[1]-f[2])/rbt):tab[0][1]}

// Anexo III se folha de 12 meses ÷ receita de 12 meses >= 28%; senão Anexo V (LC 123 art. 18 §5º-M). Pró-labore entra na folha (§24).
function anexoSaude(rbt12,folha12,ano){const fr=rbt12>0?folha12/rbt12:0,anexo=fr>=.28?'III':'V';
  const ef=efetivaAnexo(tabelaAnexo(anexo,ano),rbt12);
  return {fatorR:r2c(fr*10000)/10000,anexo,efetiva:ef,porte:rbt12>LIM_EPP?'acima do Simples':rbt12>LIM_ME?'EPP':'ME',perto:rbt12>.8*LIM_ME&&rbt12<=LIM_ME?'perto do limite de ME (80%)':null}}

// Auditoria 21/11/2026: a tabela do INSS morava em dois arquivos. Agora vale a de folha.js (TABELAS_FOLHA) quando ela está carregada; INSS_EMP fica só como reserva.
function inssEmpregado(sal){if(typeof inssFolha==='function'&&typeof TABELAS_FOLHA!=='undefined'&&TABELAS_FOLHA[2026])return inssFolha(sal,2026);
  let t=0,ant=0;for(const [teto,al] of INSS_EMP){if(sal>ant)t+=(Math.min(sal,teto)-ant)*al;ant=teto}return r2c(t)}
const depIR=()=>typeof TABELAS_FOLHA!=='undefined'&&TABELAS_FOLHA[2026]?TABELAS_FOLHA[2026].depIR:DEP_IR;

// Holerite estimado. Simples Anexos I a III: sem INSS patronal (CPP no DAS) [LC 123 art. 13 VI; fora só o Anexo IV]; FGTS 8%.
function holerite(sal,{dependentes=0,vt=0}={}){const inss=inssEmpregado(sal),ir=carneLeao(sal,inss+dependentes*depIR()).devido;
  const vtd=Math.min(r2c(.06*sal),+vt||0),fgts=r2c(.08*sal),liquido=r2c(sal-inss-ir-vtd);
  // custo mensal médio com 13º e férias (+1/3) provisionados e FGTS sobre eles; vale-transporte pago pela empresa só na parte acima dos 6%
  const prov=sal/12+sal/12*4/3,custo=r2c(sal+fgts+prov+.08*prov+Math.max(0,(+vt||0)-vtd));
  return {salario:sal,inss,ir,vtDesconto:vtd,liquido,fgts,custoMensal:custo}}

// Simulação PJ x PF para a mesma receita. emp = [{salario}]. proLabore = null: o app propõe o menor que fecha o Fator R de 28%.
// Auditoria 17/11/2026: a folha usada no Fator R aqui é salário + FGTS; as normas incluem também 13º, 1/3 de férias e encargos, então esta simulação pode SUBESTIMAR a folha e sugerir pró-labore maior que o necessário. O contador calcula o Fator R oficial.
function simulaPJ({receita,despesas=0,emp=[],proLabore=null}){
  const R=+receita||0,rbt=R*12,folhaEmp=emp.reduce((s,e)=>s+e.salario*1.08,0); // salário + FGTS
  const alvo=Math.max(SM,r2c(.28*R-folhaEmp));
  const P=proLabore==null?(R>0?alvo:0):+proLabore;
  const fr=anexoSaude(rbt,12*(P+folhaEmp)),das=r2c(R*fr.efetiva);
  const inssP=r2c(.11*Math.min(P,TETO)),irP=P?carneLeao(P,inssP).devido:0,n=Math.min(emp.length,3);
  const contador=HONORARIO[n]-(emp.length?0:0);
  const folha=emp.map(e=>holerite(e.salario)),custoFolha=r2c(folha.reduce((s,h)=>s+h.custoMensal,0));
  const pjImp=r2c(das+inssP+irP),pjLiquido=r2c(R-despesas-pjImp-contador-custoFolha);
  // PF: INSS no plano simplificado (11% do salário mínimo) + Carnê-Leão com livro-caixa; sem contador e sem DAS. ISS e outras diferenças ficam de fora.
  const inssPF=r2c(.11*SM),clPF=carneLeao(R,despesas+inssPF).devido,pfImp=r2c(inssPF+clPF),pfLiquido=r2c(R-despesas-pfImp-custoFolha);
  return {receita:R,rbt12:rbt,proLabore:P,proLaboreAlvo:alvo,fatorR:fr.fatorR,anexo:fr.anexo,porte:fr.porte,perto:fr.perto,das,efetiva:fr.efetiva,inssP,irP,
    contador,custoFolha,folha,pj:{impostos:pjImp,liquido:pjLiquido},pf:{impostos:pfImp,liquido:pfLiquido},diferenca:r2c(pjLiquido-pfLiquido),
    aviso:'Estimativa com os números informados. Fica de fora o ISS fixo da pessoa física, o cartão e outras diferenças; o contador confirma.'}}

// ATENÇÃO (auditoria 17/11/2026): a Res. CGSN 183/2025 (DOU 13/10/2025) mudou o fluxo da empresa nova: a opção pode ser pedida junto com a inscrição do CNPJ; o texto consolidado do art. 6º da Res. 140 NÃO foi lido. Regra abaixo = anterior; o contador confirma.
// Prazo da opção pelo Simples para empresa nova: 30 dias do último deferimento (municipal ou estadual), no máximo 60 dias da abertura do CNPJ.
function prazoOpcaoSimples(abertura,deferimento){const d=s=>new Date(s+'T12:00:00'),mais=(x,n)=>{const y=new Date(x);y.setDate(y.getDate()+n);return dISO(y)};
  const a=mais(d(abertura),60),b=deferimento?mais(d(deferimento),30):a;return b<a?b:a}

// Custos públicos do 1º ano (projeto/custos-abertura-es-2026.md). null = não confirmado: aparece como "a confirmar", nunca como número inventado.
const JUNTA=437.43, A1=[150,300];
const CONSELHO={psicologia:{n:'CRP-16',v:238.49+95.39,fonte:'Res. CRP-16 001/2026'},fisioterapia:{n:'CREFITO-15',v:293+95,fonte:'página do CREFITO-15 (ano não informado; confirmar)'},
  'terapia ocupacional':{n:'CREFITO-15',v:293+95,fonte:'idem'}};
const ALVARA={vitoria:{v:498.62,nota:'Carta de Serviços de Vitória (03/12/2026), consultório de 1 a 200 m²; de 200,01 a 500 m²: R$ 1.385,04; de 500,01 a 6.000 m²: R$ 1.939,08; acima de 6.000 m²: R$ 2.770,10; atualizado a cada 1º de janeiro; pode haver dispensa por baixo risco (Decreto 17.876)'},'vila velha':{v:0,nota:'dispensado se baixo risco A; conferir o CNAE'},
  serra:{v:null,nota:'sem valor publicado'},cariacica:{v:null,nota:'a levantar'}};
function custosAbertura(cidade,profissao){const al=ALVARA[String(cidade||'').toLowerCase()]||{v:null,nota:'cidade fora do levantamento'},cs=CONSELHO[String(profissao||'').toLowerCase()];
  const itens=[{n:'Junta Comercial (JUCEES)',v:JUNTA,nota:'tabela oficial 2026'},{n:'Alvará',v:al.v,nota:al.nota},
    {n:'Registro da empresa no conselho'+(cs?' ('+cs.n+')':''),v:cs?r2c(cs.v):null,nota:cs?cs.fonte:'a levantar'},{n:'Certificado digital A1',v:null,faixa:A1,nota:'preço de mercado, vale 1 ano'}];
  const fixo=itens.reduce((s,i)=>s+(i.v||0),0),pend=itens.filter(i=>i.v==null&&!i.faixa).length;
  return {itens,min:r2c(fixo+A1[0]),max:r2c(fixo+A1[1]),pendentes:pend,txt:'faixa estimada; o valor exato é mostrado antes da contratação'}}

// Passos da abertura (projeto/checklist-abertura-cnpj-saude-2026-11-16.md). dono: contador | cliente | app. depende: ids que precisam estar feitos.
const PASSOS=[[0,'Contrato e proposta assinados','contador',[]],[1,'Viabilidade: nome, endereço e CNAE','contador',[0]],[2,'Tipo (SLU) e contrato social','contador',[1]],
  [3,'Protocolo na Junta (JUCEES)','contador',[2]],[4,'CNPJ e inscrição municipal','contador',[3]],[5,'Opção pelo Simples Nacional (prazo duro)','contador',[4]],
  [6,'Alvará de funcionamento','cliente',[4]],[7,'Vigilância Sanitária e CNES (se atender no consultório)','cliente',[6]],[8,'Registro da empresa no conselho','cliente',[4,6]],
  [9,'Certificado A1 (com emissão assistida, se quiser) e procurações no e-CAC','contador',[4]],[10,'Conta bancária PJ','cliente',[4]],[11,'NFS-e: habilitar e emitir a nota de teste','app',[4,5,9]],
  [12,'Transição PF para PJ (baixa de autônoma, avisar pagadores)','app',[5,11]],[13,'Pró-labore definido pelo Fator R e cadastro no eSocial','contador',[5,9]],
  [14,'Empregado: admissão e eSocial (se houver)','contador',[13]],[15,'Calendário fiscal ligado e 1º relatório mensal','app',[5,13]],[16,'Reunião de entrega','app',[15]]]
  .map(([id,titulo,dono,depende])=>({id,titulo,dono,depende}));
function proximosPassos(feitos){const f=new Set(feitos||[]);return PASSOS.filter(p=>!f.has(p.id)&&p.depende.every(d=>f.has(d)))}

// Calendário fiscal de 12 meses a partir de `de` (aaaa-mm). folha: tem empregado. O dia 20 não é movido aqui. Auditoria 17/11/2026: DAS vencido em dia sem expediente bancário vai para o dia útil SEGUINTE (nota da Receita); FGTS Digital, fontes secundárias dizem que ANTECIPA para o dia útil anterior (não confirmado no portal): o contador confere cada vencimento.
function calendario(de,{folha=false,proLabore=true,abertura=null,entraNoSimples2027=false}={}){const [a0,m0]=de.split('-').map(Number),ev=[],add=(data,titulo,tipo,critico)=>ev.push({data,titulo,tipo,critico:!!critico});
  for(let k=0;k<12;k++){const t=new Date(a0,m0-1+k,1),a=t.getFullYear(),m=t.getMonth(),mm=String(m+1).padStart(2,'0'),n=new Date(a,m+1,1),an=n.getFullYear(),mn=String(n.getMonth()+1).padStart(2,'0');
    // DAS: se o dia 20 não tiver expediente bancário, o prazo vai para o primeiro dia útil seguinte (Res. CGSN 140, art. 40; Perguntas e Respostas do Simples Nacional); FGTS e INSS não seguem essa regra
    {const x=new Date(an,+mn-1,20);while(!diaUtil(x))x.setDate(x.getDate()+1);add(dISO(x),'DAS do Simples (competência '+mm+'/'+a+')','fiscal',true)}
    // INSS (Lei 8.212, art. 30, I, b, com a Lei 13.202/2015) e FGTS Digital (FAQ do FGTS Digital, Portaria 240/2024): sem expediente bancário no dia 20, vence no dia útil ANTERIOR
    const antes20=()=>{const x=new Date(an,+mn-1,20);while(!diaUtil(x))x.setDate(x.getDate()-1);return dISO(x)};
    if(proLabore)add(antes20(),'INSS do pró-labore','fiscal');
    if(folha||proLabore)add(dISO(ultimoDiaUtil(an,+mn-1)),'DCTFWeb (competência '+mm+'/'+a+'): último dia útil do mês seguinte (IN RFB 2.237/2024, art. 6º, redação da IN RFB 2.248/2025, texto lido em 03/12/2026; se norma posterior mudou, conferir)','pessoal');
    if(folha){{const x=new Date(an,+mn-1,15);while(!diaUtil(x))x.setDate(x.getDate()+1);add(dISO(x),'eSocial: fechamento da folha','pessoal',true)}   // MOS S-1.3 (2025): regra geral posterga para o dia útil seguinte (as versões S-1.0 e S-1.1 antecipavam: conferir no MOS vigente)
    add(antes20(),'FGTS Digital','pessoal',true)}
    if(m===10&&folha)add(`${a}-11-30`,'13º salário, 1ª parcela','pessoal');
    if(m===11&&folha)add(`${a}-12-20`,'13º salário, 2ª parcela','pessoal');
    if(m===11)add(`${a}-12-10`,'Planejar o pró-labore do próximo ano (Fator R)','planejamento');
    if(m===1)add(dISO(ultimoDiaUtil(a,1)),'DMED (último dia útil de fevereiro)','anual',true);
    if(m===2)add(`${a}-03-31`,a>=2027?'Informações socioeconômicas no PGDAS-D (a DEFIS foi substituída em 2027: conferir o leiaute e o prazo no Portal)':'DEFIS do Simples','anual',true);
    if(m===3)add(dISO(ultimoDiaUtil(a,4)),'IRPF dos sócios (prazo estimado: último dia útil de maio, como em 2026, que foi de 23/03 a 29/05; a Receita divulga o do ano em março)','anual')}
  // Prazo fixo irretratável (mesma data e texto de vencimentos.js PRAZOS_FIXOS e de projeto/prazos-legais.json; o teste testes/vencimentos.test.js confere)
  if(de<='2026-12'&&(2026-a0)*12+(12-m0)<12)add('2026-12-20','ÚLTIMO DIA para CANCELAR a opção de IBS/CBS no regime regular (semestre de jan/2027): irretratável, de 03/11 a 20/12/2026 (conferir a norma com o contador consultor; decidir por cliente antes desta data)','fiscal',true);
  if(entraNoSimples2027){add('2026-12-20','Informar receita e folha de dez/2025 a nov/2026 no módulo "Receitas Anteriores à Opção" (Res. CGSN 190/2026, arts. 144-D e 144-E; conferir no Portal)','fiscal',true);add('2027-01-20','Informar receita e folha de dez/2026 no módulo "Receitas Anteriores à Opção" (arts. 144-D e 144-E; conferir no Portal)','fiscal',true)}
  if(abertura)add(prazoOpcaoSimples(abertura,null),'Último dia para a opção pelo Simples (60 dias da abertura; conferir com o contador: a Res. CGSN 183/2025 mudou o fluxo)','fiscal',true);
  const lo=de+'-01',hi=dISO(new Date(a0,m0-1+13,0));
  return ev.filter(e=>e.data>=lo&&e.data<=hi).sort((x,y)=>x.data<y.data?-1:x.data>y.data?1:x.titulo.localeCompare(y.titulo))}

// Alertas ao contador (tabela da §5 do onboarding). r = respostas do questionário.
function alertas(r){const L=[],add=(nivel,txt)=>L.push({nivel,txt});
  if(r.servidor)add('atenção','Servidor público ou outro vínculo: revisar impedimento e ética antes de abrir.');
  if(r.conselhoPendente)add('atenção','Registro no conselho pendente: resolver antes de abrir como PJ.');
  if(r.pendencia)add('atenção','Dívida ou pendência fiscal informada: levantar a situação antes de abrir ou migrar.');
  if((+r.rbtPrevisto||0)>.8*LIM_ME&&(+r.rbtPrevisto||0)<=LIM_ME)add('atenção','Receita prevista acima de 80% do limite de ME: planejar o sublimite.');
  if((+r.rbtPrevisto||0)>LIM_ME)add('atenção','Receita prevista acima de R$ 360 mil: enquadramento como EPP e faixas maiores do DAS.');
  if((+r.rbtPrevisto||0)>LIM_EPP)add('crítico','Receita prevista acima de R$ 4,8 milhões: fora do Simples.');
  if((+r.empregados||0)>3)add('atenção','Mais de 3 empregados: fora do escopo do pacote; orçamento à parte.');
  if(r.local==='consultorio'||r.local==='sala')add('atenção','Atendimento presencial: PGR/PCMSO costumam ser obrigatórios (a dispensa não vale com agente biológico); VISA e CNES conforme o município.');
  if(r.cnpjAberto&&!r.optouSimples&&r.diasAbertura!=null&&r.diasAbertura<=60)add('crítico','CNPJ aberto sem a opção pelo Simples e ainda dentro dos 60 dias: fazer a opção hoje. [conferir: a Res. CGSN 183/2025 mudou o fluxo (a opção pode ser pedida junto com o CNPJ); o contador confirma o prazo vigente]');
  if(r.regime==='mei')add('crítico','MEI: nenhuma profissão de saúde regulamentada cabe no MEI (Anexo XI); desenquadrar com o contador.');
  if(r.contadorAnterior)add('atenção','Há contabilidade anterior ativa: formalizar o distrato e pedir os documentos.');
  if(r.govBronze)add('atenção','gov.br nível bronze: subir para prata ou ouro para a procuração e o e-CAC.');
  if(r.convenio)add('atenção','Convênio ou repasse de clínica: verificar retenções e cadastro no CNES.');
  return L}

// Fator R mês a mês (12 meses móveis): avisa quando o Anexo muda, para o contador ajustar o pró-labore.
// Janela do Fator R: até 2026, os 12 meses anteriores ao mês de apuração; desde 01/01/2027 (Res. CGSN 190/2026, art. 26), os 12 meses anteriores ao mês anterior (um mês a mais de atraso). Esta função usa a janela que TERMINA em cada mês de hist; `atraso` empurra a janela para trás.
function fatorRMovel(hist,{atraso=0,ano}={}){const out=[];for(let i=11+atraso;i<hist.length;i++){const j=hist.slice(i-11-atraso,i+1-atraso),r=j.reduce((s,x)=>s+x.receita,0),f=j.reduce((s,x)=>s+x.folha,0);
  out.push({mes:hist[i].mes,...anexoSaude(r,f,ano)})}return out}

// Fator "r" em início de atividade (lido em 28/11/2026 na Res. CGSN 140, art. 26 §§ 6º e 7º, texto vigente, e na 190/2026 que só troca o começo do § 7º).
// § 6º (2026): no MÊS DE INÍCIO, FSPA = folha do mês e RPAr = receita do mês. FSPA>0 e RPAr=0 -> 0,28; FSPA=0 e RPAr>0 -> 0,01; os dois >0 -> FSPA/RPAr.
// § 7º (depois do mês de início; de 2027, depois do 2º mês): FS12 = folha dos 12 meses e RBT12r = receita dos 12 meses (anualizadas pelo art. 22 quando há menos de 14 meses, § 4º):
//   I FS12=0 e RBT12r=0 -> 0,01; II FS12>0 e RBT12r=0 -> 0,28; III os dois >0 -> FS12/RBT12r; IV FS12=0 e RBT12r>0 -> 0,01.
// De 2027 (Res. 190, § 6º): nos 2 primeiros meses de atividade o fator r é 0,28. [CONFERIR COM O CONTADOR]
function fatorRInicio(fspa,rpar,mesDeAtividade,ano,fs12,rbt12r){const m=Math.floor(mesDeAtividade),r6=x=>Math.round(x*1e6)/1e6;
  if(!(m>=1))return {ok:false,erros:['informe o mês de atividade (1 = mês de início)']};
  if(ano>=2027&&m<=2)return {ok:true,fator:0.28,regra:'0,28 nos 2 primeiros meses (Res. 190/2026, art. 26 § 6º)'};
  if(ano<2027&&m===1){
    if(fspa>0&&rpar===0)return {ok:true,fator:0.28,regra:'§ 6º, I: folha > 0 e receita = 0 no mês de início'};
    if(fspa===0&&rpar>0)return {ok:true,fator:0.01,regra:'§ 6º, II: folha = 0 e receita > 0 no mês de início'};
    if(fspa>0&&rpar>0)return {ok:true,fator:r6(fspa/rpar),regra:'§ 6º, III: folha / receita do mês de início'};
    return {ok:true,fator:null,regra:'folha e receita zeradas no mês de início: sem fator r'}}
  if(!(fs12>=0)||!(rbt12r>=0))return {ok:false,erros:['informe a folha e a receita dos 12 meses (FS12 e RBT12r); com menos de 14 meses de atividade, anualizadas pelo art. 22']};
  if(fs12===0&&rbt12r===0)return {ok:true,fator:0.01,regra:'§ 7º, I: FS12 e RBT12r iguais a zero'};
  if(fs12>0&&rbt12r===0)return {ok:true,fator:0.28,regra:'§ 7º, II: FS12 > 0 e RBT12r = 0'};
  if(fs12===0)return {ok:true,fator:0.01,regra:'§ 7º, IV: FS12 = 0 e RBT12r > 0'};
  return {ok:true,fator:r6(fs12/rbt12r),regra:'§ 7º, III: FS12 / RBT12r'}}

// M39: simulador do pró-labore para o Fator R nos próximos meses. O pró-labore de agora NÃO muda o Fator R deste mês: a janela olha os 12 meses anteriores (2026) ou os 12 antecedentes ao mês anterior (de 2027).
// folhaHist: folha dos últimos 12 meses (do mais antigo ao mês atual), já com encargos que o contador considerar. receitaMensal e rbt12 ficam constantes na simulação. Compara manter x trocar o pró-labore e mostra o custo (INSS e IRRF do sócio).
function simulaProLabore({rbt12,receitaMensal,folhaHist,proLaboreAtual,proLaboreNovo,ano=2026,meses=12,dependentes=0}){
  const e=[];if(!(rbt12>0))e.push('informe o RBT12');if(!(receitaMensal>=0))e.push('informe a receita mensal');if(!Array.isArray(folhaHist)||folhaHist.length!==12)e.push('informe a folha dos últimos 12 meses');
  if(!(proLaboreAtual>0)||!(proLaboreNovo>0))e.push('informe os dois valores de pró-labore');if(e.length)return {ok:false,erros:e};
  const tab=a=>efetivaAnexo(tabelaAnexo(a,ano),rbt12),r2=x=>Math.round(x*100)/100,fim=ano>=2027?1:0;
  const roda=p=>{const ser=folhaHist.slice(),lin=[];for(let k=1;k<=meses;k++){const fs=ser.slice(ser.length-12-fim,ser.length-fim).reduce((a,b)=>a+b,0),fr=fs/rbt12,an=fr>=.28?'III':'V',das=r2(receitaMensal*tab(an));lin.push({mes:k,fatorR:Math.round(fr*1e4)/1e4,anexo:an,das});ser.push(p)}return lin};
  const A=roda(proLaboreAtual),B=roda(proLaboreNovo),anoF=(()=>{try{tabelaFolha(ano);return ano}catch(x){return 2026}})(),cA=calculaProLabore({proLabore:proLaboreAtual,dependentes},anoF),cB=calculaProLabore({proLabore:proLaboreNovo,dependentes},anoF);
  if(!cA.ok||!cB.ok)return {ok:false,erros:(cA.erros||[]).concat(cB.erros||[])};
  const dasA=r2(A.reduce((s,x)=>s+x.das,0)),dasB=r2(B.reduce((s,x)=>s+x.das,0)),encA=r2(cA.inss+cA.irrf),encB=r2(cB.inss+cB.irrf),custoExtra=r2((encB-encA)*meses),economia=r2(dasA-dasB);
  return {ok:true,manter:A,trocar:B,totais:{dasManter:dasA,dasTrocar:dasB,economiaDas:economia,encargosSocioMes:{manter:encA,trocar:encB},custoExtraEncargos:custoExtra,ganhoLiquido:r2(economia-custoExtra)},
    aviso:'Simulação com receita e RBT12 constantes (os encargos do sócio usam a tabela da folha mais recente cadastrada, 2026). O pró-labore de hoje só entra no Fator R dos meses seguintes. O pró-labore tem teto no INSS e entra na folha que a norma considera junto com os encargos recolhidos (art. 26 § 1º). [CONFERIR COM O CONTADOR]'}}

if(typeof window!=='undefined')Object.assign(window,{fatorRInicio,PASSOS_ABERTURA:PASSOS,custosAbertura,prazoOpcaoSimples,efetivaAnexo,tabelaAnexo,anexoSaude});
if(typeof module!=='undefined')module.exports={simulaProLabore,fatorRInicio,anexoSaude,inssEmpregado,holerite,simulaPJ,prazoOpcaoSimples,custosAbertura,PASSOS,proximosPassos,calendario,alertas,fatorRMovel};
