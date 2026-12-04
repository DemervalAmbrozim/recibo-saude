// Folha do EMPREGADO DOMÉSTICO (04/12/2026), Simples Doméstico (LC 150/2015). Fonte oficial: Manual do eSocial Doméstico, versão 13/08/2026 (gov.br/esocial), pp. 79-80 (composição do DAE),
// Perguntas e Respostas do eSocial Doméstico (vencimento dia 7, p. 17), pp. 70-71 e 168 (13º). Reaproveita o cálculo do empregado de folha.js (INSS progressivo e IRRF de 2026, horas extras, noturno, VT, salário-família).
// O QUE ESTA PEÇA FAZ: o recibo do empregado e o que vai no DAE (empregador + retido do empregado) e o prazo. NÃO transmite nada ao eSocial e não emite a guia: o empregador emite o DAE no portal do eSocial Doméstico.
// Lacunas declaradas (o manual não traz): salário mínimo e teto de 2026 (vêm da tabela da Folha, Portaria MPS/MF 13/2026), tabela de IRRF de 2026 (vem de regras.js), teto da base do INSS patronal (aplicado o teto do salário de contribuição, a conferir).
const r2d=x=>Math.round((+x+(x<0?-1e-7:1e-7))*100)/100;
const ALIQ_DOMESTICA={patronal:.08,gilrat:.008,fgts:.08,indenizacao:.032};   // Manual do eSocial Doméstico 13/08/2026, item 4.3 (pp. 79-80)
// DAE vence dia 7 do mês seguinte; sem expediente bancário, antecipa para o dia útil anterior (Perguntas e Respostas, p. 17, item 08.02). competencia 'AAAA-MM'.
function vencimentoDAEDomestica(competencia){const [a,m]=String(competencia).split('-').map(Number);if(!(a>1999&&m>=1&&m<=12))throw new Error('competência inválida: use AAAA-MM');
  const d=new Date(m===12?a+1:a,m===12?0:m,7);while(!diaUtil(d))d.setDate(d.getDate()-1);return dISO(d)}
function calculaDomestica(emp,mov={},ano=2026,competencia){
  const f=calculaFolha({...emp,divisor:emp.divisor||220},mov,ano);if(!f.ok)return f;
  const T=tabelaFolha(ano),avisos=[],baseP=Math.min(f.baseINSS,T.teto);
  if(f.baseINSS>T.teto)avisos.push('A remuneração passa do teto do INSS ('+T.teto.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'): o INSS patronal e o GILRAT foram calculados só até o teto (salário de contribuição). O contador confere.');
  const enc={patronal:r2d(baseP*ALIQ_DOMESTICA.patronal),gilrat:r2d(baseP*ALIQ_DOMESTICA.gilrat),fgts:r2d(f.baseFGTS*ALIQ_DOMESTICA.fgts),indenizacao:r2d(f.baseFGTS*ALIQ_DOMESTICA.indenizacao)};
  const empregador=r2d(enc.patronal+enc.gilrat+enc.fgts+enc.indenizacao),retido=r2d(f.inss+f.irrf);
  const dae={empregador,retidoEmpregado:retido,total:r2d(empregador+retido),composicao:[['INSS do empregador (8,0%)',enc.patronal],['Seguro contra acidentes, GILRAT (0,8%)',enc.gilrat],['FGTS (8,0%)',enc.fgts],['Indenização compensatória, multa do FGTS (3,2%)',enc.indenizacao],['INSS retido do empregado',f.inss],['IRRF retido do empregado',f.irrf]]};
  if(competencia)dae.vencimento=vencimentoDAEDomestica(competencia);
  avisos.push('Estimativa: o empregador emite o DAE no portal do eSocial Doméstico e confere os valores lá. IRRF segue o regime de caixa (competência do pagamento).');
  return {ok:true,ano,folha:f,encargos:enc,dae,avisos,custoDoEmpregador:r2d(f.bruto+empregador),liquidoDoEmpregado:f.liquido}}
// 13º salário do doméstico: 1ª parcela (50%) entre fevereiro e novembro, até 30/11; 2ª até 20/12 (Manual, pp. 70-71 e 168). FGTS e a multa de 3,2% incidem sobre o 13º no DAE do mês do pagamento; INSS do 13º no DAE do "Décimo Terceiro".
function prazos13Domestica(ano){return {primeira:{de:ano+'-02-01',ate:ano+'-11-30',percentual:.5},segunda:{ate:ano+'-12-20'},
  aviso:'O manual traz dois prazos diferentes para o DAE do 13º e o de dezembro (dia 20/01 no manual, pp. 71 e 74; até 07/01 nas Perguntas e Respostas, p. 18): conferir no portal do eSocial qual vale.'}}
// RESCISÃO do doméstico (só o que o manual oficial diz; NÃO calcula verbas). O eSocial Doméstico calcula a rescisão; a rotina CLT da Folha (multa de 40% do FGTS) NÃO vale para o doméstico, que paga a indenização compensatória como 3,2% mensais no DAE.
// Aviso prévio: 30 dias, mais 3 dias por ano completo de serviço, no máximo 90 no total (Manual do eSocial Doméstico 13/08/2026, p. 145; CF art. 7º; LC 150/2015 art. 23).
function avisoPrevioDomestica(anosCompletos){const a=Math.floor(+anosCompletos);if(!(a>=0)||!Number.isFinite(a))throw new Error('anos completos de serviço inválidos');return {dias:Math.min(90,30+3*a),porAno:3,maximo:90,fonte:'Manual do eSocial Doméstico 13/08/2026, p. 145 (CF art. 7º e LC 150/2015 art. 23)'}}
// DAE rescisório do FGTS: NÃO é gerado nos motivos 01, 04, 07, 08, 09 e 10 (não dão saque do FGTS no desligamento); nesses, tudo vai no DAE mensal e SEM os 3,2% (Manual, p. 159). Nos demais gera, com vencimento até o 10º dia após o desligamento, antecipado se for dia sem expediente (Perguntas e Respostas, p. 10).
const MOTIVOS_SEM_DAE_RESCISORIO=['01','04','07','08','09','10'];
const MOTIVOS_DOMESTICA={'01':'Rescisão com justa causa, por iniciativa do empregador','02':'Rescisão sem justa causa, por iniciativa do empregador','03':'Rescisão antecipada do contrato (ver o nome completo no manual)','04':'Motivo 04 (ver o manual)','05':'Rescisão por culpa recíproca','06':'Rescisão por término do contrato a termo','07':'Rescisão do contrato de trabalho por iniciativa do empregado','08':'Motivo 08 (ver o manual)','09':'Motivo 09 (ver o manual)','10':'Motivo 10 (ver o manual)'};
function daeRescisorioDomestica(motivo){const m=String(motivo||'').padStart(2,'0');if(!MOTIVOS_DOMESTICA[m])throw new Error('motivo de desligamento inválido: use 01 a 10');const gera=!MOTIVOS_SEM_DAE_RESCISORIO.includes(m);
  return {motivo:m,nome:MOTIVOS_DOMESTICA[m],geraDAERescisorio:gera,inclui3e2NoDAE:gera,prazo:gera?'até o 10º dia após o desligamento (antecipado se não houver expediente bancário)':null,
    texto:gera?'Gera DAE rescisório do FGTS (com os 3,2% da indenização compensatória), que vence até o 10º dia após o desligamento.':'Não gera DAE rescisório: o desligamento não dá direito ao saque do FGTS na hora. Todos os recolhimentos, inclusive o FGTS de 8% do mês da rescisão e do aviso prévio indenizado, vão no DAE mensal, sem os 3,2%.',
    fonte:'Manual do eSocial Doméstico 13/08/2026, p. 159; Perguntas e Respostas, p. 10'}}
if(typeof module!=='undefined')module.exports={ALIQ_DOMESTICA,vencimentoDAEDomestica,calculaDomestica,prazos13Domestica,avisoPrevioDomestica,daeRescisorioDomestica,MOTIVOS_DOMESTICA};
