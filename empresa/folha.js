// Folha de pagamento própria, fase 1 (17/11/2026): folha mensal de empregados CLT em empresa do Simples (o limite de 3 empregados foi removido na migração 117, 29/11/2026). Plano: projeto/folha-propria-plano-2026-11-17.md.
// Depende de regras.js (carneLeao: tabela mensal do IR com desconto simplificado e redução da Lei 15.270). ESTIMATIVA até a conferência do contador responsável (folha sombra).
// Fora do escopo desta fase: férias e 13º (F2), rescisão (F3), eventos do eSocial (F4), afastamentos e SST (F6), pensão alimentícia, consignado, insalubridade.

// Tabelas por competência (ano). Cada uma com fonte e o que foi conferido. Nova tabela em janeiro = novo item aqui + teste.
const TABELAS_FOLHA={
  2026:{sm:1621,teto:8475.55,inss:[[1621,.075],[2902.84,.09],[4354.27,.12],[8475.55,.14]],depIR:189.59,sfLimite:1980.38,sfCota:67.54,vtPct:.06,fgts:.08,
    fonte:'Portaria Interministerial MPS/MF 13/2026 (INSS, teto, salário-família); IR mensal e redução: Lei 15.270/2025 e regras.js',
    conferido:'21/11/2026: faixas do INSS (7,5% até 1.621,00; 9% até 2.902,84; 12% até 4.354,27; 14% até 8.475,55), teto de 8.475,55, salário-família de R$ 67,54 para remuneração até R$ 1.980,38 (filho até 14 anos ou inválido) LIDOS no texto da Portaria Interministerial MPS/MF 13, de 09/01/2026 (DOU 12/01/2026), em site de legislação; a contribuição máxima de 988,09 é conta nossa (confere). Conferir no DOU/gov.br ao assinar a 1ª folha.'}};
const r2f=x=>Math.round((x+Number.EPSILON)*100)/100;
if(typeof window!=='undefined')window.TABELAS_FOLHA=TABELAS_FOLHA;

// Registra a tabela de um ano com os parâmetros legais do banco (pj_parametro_legal). Recusa tabela incompleta.
function registraTabelaFolha(ano,t){const ok=t&&[t.sm,t.teto,t.depIR,t.sfLimite,t.sfCota,t.vtPct,t.fgts].every(x=>typeof x==='number'&&isFinite(x))&&Array.isArray(t.inss)&&t.inss.length>=2&&t.inss.every(f=>f.length===2&&isFinite(f[0])&&isFinite(f[1]));if(!ok)throw new Error('tabela da folha inválida para '+ano);TABELAS_FOLHA[ano]=t}
// Virada de ano (04/12/2026): a Portaria de 2027 (INSS, teto, salário-família) e o salário mínimo de 2027 ainda NÃO foram lidos de fonte oficial; nenhum valor é inventado aqui.
// Quando saírem: cadastraTabelaFolha(2027,{sm,teto,inss,depIR,sfLimite,sfCota,vtPct,fgts,fonte,conferido}). Antes disso a folha de 2027 falha com mensagem clara. IRRF mensal e redução da Lei 15.270 vêm de regras.js (não dependem desta tabela): conferir lá a tabela de 2027.
function validaTabelaFolha(t){const erros=[];
  if(!t||typeof t!=='object')return {ok:false,erros:['tabela ausente']};
  for(const k of['sm','teto','depIR','sfLimite','sfCota','vtPct','fgts'])if(!(typeof t[k]==='number'&&isFinite(t[k])&&t[k]>0))erros.push('campo '+k+' ausente ou não numérico positivo');
  if(!Array.isArray(t.inss)||t.inss.length<2||!t.inss.every(f=>Array.isArray(f)&&f.length===2&&isFinite(f[0])&&isFinite(f[1])&&f[0]>0&&f[1]>0&&f[1]<1))erros.push('faixas do INSS inválidas: use [[limite, alíquota decimal], ...] com pelo mínimo 2 faixas');
  else{for(let i=1;i<t.inss.length;i++)if(!(t.inss[i][0]>t.inss[i-1][0]))erros.push('faixas do INSS devem ter limites crescentes');
    for(let i=1;i<t.inss.length;i++)if(!(t.inss[i][1]>=t.inss[i-1][1]))erros.push('alíquotas do INSS devem ser crescentes (progressivas)');
    if(isFinite(t.teto)&&t.inss[t.inss.length-1][0]!==t.teto)erros.push('o limite da última faixa do INSS deve ser igual ao teto');
    if(isFinite(t.sm)&&t.inss[0][0]!==t.sm)erros.push('o limite da 1ª faixa do INSS deve ser igual ao salário mínimo')}
  if(isFinite(t.sm)&&isFinite(t.teto)&&!(t.sm<=t.teto))erros.push('salário mínimo maior que o teto do INSS');
  if(isFinite(t.fgts)&&t.fgts>=1)erros.push('alíquota do FGTS deve ser decimal (0,08)');
  if(!t.teste){if(!t.fonte||String(t.fonte).trim().length<10)erros.push('fonte oficial obrigatória (portaria e data); só tabela marcada como teste:true dispensa');if(!t.conferido||String(t.conferido).trim().length<10)erros.push('informe quem/quando conferiu no texto oficial (campo conferido)')}
  let contribMax=null;if(!erros.length){let tot=0,ant=0;for(const [lim,al] of t.inss){tot+=(lim-ant)*al;ant=lim}contribMax=r2f(tot)}
  return {ok:!erros.length,erros,contribuicaoMaxima:contribMax}}
function cadastraTabelaFolha(ano,t){const a=+ano;if(!Number.isInteger(a)||a<2026||a>2100)throw new Error('ano inválido para a tabela da folha: '+ano);
  if(TABELAS_FOLHA[a]&&!TABELAS_FOLHA[a].teste&&!(t&&t.teste))throw new Error('a tabela de '+a+' já está cadastrada; não é sobrescrita (corrija no código com a fonte)');
  const v=validaTabelaFolha(t);if(!v.ok)throw new Error('tabela da folha de '+a+' recusada: '+v.erros.join('; '));
  TABELAS_FOLHA[a]=t;return {ok:true,ano:a,contribuicaoMaxima:v.contribuicaoMaxima,teste:!!t.teste}}
function anosSemTabela(anoAtual){const mx=Math.max(...Object.keys(TABELAS_FOLHA).filter(k=>!TABELAS_FOLHA[k].teste).map(Number));const falta=[];for(let a=mx+1;a<=anoAtual;a++)falta.push(a);return falta}
function tabelaFolha(ano){const t=TABELAS_FOLHA[ano];if(!t)throw new Error('Tabela da folha de '+ano+' ainda não cadastrada: aguarde a Portaria oficial e cadastre com cadastraTabelaFolha('+ano+', {...}) antes de calcular');return t}

// Modo do arredondamento do INSS (21/11/2026): 'total' = soma as faixas e arredonda no fim; 'truncado' = trunca cada faixa em centavos (como o eSocial S-5001, leitura de 17/11).
// O contador consultor decide na 1ª folha-sombra; trocar aqui (ou na tela da folha em lote) vale para folha, férias, 13º e rescisão. Padrão: 'total' (não muda nenhum número já conferido).
let MODO_INSS='total';
function definirModoINSS(m){if(m!=='total'&&m!=='truncado')throw new Error("modo do INSS deve ser 'total' ou 'truncado'");MODO_INSS=m;return MODO_INSS}
function modoINSS(){return MODO_INSS}
function inssFolha(base,ano){if(MODO_INSS==='truncado')return inssFolhaTruncado(base,ano);const t=tabelaFolha(ano);let tot=0,ant=0;for(const [teto,al] of t.inss){if(base>ant)tot+=(Math.min(base,teto)-ant)*al;ant=teto}return r2f(tot)}

// emp: {salario, divisor (220 = 44 h/semana; 200 = 40 h; 180 = 36 h), dependentes (IR), filhosSF (até 14 anos ou inválidos; conferir a idade-limite na Portaria do ano), vtCusto (custo mensal do transporte, 0 = não optou)}
// mov: movimentos do mês. Retorna rubricas com incidência, bases, líquido e custo estimado. Lança erro em dado impossível (nunca "chuta").
// INSS com truncamento por faixa: o leiaute do eSocial (S-5001) calcula assim, segundo a leitura de 17/11 (projeto/esocial-leiaute-fase4-2026-11-17.md); o `inssFolha` arredonda o total e pode diferir em centavos. A escolha do contador na 1ª folha sombra decide qual vale.
function inssFolhaTruncado(base,ano){const t=tabelaFolha(ano);let tot=0,ant=0;for(const [teto,al] of t.inss){if(base>ant)tot+=Math.floor((Math.min(base,teto)-ant)*al*100+1e-9)/100;ant=teto}return r2f(tot)}
// Pró-labore do sócio (categoria 723 no eSocial; natureza de rubrica 3508; S-2300, S-1200 e S-1210): INSS de 11% sobre o valor até o teto, sem FGTS; IRRF pela tabela mensal (com o desconto simplificado e a redução da Lei 15.270, como o resto da folha). [conferir a regra do IRRF do pró-labore com o contador]
function calculaProLabore(socio,ano=2026){const T=tabelaFolha(ano),P=+socio.proLabore;if(!(P>0))return {ok:false,erros:['pró-labore inválido']};
  const inss=r2f(.11*Math.min(P,T.teto)),irrf=r2f(carneLeao(P,inss+(socio.dependentes||0)*T.depIR).devido);
  return {ok:true,bruto:r2f(P),inss,irrf,fgts:0,liquido:r2f(P-inss-irrf),categoriaESocial:723,naturezaRubrica:'3508',codReceitaIRRF:'056107',aviso:'Estimativa; o contador confere. Pró-labore não paga FGTS; INSS limitado ao teto.'}}
// Custo patronal por regime (04/12/2026). Só o que o projeto já documenta (dctfweb-conferencia.js: Lei 8.212 art. 22 I, II e III; MOS S-5011): patronal 20% sobre a remuneração; GILRAT = RAT (1, 2 ou 3%) x FAP; terceiros por código, NÃO há terceiros no Anexo IV (analogia do MOS, [a conferir com o contador]).
// Simples Anexos I, II, III e V: a CPP está dentro do DAS, então patronal, RAT e terceiros = 0 aqui. Regimes: 'simples_anexos_i_ii_iii_v' | 'simples_anexo_iv' | 'demais' (Lucro Presumido/Real e outros).
// Parâmetro vazio (rat, fap, terceiros) NÃO é chutado: o item fica null e o resultado sai completo:false com aviso "a conferir com o contador". Não cobre CPRB (Lei 12.546), entidades isentas, cooperativas nem doméstico.
const REGIMES_PATRONAL=['simples_anexos_i_ii_iii_v','simples_anexo_iv','demais'];
function custoPatronal(base,p={}){const b=+base,avisos=[],CONF='a conferir com o contador';
  if(!(b>=0))return {ok:false,erros:['base do patronal inválida']};
  if(!p||!REGIMES_PATRONAL.includes(p.regime))return {ok:false,erros:['regime do patronal obrigatório: '+REGIMES_PATRONAL.join(', ')]};
  if(p.regime==='simples_anexos_i_ii_iii_v')return {ok:true,regime:p.regime,base:r2f(b),patronal:0,rat:0,terceiros:0,total:0,completo:true,avisos:['Simples Anexos I, II, III e V: a contribuição patronal está dentro do DAS (LC 123, art. 13 §1º, VI e §3º: [conferir no texto oficial]); nada a somar fora do DAS.']};
  const al=p.aliquotaPatronal!=null?+p.aliquotaPatronal:20;
  const patronal=r2f(b*al/100);let rat=null,terc=null,completo=true;
  if(p.rat!=null&&p.fap!=null&&[1,2,3].includes(+p.rat)&&+p.fap>0)rat=r2f(b*(+p.rat)/100*(+p.fap));
  else{completo=false;avisos.push('RAT x FAP: informe rat (1, 2 ou 3, pelo CNAE) e fap (multiplicador da empresa); sem isso fica null ('+CONF+').')}
  if(p.regime==='simples_anexo_iv'){terc=0;avisos.push('Anexo IV: sem terceiros (analogia do MOS aplicada no projeto, '+CONF+').')}
  else if(Array.isArray(p.terceiros)&&p.terceiros.every(t=>t&&+t.aliquota>=0&&isFinite(+t.aliquota))){terc=r2f(p.terceiros.reduce((s,t)=>s+b*(+t.aliquota)/100,0))}
  else{completo=false;avisos.push('Terceiros: informe terceiros [{cr, aliquota}] pelo FPAS da empresa; alíquotas não lidas aqui, fica null ('+CONF+').')}
  const total=r2f(patronal+(rat||0)+(terc||0));
  return {ok:true,regime:p.regime,base:r2f(b),aliquotaPatronal:al,patronal,rat,terceiros:terc,total,completo,avisos}}
function calculaFolha(emp,mov={},ano=2026){
  const T=tabelaFolha(ano),erros=[];
  const S=+emp.salario,div=emp.divisor||220;
  if(!(S>0))erros.push('salário inválido');
  if(![180,200,220].includes(div)&&!(div>0&&div<=300))erros.push('divisor de jornada inválido');
  if(S>0&&S<T.sm&&!emp.jornadaParcial)erros.push('salário abaixo do mínimo ('+T.sm+'): só para jornada parcial proporcional ou piso diferente por convenção');
  const m={diasFerias:0,heNormais:0,heDescanso:0,horasNoturnas:0,faltasDias:0,dsrPerdidos:0,atrasoHoras:0,comissao:0,diasForaContrato:0,diasUteis:25,diasDescanso:5,outrosProventos:[],outrosDescontos:[],...mov};
  for(const k of['diasFerias','heNormais','heDescanso','horasNoturnas','faltasDias','dsrPerdidos','atrasoHoras','comissao','diasForaContrato'])if(!(m[k]>=0))erros.push('valor negativo ou inválido em '+k);
  if(m.diasUteis<=0||m.diasDescanso<0||m.diasUteis+m.diasDescanso<28||m.diasUteis+m.diasDescanso>31)erros.push('dias úteis + descanso devem fechar o mês (28 a 31)');
  if(m.baseAdicional!=null&&!(Number.isFinite(+m.baseAdicional)&&+m.baseAdicional>=0&&+m.baseAdicional<=S*3))erros.push('base do adicional habitual (insalubridade/periculosidade) negativa ou acima de 3 vezes o salário');
  if(m.adicHE!=null&&!(+m.adicHE>=.5&&+m.adicHE<=3))erros.push('adicional de hora extra fora do razoável (mínimo 50%)');
  if(m.faltasDias>31)erros.push('faltas acima de 31 dias');
  if(erros.length)return {ok:false,erros};
  const vh=(S+(+m.baseAdicional||0))/div,vhS=S/div,P=[],D=[];   // vh (com o adicional habitual) só para hora extra, adicional noturno e DSR; vhS (só o salário) para o atraso e para o salário-hora que aparece no recibo   // m.baseAdicional: insalubridade/periculosidade habitual integra o valor da hora extra, do adicional noturno e do DSR (Súmulas 132 e 139 do TST; conferir com o contador)
  const add=(L,cod,desc,ref,valor,inc={inss:true,irrf:true,fgts:true})=>{valor=r2f(valor);if(valor!==0)L.push({cod,desc,ref,valor,...inc})};
  add(P,'001','Salário',div===220?'30 dias':'mensal',S);
  const fHE=1+(m.adicHE!=null?+m.adicHE:.5),nHE=Math.round((fHE-1)*10000)/100; // convenção coletiva pode pagar mais que os 50% da Constituição
  add(P,'010','Horas extras '+nHE.toLocaleString('pt-BR')+'%',m.heNormais+' h',m.heNormais*vh*fHE);
  add(P,'011','Horas extras 100% (descanso e feriado)',m.heDescanso+' h',m.heDescanso*vh*2);
  add(P,'020','Adicional noturno 20%',m.horasNoturnas+' h',m.horasNoturnas*vh*.2);
  add(P,'030','Comissões',' ',m.comissao);
  // DSR sobre variáveis habituais (horas extras, adicional noturno, comissões), para mensalista: (variável ÷ dias úteis) × dias de descanso
  const variavel=m.heNormais*vh*fHE+m.heDescanso*vh*2+m.horasNoturnas*vh*.2+m.comissao;
  add(P,'040','DSR sobre variáveis',m.diasDescanso+' dias',variavel/m.diasUteis*m.diasDescanso);
  (m.outrosProventos||[]).forEach(o=>add(P,o.cod||'090',o.desc||'Outros proventos',' ',o.valor,{inss:o.inss!==false,irrf:o.irrf!==false,fgts:o.fgts!==false}));
  const tributavel=P.reduce((s,x)=>s+x.valor,0);
  // descontos que reduzem a base (faltas, DSR perdido, atrasos) entram como rubrica de desconto com incidência negativa na base
  const dFalta=S/30*m.faltasDias,dDsr=S/30*m.dsrPerdidos,dAtraso=m.atrasoHoras*vhS;
  add(D,'101','Faltas injustificadas',m.faltasDias+' dias',dFalta,{base:true});
  add(D,'102','DSR perdido por falta',m.dsrPerdidos+' dias',dDsr,{base:true});
  add(D,'103','Atrasos e saídas antecipadas',m.atrasoHoras+' h',dAtraso,{base:true});
  add(D,'104','Dias de férias (pagos no recibo de férias)',m.diasFerias+' dias',S/30*m.diasFerias,{base:true});
  add(D,'105','Dias fora do contrato (admissão no mês)',m.diasForaContrato+' dias',S/30*m.diasForaContrato,{base:true});
  // desconto próprio marcado na rubrica para reduzir a base (INSS, IRRF e FGTS) também sai da base
  const redBase=D.filter(x=>x.base).reduce((s,x)=>s+x.valor,0)+(m.outrosDescontos||[]).filter(o=>o.reduzBase).reduce((s,o)=>s+r2f(+o.valor||0),0);
  const bruto=r2f(tributavel-redBase),baseINSS=Math.max(0,bruto),baseFGTS=baseINSS;
  // Férias dentro do mês: o INSS é um só sobre salário + férias (com férias + 1/3 desta competência); do total sai o que já foi retido no recibo de férias. O IRRF das férias é separado (no recibo).
  const fer=m.ferias||null,feriasBase=fer?r2f(+fer.base||0):0,feriasInss=fer?r2f(+fer.inss||0):0,baseTot=r2f(baseINSS+feriasBase),inssTot=inssFolha(baseTot,ano);
  let inss=fer?Math.max(0,r2f(inssTot-feriasInss)):inssFolha(baseINSS,ano),inssOutroVinculo=null;
  // Outro vínculo (075, pj_inss_outro_vinculo): o INSS do empregado tem teto único. O desconto aqui é o INSS sobre a soma das remunerações (com o teto) menos o que já foi descontado no outro vínculo, e nunca passa do que seria sem o outro vínculo [conferir com o S-1200: remuneração de outra empresa].
  if(fer&&emp.outroVinculo&&+emp.outroVinculo.remuneracao>0)return {ok:false,erros:['férias com outro vínculo no mesmo mês: calcular o INSS à parte, o contador confere']};
  if(emp.outroVinculo&&+emp.outroVinculo.remuneracao>0){const ov=emp.outroVinculo,total=inssFolha(baseINSS+ +ov.remuneracao,ano),aqui=Math.max(0,r2f(total-(+ov.inss||0))),semOutro=inss;
    inss=Math.min(semOutro,aqui);inssOutroVinculo={remuneracaoOutro:r2f(+ov.remuneracao),inssOutro:r2f(+ov.inss||0),inssTotalComTeto:total,inssSemOutroVinculo:semOutro,teto:T.teto}}
  // IRRF: o desconto simplificado (regras.js) vale se maior que INSS + dependentes; a redução da Lei 15.270 já está em carneLeao
  const ir=r2f(carneLeao(baseINSS,inss+(emp.dependentes||0)*T.depIR+(+emp.deducaoIRRFExtra||0)).devido); // deducaoIRRFExtra: pensão alimentícia judicial (dedutível do IRRF); 0 por padrão
  const vtDesc=emp.vtCusto>0?r2f(Math.min(.06*S,+emp.vtCusto)):0;
  add(D,'110','INSS',' ',inss);add(D,'120','IRRF',' ',ir);add(D,'130','Vale-transporte (até 6%)',' ',vtDesc);
  (m.outrosDescontos||[]).forEach(o=>add(D,o.cod||'190',o.desc||'Outros descontos',' ',o.valor));
  // salário-família: não incide INSS, IRRF nem FGTS; só para quem recebe até o limite; a empresa compensa no recolhimento [conferir a compensação no Simples]
  const sf=baseTot<=T.sfLimite&&(emp.filhosSF||0)>0?r2f(T.sfCota*emp.filhosSF):0;
  add(P,'050','Salário-família',(emp.filhosSF||0)+' cota(s)',sf,{inss:false,irrf:false,fgts:false});
  const totP=r2f(P.reduce((s,x)=>s+x.valor,0)),totD=r2f(D.reduce((s,x)=>s+x.valor,0)),liquido=r2f(totP-totD);
  const fgtsAl=emp.fgtsAliq!=null?+emp.fgtsAliq:T.fgts; // aprendiz: 2% (Lei 8.036/1990 art. 15 §7º); demais: 8%
  const fgtsExtra=r2f(+m.fgtsExtra||0),baseF=r2f(baseFGTS+feriasBase+fgtsExtra),fgts=MODO_INSS==='truncado'?Math.floor(baseF*fgtsAl*100+1e-6)/100:r2f(baseF*fgtsAl); // no modo que corta os centavos (eSocial), o FGTS também é cortado
  const prov=baseFGTS/12+baseFGTS/12*4/3,custo=r2f(bruto+sf+fgts+prov+fgtsAl*prov+Math.max(0,(+emp.vtCusto||0)-vtDesc));
  if(liquido<0)return {ok:false,erros:['líquido negativo: descontos maiores que os proventos; revisar os lançamentos']};
  let patronal=null;if(emp.patronal){patronal=custoPatronal(baseTot,emp.patronal);if(!patronal.ok)return {ok:false,erros:patronal.erros}}
  const avisoTab=T.teste?' ATENÇÃO: tabela de '+ano+' é de TESTE (valores fictícios), não vale para folha real.':'';
  return {ok:true,ano,tabelaDeTeste:!!T.teste,patronal,custoMensalComPatronal:patronal?r2f(custo+patronal.total):null,fgtsExtra,fatorHE:fHE,proventos:P,descontos:D,bruto,baseINSS:baseTot,baseIRRF:baseINSS,baseFGTS:baseF,feriasBase,inssFerias:fer?Math.min(feriasInss,inssTot):0,inss,inssOutroVinculo,irrf:ir,fgts,vt:vtDesc,salarioFamilia:sf,totalProventos:totP,totalDescontos:totD,liquido,valorHora:r2f(vhS),valorHoraBase:r2f(vh),custoMensal:custo,
    aviso:'Estimativa: o contador responsável confere a folha antes de qualquer pagamento ou envio ao eSocial.'+avisoTab+(patronal&&!patronal.completo?' Custo patronal incompleto (parâmetros vazios): a conferir com o contador.':'')}}

const esc2=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// Holerite em HTML pronto para imprimir ou salvar como PDF pelo navegador. empresa: {nome,cnpj}; emp: {nome,cpf,cargo}; comp: 'AAAA-MM'
function holeriteHTML(r,empresa,emp,comp){
  const [a,m]=comp.split('-'),linhas=[...r.proventos.map(x=>[x.cod,x.desc,x.ref,x.valor,'']),...r.descontos.map(x=>[x.cod,x.desc,x.ref,'',x.valor])];
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Holerite ${esc2(emp.nome)} ${m}/${a}</title>
<style>body{font:14px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #999;padding:4px 6px;text-align:left}td.n,th.n{text-align:right}.cab{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}.peq{color:#555;font-size:12px}@media print{body{margin:8mm}}</style>
<div class="cab"><div><h1>Recibo de pagamento de salário</h1><div>${esc2(empresa.nome)} · CNPJ ${esc2(empresa.cnpj||'')}</div></div><div>Competência ${m}/${a}</div></div>
<p>Empregado: <b>${esc2(emp.nome)}</b> · CPF ${esc2(emp.cpf||'')} · ${esc2(emp.cargo||'')}</p>
<table><tr><th>Cód.</th><th>Descrição</th><th>Ref.</th><th class="n">Proventos</th><th class="n">Descontos</th></tr>
${linhas.map(l=>`<tr><td>${l[0]}</td><td>${esc2(l[1])}</td><td>${esc2(l[2])}</td><td class="n">${l[3]===''?'':brl(l[3])}</td><td class="n">${l[4]===''?'':brl(l[4])}</td></tr>`).join('')}
<tr><th colspan="3">Totais</th><th class="n">${brl(r.totalProventos)}</th><th class="n">${brl(r.totalDescontos)}</th></tr></table>
<p><b>Líquido a receber: ${brl(r.liquido)}</b></p>
<p class="peq">Base INSS ${brl(r.baseINSS)} · Base IRRF ${brl(r.baseIRRF)} · Base e depósito do FGTS ${brl(r.baseFGTS)} (${brl(r.fgts)}) · Salário-hora ${brl(r.valorHora)}</p>
<p class="peq">Documento gerado pelo sistema como estimativa até a conferência do contador responsável. ${esc2(r.aviso)}</p>
<p class="peq">Recebi o valor líquido acima. Data: ____/____/______ Assinatura: ______________________________</p></html>`}


// ===== Fase 2: férias e 13º salário (17/11/2026) =====
// Fontes: CLT arts. 129 a 153 (férias), art. 130 (escala por faltas), art. 134 §1º (fracionamento), art. 135 (aviso 30 dias), art. 145 (pagar até 2 dias antes), art. 143-144 (abono);
// Lei 4.090/62 e 4.749/65 (13º); Lei 15.270/2025 (a redução do IRRF vale também para o 13º, fonte secundária). Pontos ainda a conferir no texto oficial estão marcados [conferir].
const dIsoF=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const somaDias=(iso,n)=>{const [a,m,d]=iso.split('-').map(Number),x=new Date(a,m-1,d+n);return dIsoF(x)};
// Dias de férias a que tem direito conforme faltas injustificadas no período aquisitivo (CLT art. 130) [conferir o texto]
function direitoFerias(faltas){return faltas<=5?30:faltas<=14?24:faltas<=23?18:faltas<=32?12:0}
// Fracionamento: até 3 períodos, um com 14 dias ou mais, os outros com 5 ou mais (CLT art. 134 §1º, Reforma Trabalhista) [conferir]
function fracionamentoOk(periodos){if(!Array.isArray(periodos)||!periodos.length||periodos.length>3)return {ok:false,motivo:'até 3 períodos'};
  if(periodos.some(d=>!(d>=5)))return {ok:false,motivo:'nenhum período pode ter menos de 5 dias'};
  if(periodos.length>1&&!periodos.some(d=>d>=14))return {ok:false,motivo:'um dos períodos precisa ter 14 dias ou mais'};
  return {ok:true}}
// Aviso até 30 dias antes do início; pagamento até 2 dias antes (CLT arts. 135 e 145)
function prazosFerias(inicio){return {avisoAte:somaDias(inicio,-30),pagarAte:somaDias(inicio,-2)}}

// Recibo de férias. o: {diasGozo, diasAbono, mediaVariaveis, faltasPeriodo, outrasRemuneracoesMes}. INSS e IRRF saem pelo método marginal:
// imposto sobre (outras remunerações do mês + férias) menos o imposto sobre as outras remunerações do mês. Sem outras = recibo isolado.
// Incidências adotadas: férias gozadas e 1/3: INSS, IRRF e FGTS. Abono pecuniário: nenhum (Lei 8.212 art. 28 §9º, e). 1/3 do abono: só IRRF (Solução de Consulta Cosit 209/2021, fonte secundária; o texto oficial não foi aberto: o contador confere) [conferir]; FGTS e INSS não.
function calculaFerias(emp,o={},ano=2026){const T=tabelaFolha(ano),erros=[];
  const S=+emp.salario,g=+(o.diasGozo||0),ab=+(o.diasAbono||0),media=+(o.mediaVariaveis||0),faltas=+(o.faltasPeriodo||0),outras=+(o.outrasRemuneracoesMes||0);
  if(!(S>0))erros.push('salário inválido');
  const dir=direitoFerias(faltas);if(dir===0)erros.push('mais de 32 faltas injustificadas: perde o direito às férias deste período (art. 130)');
  if(!(g>=0)||!(ab>=0)||g+ab<=0)erros.push('informe os dias de gozo e/ou de abono');
  if(dir&&g+ab>dir)erros.push('gozo + abono ('+(g+ab)+') acima dos '+dir+' dias a que tem direito');
  if(dir&&ab>Math.floor(dir/3))erros.push('o abono pecuniário é de no máximo 1/3 das férias ('+Math.floor(dir/3)+' dias)');
  if(o.periodos){const f=fracionamentoOk(o.periodos);if(!f.ok)erros.push('fracionamento inválido: '+f.motivo);else if(o.periodos.reduce((s,x)=>s+x,0)!==g)erros.push('a soma dos períodos deve fechar os dias de gozo')}
  if(erros.length)return {ok:false,erros};
  const base=S+media,vd=base/30,fer=r2f(vd*g),t1=r2f(fer/3),abono=r2f(vd*ab),t1ab=r2f(abono/3);
  const tribINSS=fer+t1,tribIRRF=fer+t1+t1ab,dep=(emp.dependentes||0)*T.depIR+(+emp.deducaoIRRFExtra||0); // deducaoIRRFExtra: pensão judicial
  const inssTot=inssFolha(outras+tribINSS,ano),inssOut=inssFolha(outras,ano),inss=r2f(inssTot-inssOut);
  const irTot=carneLeao(outras+tribIRRF,inssTot+dep).devido,irOut=outras>0?carneLeao(outras,inssOut+dep).devido:0,irrf=r2f(Math.max(0,irTot-irOut));
  const fgts=r2f(tribINSS*(emp.fgtsAliq!=null?+emp.fgtsAliq:T.fgts)),bruto=r2f(fer+t1+abono+t1ab),liquido=r2f(bruto-inss-irrf);
  const P=[['201','Férias gozadas',g+' dias',fer],['202','1/3 constitucional sobre férias',' ',t1],['203','Abono pecuniário',ab+' dias',abono],['204','1/3 sobre o abono pecuniário',' ',t1ab]].filter(x=>x[3]>0).map(([cod,desc,ref,valor])=>({cod,desc,ref,valor}));
  return {ok:true,ano,diasDireito:dir,proventos:P,bruto,inss,irrf,fgts,liquido,valorDia:r2f(vd),
    aviso:'Estimativa; o contador confere. Prazos: aviso até 30 dias antes e pagamento até 2 dias antes do início (use prazosFerias).'}}

// IRRF do 13º: cálculo separado do salário, tributação exclusiva na fonte. Sem desconto simplificado por padrão [conferir se a Receita o admite no 13º];
// a redução da Lei 15.270 vale também para o 13º (fonte secundária; mesma fórmula do mensal: até R$ 5.000 zera, entre 5.000 e 7.350 reduz).
// Férias vencidas e dobra (CLT art. 137, 04/12/2026): a empresa tem 12 meses depois do período aquisitivo (período concessivo) para CONCEDER as férias; passado o prazo sem gozo, paga em dobro. Súmula 450 do TST: a dobra inclui o 1/3 constitucional [conferir com o contador/advogado].
// o: {periodoAquisitivoInicio (aaaa-mm-dd, normalmente a admissão ou o último aniversário), referencia (data do cálculo ou da saída), gozadas (bool: já concedidas no prazo), diasDireito (padrão 30; use direitoFerias(faltas)), mediaVariaveis}
function calculaFeriasEmDobro(emp,o={}){const erros=[],S=+emp.salario;
  if(!(S>0))erros.push('salário inválido');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(o.periodoAquisitivoInicio||'')||!/^\d{4}-\d{2}-\d{2}$/.test(o.referencia||''))erros.push('periodoAquisitivoInicio e referencia são obrigatórios (AAAA-MM-DD)');
  const dias=o.diasDireito!=null?+o.diasDireito:30;if(!(dias>=0&&dias<=30))erros.push('dias de direito entre 0 e 30');
  if(erros.length)return {ok:false,erros};
  const ini=parseIsoR(o.periodoAquisitivoInicio),fimAq=new Date(addMeses(ini,12).getTime()-86400000),fimCo=new Date(addMeses(fimAq,12).getTime()),ref=parseIsoR(o.referencia);
  const aquisitivoCompleto=ref>fimAq,vencida=aquisitivoCompleto&&!o.gozadas,emDobro=vencida&&ref>fimCo;
  const base=S+(+o.mediaVariaveis||0),simples=r2f(base/30*dias*4/3),porPeriodo=r2f(base/30*dias),terco=r2f(porPeriodo/3);
  const dobra=emDobro?simples:0;
  return {ok:true,fimAquisitivo:isoR(fimAq),fimConcessivo:isoR(fimCo),aquisitivoCompleto,vencida,emDobro,
    diasParaVencerConcessivo:vencida&&!emDobro?diasEntre(ref,fimCo):0,
    ferias:porPeriodo,tercoConstitucional:terco,valorSimples:simples,adicionalDobra:dobra,total:r2f(simples+dobra),
    alertas:[...(emDobro?['férias vencidas fora do período concessivo (em '+o.referencia+'; prazo terminou em '+isoR(fimCo)+'): pagamento em DOBRO (art. 137), inclui o 1/3 (Súmula 450 do TST); o contador/advogado confere']:[]),...(vencida&&!emDobro?['férias vencidas ainda dentro do período concessivo: conceder até '+isoR(fimCo)+' para evitar a dobra']:[])],
    aviso:'Estimativa; o contador confere. Dobra sobre férias não gozadas na época própria, sem abono; férias gozadas fora do prazo (parte dentro e parte fora) devem ser conferidas dia a dia.'}}
function irrf13(rend,inss,dependentes,T,{simplificado=false,reducao=true,extra=0}={}){const ded=inss+dependentes*T.depIR+extra,d=simplificado?Math.max(ded,SIMPL):ded,base=Math.max(0,rend-d);
  const [,al,pd]=TAB.find(f=>base<=f[0]),bruto=Math.max(0,base*al-pd);
  const red=!reducao?0:rend<=LIM?Math.min(bruto,RED_TETO):rend<=LIM2?Math.max(0,RED_A-RED_B*rend):0;
  return r2f(Math.max(0,bruto-red))}
// 13º: avos = meses com 15 dias ou mais trabalhados no ano. 1ª parcela (até 30/11): metade do 13º, sem INSS nem IRRF, com FGTS. 2ª (até 20/12): saldo menos INSS e IRRF calculados sobre o 13º inteiro.
function calculaDecimoTerceiro(emp,o={},ano=2026){const T=tabelaFolha(ano),erros=[];
  const S=+emp.salario,avos=o.avos==null?12:+o.avos,media=+(o.mediaVariaveis||0);
  if(!(S>0))erros.push('salário inválido');
  if(!(avos>=1&&avos<=12)||!Number.isInteger(avos))erros.push('avos deve ser um número inteiro de 1 a 12');
  if(erros.length)return {ok:false,erros};
  const total=r2f((S+media)/12*avos),p1=r2f(total/2),inss=inssFolha(total,ano),ir=irrf13(total,inss,emp.dependentes||0,T,{simplificado:!!o.simplificado13,reducao:o.reducao13!==false,extra:+emp.deducaoIRRFExtra||0}),fa=emp.fgtsAliq!=null?+emp.fgtsAliq:T.fgts;
  const p2bruto=r2f(total-p1),p2liq=r2f(p2bruto-inss-ir);
  if(p2liq<0)return {ok:false,erros:['2ª parcela negativa: revisar']};
  return {ok:true,ano,avos,total,parcela1:{valor:p1,inss:0,irrf:0,liquido:p1,fgts:r2f(p1*fa),vence:ano+'-11-30'},
    parcela2:{bruto:p2bruto,inss,irrf:ir,liquido:p2liq,fgts:r2f(p2bruto*fa),vence:ano+'-12-20'},fgtsTotal:r2f(total*fa),
    aviso:'Estimativa; IRRF do 13º sem desconto simplificado (a conferir) e com a redução da Lei 15.270.'}}

// ===== Fase 3: rescisão (17/11/2026) =====
// Cinco tipos: sem_justa_causa, pedido_demissao, justa_causa, acordo (CLT art. 484-A), termino_contrato (contrato por prazo, ex.: experiência).
// Fontes (a conferir no texto oficial pelo contador, ver projeto/folha-propria-plano): CLT arts. 477 (prazo de 10 dias para pagar), 482 (justa causa), 484-A (acordo), 487 e 488 (aviso prévio), 146 e 147 (férias na rescisão);
// Lei 12.506/2011 (aviso proporcional: 30 dias + 3 por ano completo, máximo 90); Lei 8.036/1990 (FGTS, multa de 40%, 20% no acordo); Súmulas 305 e 261 do TST.
// Incidências adotadas: saldo de salário e 13º proporcional pagam INSS e IRRF (o 13º em separado); aviso indenizado, férias indenizadas e 1/3 não pagam INSS nem IRRF; FGTS incide sobre saldo, 13º e aviso indenizado, não sobre férias indenizadas.
// ESTIMATIVA: rescisão é onde o passivo trabalhista nasce; o contador confere cada uma e o advogado trabalhista revisa as primeiras.
const TIPOS_RESCISAO=['sem_justa_causa','pedido_demissao','justa_causa','acordo','termino_contrato','indireta','falecimento'];
// Estabilidades provisórias reconhecidas (lista curta; cada uma com a fonte a conferir). A dispensa sem justa causa dentro do período é ilegal: reintegração ou indenização substitutiva.
const ESTABILIDADES={gestante:'ADCT art. 10, II, b (da confirmação da gravidez até 5 meses após o parto)',cipa:'CLT art. 165 e ADCT art. 10, II, a (membro eleito da CIPA, até 1 ano após o mandato)',acidente:'Lei 8.213/91 art. 118 (12 meses após a alta do auxílio por acidente)',dirigente_sindical:'CLT art. 543 §3º (candidatura até 1 ano após o mandato; exige inquérito para justa causa)',outra:'estabilidade prevista em convenção/lei: informar a fonte em estabilidade.fonte'};
const parseIsoR=s=>{const [a,m,d]=String(s).split('-').map(Number);return new Date(Date.UTC(a,m-1,d))};
const isoR=d=>d.toISOString().slice(0,10);
const diasEntre=(a,b)=>Math.round((b-a)/86400000);
const ultimoDiaMes=(a,m)=>new Date(Date.UTC(a,m+1,0)).getUTCDate();
const addMeses=(d,n)=>{const a=d.getUTCFullYear(),m=d.getUTCMonth()+n,dd=Math.min(d.getUTCDate(),ultimoDiaMes(a+Math.floor(m/12),((m%12)+12)%12));return new Date(Date.UTC(a,m,dd))};
function anosCompletos(adm,fim){const a=parseIsoR(adm),f=parseIsoR(fim);let k=f.getUTCFullYear()-a.getUTCFullYear();if(addMeses(a,k*12)>f)k--;return Math.max(0,k)}
// 13º: meses do ano da saída com 15 dias ou mais trabalhados
function avos13Rescisao(adm,fim,saida){const a=parseIsoR(adm),f=parseIsoR(fim),Y=parseIsoR(saida||fim).getUTCFullYear();let n=0;
  // aviso prévio indenizado que passa a virada do ano: o 13º do ano da saída conta os 12 meses (a projeção integra o tempo de serviço, Súmula 371 do TST, conferir com o contador); os meses de janeiro em diante são do 13º do ano seguinte e ficam fora desta conta
  for(let m=0;m<=(f.getUTCFullYear()>Y?11:f.getUTCMonth());m++){const ini=new Date(Date.UTC(Y,m,1)),fm=new Date(Date.UTC(Y,m,ultimoDiaMes(Y,m))),de=a>ini?a:ini,ate=f<fm?f:fm,dias=diasEntre(de,ate)+1;if(dias>=15)n++}return n}
// Férias proporcionais: meses desde o último aniversário do contrato, a fração de 15 dias ou mais conta como mês (CLT art. 146 parágrafo único)
function avosFeriasRescisao(adm,fim){const a=parseIsoR(adm),f=parseIsoR(fim),k=anosCompletos(adm,fim),ann=addMeses(a,k*12),fe=new Date(f.getTime()+86400000);let m=0;
  while(addMeses(ann,m+1)<=fe)m++;const resto=diasEntre(addMeses(ann,m),fe);if(resto>=15)m++;return Math.min(12,m)}

// emp: {salario, dependentes}. o: {tipo, admissao, saida (último dia, ou data da comunicação se o aviso for indenizado), avisoIndenizado (bool), mediaVariaveis, periodosVencidos (férias vencidas não gozadas),
//   saldoFgts (saldo do FGTS antes da rescisão, do extrato), diasSaldo (dias trabalhados no mês, padrão: dia da saída), parcela13Paga (valor da 1ª parcela do 13º já paga neste ano), dispensaAviso (empregador dispensa o aviso no pedido de demissão)}
function calculaRescisao(emp,o={},ano){
  const erros=[],S=+emp.salario;
  if(!(S>0))erros.push('salário inválido');
  if(!TIPOS_RESCISAO.includes(o.tipo))erros.push('tipo de rescisão inválido');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(o.admissao||'')||!/^\d{4}-\d{2}-\d{2}$/.test(o.saida||''))erros.push('datas de admissão e saída são obrigatórias (AAAA-MM-DD)');
  if(erros.length)return {ok:false,erros};
  if(o.saida<o.admissao)erros.push('a saída não pode ser antes da admissão');
  const AN=+(ano||o.saida.slice(0,4)),T=tabelaFolha(AN),media=+(o.mediaVariaveis||0),base=S+media,tipo=o.tipo;
  const sg=+(o.saldoFgts||0),venc=Math.max(0,Math.floor(+(o.periodosVencidos||0)));
  if(sg<0)erros.push('saldo do FGTS inválido');
  if(erros.length)return {ok:false,erros};
  const anos=anosCompletos(o.admissao,o.saida),jc=tipo==='justa_causa',tem13=!jc,temProp=!jc,sjc=tipo==='sem_justa_causa'||tipo==='indireta',fal=tipo==='falecimento';
  const pDobra=Math.max(0,Math.floor(+(o.periodosEmDobro||0)));if(pDobra>venc)erros.push('períodos em dobro ('+pDobra+') não podem passar dos períodos vencidos ('+venc+')');
  const est=o.estabilidade||null;if(est&&(!Object.keys(ESTABILIDADES).includes(est.tipo)||!/^\d{4}-\d{2}-\d{2}$/.test(est.ate||'')))erros.push('estabilidade: informe tipo ('+Object.keys(ESTABILIDADES).join(', ')+') e ate (AAAA-MM-DD)');
  if(erros.length)return {ok:false,erros};
  // aviso prévio
  let avisoDias=0,avisoValor=0,avisoDesconto=0,projDias=0;const nota=[];
  if(sjc||tipo==='acordo'){const dias=Math.min(90,30+3*anos);
    if(o.avisoIndenizado){avisoDias=tipo==='acordo'?dias/2:dias;avisoValor=base/30*avisoDias;projDias=avisoDias;if(tipo==='acordo')nota.push('acordo: aviso indenizado pela metade; a projeção para 13º e férias foi limitada à metade [conferir]')}
    else nota.push('aviso trabalhado: o contrato termina no fim do aviso; informe a data de saída final')}
  if(tipo==='pedido_demissao'&&!o.avisoTrabalhado&&!o.dispensaAviso){avisoDesconto=S;nota.push('pedido de demissão sem cumprir o aviso: desconto de 30 dias, salvo dispensa do empregador')}
  nota.push('eSocial: enviar o S-2299 em até 10 dias a contar do desligamento, sem contar o dia do desligamento; se cair em dia não útil, antecipar (MOS S-1.3, lido 27/11). Exceção: transferência ou mudança de CPF, até o dia 15 do mês seguinte. Pagamento das verbas e comunicação da extinção: até 10 dias do término do contrato (CLT art. 477 §6º)');
  if(sjc||tipo==='acordo')nota.push('Nota Orientativa FGTS Digital 13/2026 (lida; revoga a 11/2025): desligamento em dezembro ou janeiro: o FGTS do 13º vence junto com a rescisão (10 dias), e o FGTS Digital antecipa sozinho desde 28/10/2026, sem ajustar a folha anual. Se o 13º adiantado passou do proporcional e o excedente é descontado de verba mensal, a rubrica de desconto deve usar codIncFGTS 11 (não 12), senão o FGTS da folha mensal é cobrado a mais');
  if(sjc||tipo==='acordo')nota.push('FGTS rescisório (Manual FGTS Digital v1.60 de 05/05/2026, lido): a guia rescisória é gerada no FGTS Digital (substitui a GRRF desde 01/03/2024) e vence 10 dias após a data do desligamento, antecipada se cair em dia não útil; cobre o FGTS do mês da rescisão, 13º proporcional, aviso indenizado e a multa (40% ou 20%). Doméstico e MEI seguem outro caminho (DAE/guia própria)');
  if(sjc)nota.push('seguro-desemprego (Res. Codefat 957/2022, texto lido 27/11): na dispensa sem justa causa o empregador transmite os dados no portal empregador web (certificado digital ICP-Brasil, art. 40 §1º) e entrega ao trabalhador o formulário do requerimento (§3º); o trabalhador requer do 7º ao 120º dia após a dispensa (art. 41; doméstico: 7 a 90 dias, art. 46). Confirme se norma posterior alterou o canal. [CONFERIR COM O CONTADOR]');
  if(sjc)nota.push('multa de 40% sobre todos os depósitos do contrato, atualizados (Lei 8.036 art. 18 §1º, texto lido no Planalto 27/11); culpa recíproca ou força maior reconhecida pela Justiça do Trabalho: 20% (§2º), caso fora desta conta');
  if(tipo==='termino_contrato')nota.push('contrato por prazo: sem aviso nem multa do FGTS; se a empresa encerrar antes do prazo, há indenização do art. 479 da CLT (fora desta conta)');
  const fim=projDias?isoR(new Date(parseIsoR(o.saida).getTime()+projDias*86400000)):o.saida;
  // verbas
  // saldo de salário em dias comerciais (mês de 30): se a pessoa trabalhou o mês todo (admitida antes do mês, ou no dia 1º, e saindo no último dia), são 30 dias mesmo em fevereiro; admitida no mês, conta só a partir da admissão
  const sd=parseIsoR(o.saida),adm0=parseIsoR(o.admissao),iniMes=new Date(Date.UTC(sd.getUTCFullYear(),sd.getUTCMonth(),1)),ultMes=ultimoDiaMes(sd.getUTCFullYear(),sd.getUTCMonth());
  const diasSaldo=o.diasSaldo!=null?+o.diasSaldo:(sd.getUTCDate()===ultMes&&adm0<=iniMes?30:sd.getUTCDate()-(adm0>iniMes?adm0.getUTCDate()-1:0));
  const saldo=S/30*Math.min(30,diasSaldo),avos13=tem13?avos13Rescisao(o.admissao,fim,o.saida):0,v13=base/12*avos13;
  const avosF=temProp?avosFeriasRescisao(o.admissao,fim):0,feriasProp=base/12*avosF,tercoProp=feriasProp/3,feriasVenc=base*venc,tercoVenc=feriasVenc/3;
  const P=[],D=[],add=(L,cod,desc,ref,v,inc={})=>{v=r2f(v);if(v!==0)L.push({cod,desc,ref,valor:v,...inc})};
  add(P,'R01','Saldo de salário',Math.min(30,diasSaldo)+' dias',saldo,{inss:true,irrf:true,fgts:true});
  add(P,'R02','Aviso prévio indenizado',avisoDias+' dias',avisoValor,{inss:false,irrf:false,fgts:true});
  add(P,'R03','13º salário proporcional',avos13+'/12',v13,{inss:true,irrf:true,fgts:true,separado13:true});
  // dobra (art. 137): o período em dobro soma mais uma vez as férias e o 1/3 dentro de R04/R05 (sem código novo: o catálogo do S-1010 só conhece R04 e R05)
  const dobraV=r2f((feriasVenc+tercoVenc)/Math.max(1,venc)*pDobra);
  add(P,'R04','Férias vencidas'+(pDobra?' (com '+pDobra+' em dobro, art. 137)':''),venc+' período(s)'+(pDobra?', '+pDobra+' em dobro':''),feriasVenc+(venc?feriasVenc/venc*pDobra:0),{inss:false,irrf:false,fgts:false});
  add(P,'R05','1/3 sobre férias vencidas'+(pDobra?' (dobrado, Súmula 450 TST)':''),' ',tercoVenc+(venc?tercoVenc/venc*pDobra:0),{inss:false,irrf:false,fgts:false});
    add(P,'R06','Férias proporcionais',avosF+'/12',feriasProp,{inss:false,irrf:false,fgts:false});
  add(P,'R07','1/3 sobre férias proporcionais',' ',tercoProp,{inss:false,irrf:false,fgts:false});
  // banco de horas na saída (CLT art. 59 §3º): crédito não compensado é pago como hora extra de 50%, sobre o salário da rescisão; saldo negativo NÃO é descontado aqui (o limite do desconto na rescisão não foi conferido) e vira alerta
  const bMin=+o.saldoBancoMin||0,hBanco=bMin>0?r2f(bMin/60*(S/(+emp.divisor||220))*1.5):0;
  add(P,'R08','Banco de horas: crédito não compensado (50%)',(bMin/60).toLocaleString('pt-BR',{maximumFractionDigits:2})+' h',hBanco,{inss:true,irrf:true,fgts:true});
  // descontos legais
  const baseSaldo=saldo+hBanco,inssSaldo=inssFolha(baseSaldo,AN),irSaldo=baseSaldo>0?r2f(carneLeao(baseSaldo,inssSaldo+(emp.dependentes||0)*T.depIR).devido):0;
  const inss13=v13>0?inssFolha(v13,AN):0,ir13=v13>0?irrf13(v13,inss13,emp.dependentes||0,T):0;
  add(D,'D01','INSS sobre saldo de salário',' ',inssSaldo);add(D,'D02','IRRF sobre saldo de salário',' ',irSaldo);
  add(D,'D03','INSS sobre 13º',' ',inss13);add(D,'D04','IRRF sobre 13º',' ',ir13);
  add(D,'D05','Aviso prévio não cumprido',' ',avisoDesconto);
  if(+(o.parcela13Paga||0)>0)add(D,'D06','Adiantamento do 13º já pago',' ',+o.parcela13Paga);
  const totP=r2f(P.reduce((x,y)=>x+y.valor,0)),totD=r2f(D.reduce((x,y)=>x+y.valor,0)),liquido=r2f(totP-totD);
  if(liquido<0)return {ok:false,erros:['líquido negativo: os descontos passam das verbas; revisar (aviso não cumprido e adiantamentos)']};
  // FGTS: depósito sobre as verbas que incidem; multa e saque pelo saldo
  const baseFgts=saldo+avisoValor+v13+hBanco,dep=r2f(baseFgts*(emp.fgtsAliq!=null?+emp.fgtsAliq:T.fgts));
  const multaPct=sjc?.4:tipo==='acordo'?.2:0,saqPct=sjc||tipo==='termino_contrato'||fal?1:tipo==='acordo'?.8:0;
  const multa=r2f((sg+dep)*multaPct);
  // prazo: 10 dias da comunicação do aviso indenizado, da saída (aviso trabalhado) ou do término do contrato (CLT art. 477 §6º)
  const vencimento=isoR(new Date(parseIsoR(o.saida).getTime()+10*86400000));
  const alertas=[];if(venc>1)alertas.push('mais de um período de férias vencido: pode haver pagamento em dobro (CLT art. 137); o contador confere');
  if(fim.slice(0,4)>o.saida.slice(0,4)&&avisoDias>0){const fd=parseIsoR(fim),jan=fd.getUTCMonth()===0?fd.getUTCDate():31;if(jan>=15)alertas.push('o aviso prévio indenizado projeta o contrato até '+fim.split('-').reverse().join('/')+', com '+jan+' dias em janeiro: pela Súmula 371 do TST pode caber mais 1/12 de 13º do ano seguinte, que NÃO está nesta conta; o contador confere')}
  if(bMin<0)alertas.push('o banco de horas está NEGATIVO em '+(-bMin/60).toLocaleString('pt-BR',{maximumFractionDigits:2})+' h: este cálculo não desconta nada; o desconto na rescisão exige previsão no acordo e tem limite, o contador decide');
  if(tipo==='indireta')alertas.push('rescisão INDIRETA (CLT art. 483): só vale se reconhecida pela Justiça do Trabalho (ou aceita pela empresa); as verbas são as da dispensa sem justa causa (aviso, multa de 40%, saque do FGTS, seguro-desemprego), com o prazo e a prova a cargo do advogado trabalhista. Não use sem o advogado [CONFERIR]');
  if(fal){alertas.push('FALECIMENTO do empregado: sem aviso prévio e sem multa de 40% (entendimento majoritário, conferir com o advogado); saldo, 13º, férias vencidas e proporcionais com 1/3 e FGTS são pagos aos dependentes habilitados na Previdência (Lei 6.858/1980); sem dependentes, aos sucessores por alvará. Comprovar a certidão de óbito; o IRRF das verbas pagas ao espólio/dependentes e o eSocial (S-2299, motivo 09) [CONFERIR COM O CONTADOR]');if(o.avisoIndenizado)alertas.push('falecimento: avisoIndenizado foi ignorado, não há aviso prévio na morte do empregado')}
  if(pDobra>0)alertas.push('dobra de férias vencidas aplicada em '+pDobra+' período(s) (art. 137): conferir no cálculo de férias em dobro se o período concessivo realmente terminou');
  let estabilidade=null;if(est){const ativa=o.saida<=est.ate,dias=ativa?diasEntre(parseIsoR(o.saida),parseIsoR(est.ate)):0;
    estabilidade={tipo:est.tipo,ate:est.ate,fonte:est.fonte||ESTABILIDADES[est.tipo],ativa,diasRestantes:dias,indenizacaoEstimada:r2f(S/30*dias),incluidaNoLiquido:false};
    if(ativa&&(sjc||tipo==='acordo'||tipo==='termino_contrato'))alertas.unshift('CRÍTICO: ESTABILIDADE ('+est.tipo+') vigente até '+est.ate.split('-').reverse().join('/')+': a dispensa sem justa causa é nula; cabe reintegração ou indenização substitutiva do período restante (cerca de '+brl(estabilidade.indenizacaoEstimada)+' em salários, SEM reflexos, NÃO incluída no líquido). NÃO desligar sem o advogado trabalhista');
    if(ativa&&jc)alertas.unshift('CRÍTICO: justa causa de empregado com ESTABILIDADE ('+est.tipo+'): '+(est.tipo==='dirigente_sindical'||est.tipo==='cipa'?'exige inquérito judicial para apuração de falta grave (CLT art. 853, conferir)':'prove a falta grave; a reversão gera reintegração e indenização')+'. Advogado trabalhista antes de qualquer ato');
    if(ativa&&tipo==='pedido_demissao')alertas.unshift('CRÍTICO: pedido de demissão de empregado com estabilidade ('+est.tipo+'): a validade exige assistência/homologação quando prevista (ex.: gestante, CIPA, conferir); registre por escrito e consulte o advogado');
    if(ativa&&fal)alertas.push('estabilidade informada, mas o desligamento é por falecimento: sem efeito')}
  if(jc)alertas.push('justa causa: confirme a falta grave e a prova; erro aqui gera reversão e indenização');
  if(tipo==='acordo')alertas.push('acordo (art. 484-A): sem seguro-desemprego e saque de 80% do FGTS; registrar o acordo por escrito');
  if(anos<1&&tipo!=='termino_contrato')alertas.push('menos de 1 ano de contrato: as férias proporcionais são devidas (Súmula 261 do TST)');
  return {ok:true,tipo,anosCompletos:anos,avos13,avosFerias:avosF,avisoDias,estabilidade,dobraFerias:dobraV,proventos:P,descontos:D,totalProventos:totP,totalDescontos:totD,liquido,
    fgts:{deposito:dep,multa,multaPct,saquePct:saqPct,saqueEstimado:r2f((sg+dep)*saqPct)},vencimento,projecaoAte:fim,notas:nota,alertas,
    aviso:'Estimativa; o contador confere cada rescisão e o advogado trabalhista revisa as primeiras. O termo de rescisão (TRCT) oficial é gerado a partir destes valores.'}}


// Multa do art. 477 §8º da CLT: se as verbas rescisórias passarem do prazo (vencimento da rescisão), a multa é de um salário do empregado. Fonte: resumo de acórdãos (TRT-3/TST); o texto do artigo no Planalto NÃO foi aberto: o contador/advogado confere. Datas em aaaa-mm-dd.
function multaAtraso477(salario,vencimento,pagamento){const atrasou=!!(vencimento&&pagamento&&pagamento>vencimento);return {atrasou,multa:atrasou?r2f(+salario||0):0,fonte:'CLT art. 477 §8º (a conferir no texto oficial)'}}
if(typeof module!=='undefined')module.exports={TABELAS_FOLHA,validaTabelaFolha,cadastraTabelaFolha,anosSemTabela,registraTabelaFolha,custoPatronal,REGIMES_PATRONAL,calculaFeriasEmDobro,ESTABILIDADES,tabelaFolha,inssFolha,calculaFolha,holeriteHTML,direitoFerias,fracionamentoOk,prazosFerias,calculaFerias,calculaDecimoTerceiro,irrf13,inssFolhaTruncado,definirModoINSS,modoINSS,calculaProLabore,calculaRescisao,multaAtraso477,anosCompletos,avos13Rescisao,avosFeriasRescisao,TIPOS_RESCISAO};
