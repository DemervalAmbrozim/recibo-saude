// Regras fiscais comuns ao painel (app.js) e ao app da profissional (lancar.js): um lugar só para o cálculo nunca divergir.

// Plano de contas padrão do Carnê-Leão (P10 = despesa dedutível do livro-caixa) e INSS (P20.01.00001 = Previdência Oficial)
const P10=[['00002','Aluguel do local de atendimento'],['00003','Condomínio do local de atendimento'],['00001','Água do local de atendimento'],['00007','Energia do local de atendimento'],
  ['00014','Telefone do local de atendimento'],['00015','Internet do local de atendimento'],['00008','Gás do local de atendimento'],['00009','IPTU do local de atendimento'],['00004','Anuidade do conselho (CREFITO etc.)'],
  ['00011','Material de limpeza do local de atendimento'],['00012','Material de escritório'],['00013','Funcionário: salário, INSS e FGTS'],['00010','ISS'],
  ['00005','Cópias e autenticações'],['00006','Emolumentos pagos a terceiros']].map(([c,n])=>['P10.01.'+c,n]);
const INSS='P20.01.00001';
// Internet é conta própria no app (o contador consultor 09/11: telefone e internet são despesas separadas), mas o plano da Receita tem uma conta só (00014): no arquivo sai como 00014
const codRec=c=>c==='P10.01.00015'?'P10.01.00014':c;
// Endereço do app (ensaio 29/10, obs. 34 e 48: domínio da marca, sem o nome pessoal). GitHub Pages pelo arquivo CNAME (30/10).
const SITE='https://ladoaladosaude.com.br';
const CONTAS=[...P10,[INSS,'Seu INSS (carnê ou GPS)']];
const IMOVEL=['00001','00002','00003','00007','00008','00009'].map(c=>'P10.01.'+c); // contas que dependem do local (00014 telefone e internet fora: O contador consultor 09/11, uso misto sem como separar = 100% profissional)
const nomeCod=c=>(CONTAS.find(x=>x[0]===c)||[c,c])[1];
// Amarração ao plano de contas da ITG 1000 (reunião o contador consultor 31/10, item 30): o plano referencial da Receita é genérico,
// o contador amarra cada despesa ao plano dele. Base: plano simplificado da ITG 1000 (Resolução CFC 1.418/2012, Anexo):
// 3.1.1.03 Venda de Serviços; 3.2.2.01 Despesas Administrativas; 3.2.2.03 Outras Despesas Gerais. A ITG é modelo-base:
// a subconta final segue a estrutura que o contador consultor usa (pergunta 25 enviada em 31/10); até lá, esta é a sugestão.
const ITG={'00002':['3.2.2.01.001','Aluguel'],'00003':['3.2.2.01.002','Condomínio'],'00001':['3.2.2.01.003','Água'],'00007':['3.2.2.01.004','Energia elétrica'],
  '00014':['3.2.2.01.005','Telefone'],'00015':['3.2.2.01.013','Internet'],'00008':['3.2.2.01.006','Gás'],'00011':['3.2.2.01.007','Material de limpeza'],'00012':['3.2.2.01.008','Material de escritório'],
  '00005':['3.2.2.01.009','Cópias e autenticações'],'00006':['3.2.2.01.010','Emolumentos'],'00004':['3.2.2.01.011','Anuidade do conselho'],
  '00013':['3.2.2.01.012','Salários e encargos'],'00009':['3.2.2.03.001','IPTU'],'00010':['3.2.2.03.002','ISS']};
const ITG_RECEITA='3.1.1.03 Venda de Serviços';
const itgDe=c=>{const x=ITG[String(c).replace('P10.01.','')];return x?`${x[0]} ${x[1]}`:c===INSS?'fora do resultado (previdência pessoal)':''};

// Locais: a casa que também é consultório abate 1/5 das contas (página oficial do Carnê-Leão, Deduções, conferida em 19/10/2026)
const TIPOS={consultorio:['Consultório',1,'Abate 100% das contas deste local.'],sala:['Sala dividida',1,'Abate 100% da parte que você paga.'],
  casa:['Casa e consultório',0.2,'Abate 1/5 (20%) das contas da casa, porque a casa também é moradia.'],
  domicilio:['Domiciliar',0,'Sem conta de imóvel para abater. Combustível e carro não abatem no Carnê-Leão.']};

// Carnê-Leão 2026: tabela mensal + desconto simplificado + redução da Lei 15.270/2025 (conferido na Receita em 18/10/2026)
let LIM=5000, LIM2=7350, SIMPL=607.20, RED_TETO=312.89, RED_A=978.62, RED_B=0.133145;
let TAB=[[2428.80,0,0],[2826.65,.075,182.16],[3751.05,.15,394.16],[4664.68,.225,675.49],[Infinity,.275,908.73]];
// Troca a tabela do IR pelos parâmetros legais vindos do banco (pj_parametro_legal 'irrf_mensal'). Recusa formato inválido e não muda nada se algo estiver errado.
function aplicaTabelaIR(p){if(!p||!Array.isArray(p.tabela)||p.tabela.length<2||!p.reducao)throw new Error('tabela do IR inválida');
  const tab=p.tabela.map(f=>[f[0]===null||f[0]===undefined?Infinity:+f[0],+f[1],+f[2]]);if(tab.some(f=>f.some(x=>isNaN(x)))||tab[tab.length-1][0]!==Infinity)throw new Error('tabela do IR inválida');
  const r=p.reducao;if(![r.ate,r.ate2,r.teto_reducao,r.a,r.b,p.desconto_simplificado].every(x=>typeof x==='number'&&isFinite(x)))throw new Error('redução do IR inválida');
  TAB=tab;LIM=r.ate;LIM2=r.ate2;RED_TETO=r.teto_reducao;RED_A=r.a;RED_B=r.b;SIMPL=p.desconto_simplificado}
function carneLeao(rend,ded){
  const deducao=Math.max(ded,SIMPL), base=Math.max(0,rend-deducao);
  const [,al,pd]=TAB.find(f=>base<=f[0]); const bruto=Math.max(0,base*al-pd);
  const red=rend<=LIM?Math.min(bruto,RED_TETO):rend<=LIM2?Math.max(0,RED_A-RED_B*rend):0;
  return {deducao,usaSimpl:ded<SIMPL,base,bruto,red,devido:Math.max(0,Math.round((bruto-red)*100)/100)};
}
const soma=xs=>xs.reduce((s,x)=>s+ +x.valor,0);
// Apura o mês: o livro-caixa vale até a receita do mês e a sobra passa para os meses seguintes, até dezembro (não vira o ano).
// O INSS pago no mês entra como dedução à parte.
function apura(ats,ds,mes){
  const ano=mes.slice(0,4); let sobra=0, r=null;
  // o DARF pequeno de dezembro passa para janeiro (a sobra de despesa, não)
  let darf=ats.some(a=>a.data.startsWith(ano-1))?(p=>p.adia?p.total:0)(apura(ats,ds,`${ano-1}-12`).darf):0;
  for(let m=1;m<=+mes.slice(5,7);m++){const k=`${ano}-${String(m).padStart(2,'0')}`, dm=ds.filter(d=>d.data.startsWith(k));
    const rec=soma(ats.filter(a=>a.data.startsWith(k))), lc=soma(dm.filter(d=>d.codigo!==INSS)), inss=soma(dm.filter(d=>d.codigo===INSS));
    const anterior=sobra, usado=Math.min(lc+anterior,rec); sobra=Math.round((lc+anterior-usado)*100)/100;
    const cl=carneLeao(rec,usado+inss), total=Math.round((cl.devido+darf)*100)/100;
    // A Receita não gera DARF abaixo de R$ 10: o valor soma ao imposto do mês seguinte (auditoria F6, Carnê-Leão "Como pagar", código 0190)
    r={rec,lc,inss,anterior,usado,sobra,cl,darf:{vem:darf,total,pagar:total>=10?total:0,adia:total>0&&total<10}}; darf=total<10?total:0;}
  return r;
}
// Feriados nacionais e dias sem banco (auditoria F7). Contar Carnaval, Corpus Christi e 31/12 como não úteis é de propósito:
// no pior caso o vencimento mostrado é um dia antes, e pagar antes nunca gera multa.
function feriados(a){
  const f=['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25','12-31'].map(x=>`${a}-${x}`);
  const g=a%19,c=Math.floor(a/100),h=(c-Math.floor(c/4)-Math.floor((8*c+13)/25)+19*g+15)%30,i=h-Math.floor(h/28)*(1-Math.floor(29/(h+1))*Math.floor((21-g)/11)),
    j=(a+Math.floor(a/4)+i+2-c+Math.floor(c/4))%7,l=i-j,mp=3+Math.floor((l+40)/44),dp=l+28-31*Math.floor(mp/4); // Páscoa (Meeus)
  [-48,-47,-2,60].forEach(k=>{const d=new Date(a,mp-1,dp+k);f.push(dISO(d))}); // Carnaval (seg e ter), Sexta-feira Santa, Corpus Christi
  return f;
}
const dISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const diaUtil=d=>![0,6].includes(d.getDay())&&!feriados(d.getFullYear()).includes(dISO(d));
function ultimoDiaUtil(a,m){const d=new Date(a,m+1,0);while(!diaUtil(d))d.setDate(d.getDate()-1);return d} // m: 0-11
// Obs. 37: recebimento de mês cujo Carnê-Leão já venceu (vence no último dia útil do mês seguinte). Devolve o vencimento ou null.
function carneVencido(dataISO,hoje){const [a,m]=dataISO.split('-').map(Number),v=ultimoDiaUtil(m===12?a+1:a,m%12),h=hoje||new Date();
  return new Date(h.getFullYear(),h.getMonth(),h.getDate())>v?v:null}

// Reforma tributária (LC 214/2025): abaixo de 50% do limite do MEI a pessoa física é "nanoempreendedor" e não paga CBS/IBS (art. 26, IV).
// Acima disso vira contribuinte, com nota fiscal e cadastro pelo CPF (art. 59); fisioterapia tem 60% de redução (art. 130, Anexo III).
// A LC 238/2026 (DOU 21/10/2026) sobe o MEI para R$ 110 mil em 2027 e R$ 140 mil em 2028 (esta condicionada ao orçamento, art. 3º),
// então a linha vai a R$ 55 mil e R$ 70 mil (auditoria F2). A receita do ano é comparada com a linha do ano seguinte, quando a regra
// passa a valer: a confirmar com o contador.
const NANO={2027:55000,2028:70000};
const nano=ano=>NANO[Math.min(Math.max(+ano+1,2027),2028)];
function reforma(recAno,ano){const lim=nano(ano),p=recAno/lim,a1=Math.max(+ano+1,2027),L=lim.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  // 01/12/2026 (pauta 1b, resposta: "55 mil em 2027"): a lei não diz aqui qual ano de receita conta para cada ano; o texto compara o recebido com o limite sem afirmar o ano. [CONFERIR COM O CONTADOR]
  return {p,lim,txt:(p<0.8?`Recebido no ano: abaixo do limite de ${L} que vale para ${a1} na reforma tributária. Mantido esse patamar, segue sem nota fiscal.`
    :p<1?`Atenção: perto do limite de ${L} que vale para ${a1}. Acima dele será preciso emitir nota fiscal e pagar CBS/IBS (algumas profissões de saúde têm redução na CBS/IBS; a Assessoria confere a sua).`
    :`Acima de ${L} no ano: pela reforma tributária, passando do limite que vale para ${a1} será preciso emitir nota fiscal e pagar CBS/IBS (algumas profissões de saúde têm redução na CBS/IBS; a Assessoria confere a sua). A Assessoria vai orientar.`)
    +' O contador confirma qual ano de receita conta. Limite novo (LC 238/2026, que depende de o orçamento prever a renúncia, art. 3º), a confirmar com o contador.'};
}
// Relatório do ano para a declaração do IR (revisão item 8, 28/10): mês a mês o que o Carnê-Leão Web mostra, os totais e as despesas por conta.
// "DARF a pagar" é o calculado; "DARF pago" é o que ela marcou como pago (zap "paguei" ou app), 8f ressalva 2. O comprovante segue no e-CAC.
function relatorioIR(ats,ds,ano,darfs=[]){const pg=ats.filter(a=>a.pago!==false),meses=[];
  for(let k=1;k<=12;k++){const m=`${ano}-${String(k).padStart(2,'0')}`,no=pg.filter(a=>a.data.startsWith(m));
    if(!no.length&&!ds.some(d=>d.data.startsWith(m)))continue;const ap=apura(pg,ds,m);
    meses.push({mes:m,rec:ap.rec,pacientes:new Set(no.map(a=>a.paciente_id||a.paciente)).size,lc:ap.usado,inss:ap.inss,devido:ap.cl.devido,darf:ap.darf.pagar,pago:darfs.find(x=>x.mes===m)||null})}
  const T=c=>Math.round(meses.reduce((s,x)=>s+x[c],0)*100)/100,porConta={},itgConta={};
  ds.filter(d=>d.data.startsWith(ano)).forEach(d=>{const n=nomeCod(d.codigo);porConta[n]=(porConta[n]||0)+ +d.valor;itgConta[n]=itgDe(d.codigo)});
  return {ano,meses,tot:{rec:T('rec'),lc:T('lc'),inss:T('inss'),devido:T('devido'),darf:T('darf'),pago:Math.round(meses.reduce((s,x)=>s+(x.pago?+x.pago.valor:0),0)*100)/100},porConta,itgConta}}

// Prévia do IR para validar (ensaio 29/10, obs. 38): o que o sistema tem × o que está no gov.br dela. Ela digita o número do gov.br; diferença acima de R$ 1 é aviso.
function irPrevia(R,gov){const L=[['rec','Rendimentos de pessoas físicas (recibos do Receita Saúde no ano)',R.tot.rec],['lc','Livro-caixa usado no Carnê-Leão',R.tot.lc],['pago','Carnê-Leão pago (DARFs)',R.tot.pago]];
  return L.map(([k,nome,nosso])=>{const g=gov&&gov[k]!=null&&gov[k]!==''?+gov[k]:null;return {k,nome,nosso,gov:g,dif:g==null?null:Math.round((nosso-g)*100)/100,ok:g==null?null:Math.abs(nosso-g)<=1}})}

// Gatilho da linha da reforma (revisão item 33, 28/10): o ritmo dos meses fechados do ano, levado a 12 meses. Avisa a partir de 80% da linha.
function reformaRitmo(ats,ano,meses){if(meses<1)return null;const rec=soma(ats.filter(x=>x.data.startsWith(ano)&&+x.data.slice(5,7)<=meses)),
  proj=rec/meses*12,lim=nano(ano),a1=Math.max(+ano+1,2027),B=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  if(proj<0.8*lim)return null;
  return {rec,proj,lim,txt:`Pelo ritmo de ${ano} (${B(rec)} até agora), você deve fechar o ano com cerca de ${B(proj)}, ${proj>=lim?'acima':'perto'} da linha de ${B(lim)} da reforma tributária. Acima dela, em ${a1} será preciso emitir nota fiscal e pagar CBS/IBS (algumas profissões de saúde têm redução; a Assessoria confere a sua). Mande *reforma* para entender ou *quero conversar* para ver o CNPJ com a Assessoria.`};
}

// Pessoa física × CNPJ (comparativo de 28/10/2026, projeto/pf-x-cnpj-e-nfse.html e ferramentas/comparativo-pf-cnpj.py).
// Usa a média dos 3 meses fechados antes de `mes` (os 3 precisam ter receita). PF: INSS de autônoma (20% da receita, do mínimo
// ao teto) + Carnê-Leão. CNPJ: Simples Anexo III com pró-labore de 28% (Fator R, LC 123 art. 18 §§ 5º-J, 5º-M e 24), INSS de 11%
// e IR do pró-labore, mais o contador. Fica de fora o ISS (a PF paga à parte; no Simples vem no DAS), então a conta favorece a PF.
// Só sugere conversar com o contador quando a economia passa de R$ 300 por mês.
// S-51 (15/12/2026, decisão do Demerval): o app do autônomo funciona OFFLINE, então o salário mínimo e o teto moram numa TABELA POR ANO neste arquivo único (nunca soltos em outros arquivos).
// Janeiro = um item novo aqui, com a fonte, no dia em que o decreto sair (junto com folha.js) + teste. Os resultados que usam SM/TETO levam `anoTabela` e, em outro ano, `avisoAnoTabela`.
const TABELA_ANO={2026:{SM:1621,TETO:8475.55,fonte:'Decreto 12.797/2025 (salário mínimo); Portaria Interministerial MPS/MF 13/2026 (teto do INSS)'}};
const ANO_TABELA=Math.max(...Object.keys(TABELA_ANO).map(Number)), SM=TABELA_ANO[ANO_TABELA].SM, TETO=TABELA_ANO[ANO_TABELA].TETO, CONTADOR=400;
const A3=[[180e3,.06,0],[360e3,.112,9360],[720e3,.135,17640],[1.8e6,.16,35640],[3.6e6,.21,125640],[4.8e6,.33,648000]]; // Anexo III, LC 155/2016, conferido no Planalto em 28/10
// Anexo V (LC 123/2006, espelho de app/empresa/contab.js A5; nome próprio porque as páginas Empresa carregam os dois arquivos); 2027-2028: 6ª faixa 30,4% pela Res. CGSN 199/2026 (DOU 22/12/2026), art. 5º, efeitos de 1º/1/2027
const A5_DAS=[[180e3,.155,0],[360e3,.18,4500],[720e3,.195,9900],[1.8e6,.205,17100],[3.6e6,.23,62100],[4.8e6,.305,540000]],A5_DAS_2027=A5_DAS.slice(0,5).concat([[4.8e6,.304,540000]]);
// Anexo III em 2027-2028: só a 6ª faixa muda, para 32,9% (Res. CGSN 190/2026, art. 6º; espelho de contab.js A3_2027, nome próprio pelo mesmo motivo; o teste testes/empresa.test.js confere a paridade)
const A3_DAS_2027=A3.slice(0,5).concat([[4.8e6,.329,648000]]);
// INSS da PF: padrão = plano simplificado, 11% do salário mínimo (o contador consultor, 09/11/2026); p20=true usa 20% da receita (do mínimo ao teto), com aposentadoria por tempo de contribuição.
function cnpjAviso(ats,ds,mes,p20){
  const [a,m]=mes.split('-').map(Number), ms=[1,2,3].map(k=>dISO(new Date(a,m-1-k,1)).slice(0,7));
  const rs=ms.map(k=>({rec:soma(ats.filter(x=>x.data.startsWith(k))),lc:soma(ds.filter(x=>x.data.startsWith(k)&&x.codigo!==INSS))}));
  if(rs.some(r=>!r.rec))return null;
  const R=rs.reduce((s,r)=>s+r.rec,0)/3, lc=Math.min(R,rs.reduce((s,r)=>s+r.lc,0)/3);
  const inss=p20?.2*Math.min(Math.max(R,SM),TETO):.11*SM, pf=inss+carneLeao(R,lc+inss).devido;
  const P=Math.max(SM,.28*R), ip=.11*Math.min(P,TETO), rbt=12*R, [,al,pd]=A3.find(f=>rbt<=f[0])||A3[A3.length-1];
  const cnpj=(rbt*al-pd)/rbt*R+ip+carneLeao(P,ip).devido+CONTADOR, eco=Math.round(pf-cnpj);
  const B=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  return {R,pf,cnpj,eco,mostra:eco>=300,anoTabela:ANO_TABELA,avisoAnoTabela:a!==ANO_TABELA?'Valores do salário mínimo e do teto de '+ANO_TABELA+': ainda não atualizados para '+a+'.':null,
    txt:`Pela média de ${B(R)} por mês nos últimos 3 meses, você paga cerca de ${B(pf)} de INSS e Carnê-Leão. Com um CNPJ no Simples seriam cerca de ${B(cnpj)}, já com contador: ${B(eco)} a menos por mês. O INSS considerado é o do plano simplificado (11% do salário mínimo, sem aposentadoria por tempo de contribuição); pelo plano de 20% a conta é outra. Converse com a Assessoria e o contador antes de decidir.`};
}

// Modo Empresa, 1ª parte (revisão item 34, supabase/020). Estimativas para ela se organizar; quem apura e assina é o contador.
// RBT12 (Res. CGSN 140/2018, art. 22): no 1º mês de atividade, a receita do mês × 12; até o 12º, a média dos meses anteriores × 12;
// depois, a soma dos 12 meses anteriores. DAS = receita do mês × alíquota efetiva do Anexo III (Fator R de 28% ou mais, ou folha não informada: A3 acima) ou do Anexo V (Fator R abaixo de 28%: A5_DAS).
// Pró-labore do Fator R: 28% da receita do mês (mínimo de 1 salário mínimo), com INSS de 11% retido e IR pela tabela mensal.
// DAS e INSS do pró-labore vencem no dia 20 do mês seguinte (LC 123, art. 21, III); dia sem expediente: confirmar com o contador.
const SERVICO={'231':['4.08','Fisioterapia','040802','123019200'],'230':['4.08','Fonoaudiologia','040803','123019900'],'232':['4.08','Terapia ocupacional','040801','123019900'],'255':['4.16','Psicologia','041601','123019800'],
  '225':['4.01','Medicina','040101','123012200'],'226':['4.12','Odontologia','041201','123012300']}; // [item da LC 116/2003, nome, cTribNac e NBS 2.0 do Emissor Nacional (mesmos de ferramentas/nfse.py, Anexos I e B); o contador confere] // item da lista da LC 116/2003 para a nota fiscal
// hist (reunião o contador consultor 31/10, item 47): receita e folha mês a mês vindas do sistema da contabilidade; vale mais que o lançado no app.
// Com a folha, calcula o Fator R de verdade (folha 12 meses ÷ RBT12) e o pró-labore deste mês que mantém 28% (Anexo III).
function empresaMes(ats,mes,desde,hist){const pagos=ats.filter(x=>x.pago!==false&&x.data>=desde),H={};(hist||[]).forEach(x=>{H[x.mes]=x});
  const rec=k=>H[k]&&H[k].receita!=null?+H[k].receita:soma(pagos.filter(x=>x.data.startsWith(k)));
  const [a,m]=mes.split('-').map(Number),ini=desde.slice(0,7);if(mes<ini)return null;
  const ant=[],meses=[];for(let k=1;k<=12;k++){const x=dISO(new Date(a,m-1-k,1)).slice(0,7);if(x>=ini){ant.push(rec(x));meses.push(x)}}
  const R=rec(mes),rbt=!ant.length?R*12:ant.length<12?ant.reduce((s,v)=>s+v,0)/ant.length*12:ant.reduce((s,v)=>s+v,0);
  const P=R>0?Math.max(SM,Math.round(.28*R*100)/100):0,inss=Math.round(.11*Math.min(P,TETO)*100)/100,ir=P?carneLeao(P,inss).devido:0;
  const venc=dISO(new Date(a,m,20));
  const comFolha=meses.filter(x=>H[x]&&H[x].folha!=null),folha12=comFolha.reduce((t,x)=>t+ +H[x].folha,0),fr=comFolha.length&&rbt>0?folha12/(rbt*comFolha.length/12):null;
  // Item 16 (30/12/2026): Fator R abaixo de 28% = Anexo V (LC 123 art. 18 §5º-J a §5º-M). Antes o DAS saía sempre pela tabela do Anexo III e subestimava o imposto. Sem folha informada (fr null) segue o Anexo III, que é a premissa do pró-labore de 28% acima.
  const t27=a>=2027&&a<=2028,tab=fr!==null&&fr<.28?(t27?A5_DAS_2027:A5_DAS):(t27?A3_DAS_2027:A3),[,al,pd]=tab.find(f=>rbt<=f[0])||tab[tab.length-1],ef=rbt>0?Math.max(0,(rbt*al-pd)/rbt):tab[0][1];
  const folha11=meses.slice(0,11).reduce((t,x)=>t+(H[x]&&H[x].folha!=null?+H[x].folha:0),0),Pfr=comFolha.length>=11?Math.max(SM,Math.round((.28*rbt-folha11)*100)/100):null;
  return {R,rbt,ef,das:Math.round(R*ef*100)/100,venc,P,inss,ir,liquido:Math.round((P-inss-ir)*100)/100,primeiroAno:ant.length<12,
    anoTabela:ANO_TABELA,avisoAnoTabela:a!==ANO_TABELA?'Valores do salário mínimo e do teto de '+ANO_TABELA+': ainda não atualizados para '+a+'.':null,rbtFonte:meses.some(x=>H[x]&&H[x].receita!=null)?'contador':'app',fatorR:fr===null?null:Math.round(fr*1000)/1000,anexo:fr===null?null:fr>=.28?'III':'V',Pfr};
}
// Histórico do contador (item 47): cola a planilha do sistema da contabilidade: competência; receita; folha (pró-labore + salários + encargos)
function empHist(txt){const out={};for(const l of String(txt||'').split(/\r?\n/)){const m=l.match(/\b(\d{1,2})\/(\d{4})\b|\b(\d{4})-(\d{2})\b/);if(!m)continue;
    const mes=m[1]?`${m[2]}-${m[1].padStart(2,'0')}`:`${m[3]}-${m[4]}`,vs=(l.replace(m[0],'').match(/\d[\d.,]*\d|\d/g)||[]).map(v=>/,/.test(v)?+v.replace(/\./g,'').replace(',','.'):/^\d{1,3}(\.\d{3})+$/.test(v)?+v.replace(/\./g,''):+v);
    if(vs.length>=2)out[mes]={mes,receita:vs[0],folha:vs[1]}}
  return Object.values(out).sort((a,b)=>a.mes<b.mes?-1:1).slice(-36)}
// Linhas da nota fiscal do mês (uma por pagamento) e da DMED do ano (total por paciente e responsável), a partir do link_exportar
function notasMes(X,mes,ocup){const [cod,nome,trib,nbs]=SERVICO[ocup]||['4.08','Serviço de saúde','',''];
  return (X.atendimentos||[]).filter(x=>x.pago!==false&&x.data.startsWith(mes)).map(x=>({data:x.data,tomador:x.paciente,cpf:x.cpf_pagador||x.cpf,
    paciente_cpf:x.cpf,valor:x.valor,servico:cod,trib,nbs,descricao:`${nome}: atendimento de ${x.paciente} em ${x.data.split('-').reverse().join('/')}`}))}
function dmedAno(X,ano,desde){const t={};
  for(const x of (X.atendimentos||[]).filter(x=>x.pago!==false&&x.data.startsWith(String(ano))&&x.data>=desde)){
    const k=(x.cpf_pagador||x.cpf)+'|'+x.cpf;t[k]=t[k]||{responsavel_cpf:x.cpf_pagador||x.cpf,paciente:x.paciente,paciente_cpf:x.cpf,valor:0};t[k].valor+=+x.valor}
  return Object.values(t).sort((a,b)=>a.paciente.localeCompare(b.paciente))}

// Valor fora do padrão (ensaio 29/10, obs. 3): "aluguel 150" ou "15 mil" no lugar de 1.500. Mais de 4 vezes acima ou abaixo da mediana
// do que ela costuma lançar pede confirmação; sem histórico, só os extremos. Serve ao app e ao zap. norm = como comparar nomes.
const mediana=l=>{const v=l.filter(x=>x>0).sort((a,b)=>a-b),k=v.length>>1;return v.length?(v.length%2?v[k]:(v[k-1]+v[k])/2):null};
function foraAt(ats,nome,valor,norm=x=>String(x||'').toLowerCase()){const dela=ats.filter(x=>norm(x.paciente)===norm(nome)).map(x=>+x.valor),
    m=dela.length>=3?mediana(dela):ats.length>=3?mediana(ats.map(x=>+x.valor)):null;
  if(m&&(valor>m*4||valor<m/4))return {media:m,acima:valor>m,dela:dela.length>=3};
  return !m&&valor>=5000?{alto:'at'}:null}
const D_MIN={'P10.01.00002':300};  // aluguel abaixo de R$ 300 quase sempre é zero a menos
function foraDesp(ds,fixas,cod,valor){const m=mediana(ds.filter(x=>x.codigo===cod).map(x=>+(x.valor_pago||x.valor)).concat((fixas||[]).filter(x=>x.codigo===cod).map(x=>+x.valor)));
  if(m&&(valor>m*4||valor<m/4))return {media:m,acima:valor>m};
  return !m&&D_MIN[cod]&&valor<D_MIN[cod]?{baixo:true}:!m&&valor>=10000?{alto:'desp'}:null}

// Conferência antes de importar o lote no Carnê-Leão Web (o contador consultor, 09/11/2026: o cancelamento só vale em 10 dias).
// Confere o que a Receita recusa ou o que dá recibo errado: nome e CPF do beneficiário, CPF do pagador, valor, data do pagamento e forma (cartão = 1 recibo por parcela).
// r = {nome, cpf, cpfPagador, valor, data, formas:[...]}; mes = 'aaaa-mm' do fechamento; hoje = 'aaaa-mm-dd'. Devolve {ok, avisos:[], erros:[]}.
function confereRecibo(r,mes,hoje){
  const so=s=>String(s||'').replace(/\D/g,''), cpf=c=>{c=so(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;
    for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true};
  const erros=[],avisos=[];
  if(!String(r.nome||'').trim())erros.push('beneficiário sem nome');
  if(!cpf(r.cpf))erros.push('CPF do beneficiário inválido ou vazio');
  if(r.cpfPagador&&!cpf(r.cpfPagador))erros.push('CPF do pagador inválido');
  if(r.cpfPagador&&so(r.cpfPagador)!==so(r.cpf)){
    if(!String(r.nomePagador||'').trim())avisos.push('o pagador é outra pessoa e o nome dele não está no cadastro: confirme o nome antes de importar (primeiro o pagador, depois o beneficiário)');
    else avisos.push('o pagador é '+String(r.nomePagador).trim()+': no Carnê-Leão informe primeiro o pagador e depois habilite o beneficiário')}
  if(r.valorContratado>0&&r.valor>0&&Math.abs(r.valorContratado-r.valor)>0.005)avisos.push('valor pago ('+r.valor.toFixed(2).replace('.',',')+') diferente do combinado ('+Number(r.valorContratado).toFixed(2).replace('.',',')+'): confira desconto, pacote ou várias sessões');
  if(!(r.valor>0))erros.push('valor pago zerado ou negativo');
  if(!r.data||!String(r.data).startsWith(mes))erros.push('data do pagamento fora do mês do fechamento');
  else if(hoje&&r.data>hoje)erros.push('data do pagamento no futuro');
  if((()=>{const h=String(hoje||mes),ay=+h.slice(0,4),my=+String(mes).slice(0,4);return my<ay-1||(my===ay-1&&h.slice(5,7)>'02');})())erros.push('recibo de ano anterior: só dá para emitir até 28/02 do ano seguinte (manual Receita Saúde, perguntas 4 e 5)');
  else if(hoje&&mes<hoje.slice(0,7))avisos.push('mês anterior ao atual: se o Carnê-Leão desse mês já foi pago, retifique ou gere a guia complementar');
  if((r.formas||[]).some(f=>/cart[aã]o|cr[eé]dito/i.test(f||'')))avisos.push('cartão: confirme se foi parcelado (um recibo por parcela recebida)');
  return {ok:!erros.length,avisos,erros};
}

// K6 (09/11): conferência de UM mês com o Demonstrativo do Carnê-Leão Web. Ela digita o que o gov.br mostra; diferença acima de R$ 1 acende aviso.
function confereCL(ap,gov){const L=[['rec','Rendimentos: Trabalho não assalariado',ap.rec],['inss','Deduções: Previdência Oficial',ap.inss],['lc','Deduções: Livro Caixa',ap.usado],['devido','Imposto devido',ap.cl.devido]];
  return L.map(([k,nome,nosso])=>{const g=gov&&gov[k]!=null&&gov[k]!==''&&!isNaN(+gov[k])?+gov[k]:null;return {k,nome,nosso,gov:g,dif:g==null?null:Math.round((nosso-g)*100)/100,ok:g==null?null:Math.abs(nosso-g)<=1}})}

// Reembolso do plano ANUAL (decisão dele, 15/11/2026): cancelar é livre; perde-se só o desconto ("paga 10, leva 12").
// Nos 7 primeiros dias (CDC art. 49) devolve tudo. Depois: pago − meses usados × preço mensal CHEIO (nunca negativo).
function reembolsoAnual(o){const mensal=+o.valorMensal,pago=+o.valorPago!=null&&!isNaN(+o.valorPago)?+o.valorPago:mensal*10,dias=+o.diasDesdeContratacao;
  if(!(mensal>0)||!(dias>=0))return {erro:'dados insuficientes'};
  if(dias<=7)return {tipo:'arrependimento',pago:r2(pago),usado:0,devolver:r2(pago)};
  const meses=Math.min(12,Math.max(1,Math.ceil(dias/30))),usado=r2(meses*mensal);
  return {tipo:'cancelamento',pago:r2(pago),mesesUsados:meses,usado,devolver:r2(Math.max(0,pago-usado))}}
function r2(x){return Math.round(x*100)/100}
if(typeof module!=='undefined')module.exports={...(typeof module.exports==='object'?module.exports:{}),confereCL,reembolsoAnual};
