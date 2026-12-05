// Plano de saúde descontado na folha (04/12/2026). O que está CONFERIDO em fonte oficial: o leiaute S-1.3 do eSocial traz o grupo planSaude (operadora, registro ANS, valor do titular, dependentes) no S-1210 e as naturezas de rubrica
// 9911 (assistência médica prestada pela empresa) e 1405 (assistência paga ao trabalhador); a tabela 03 não traz incidências (o empregador escolhe no S-1010).
// O QUE VEM DE FONTE SECUNDÁRIA (marcado a conferir): Súmula 342 do TST (desconto só com autorização prévia e por escrito do empregado) e o fato de o plano não reduzir a base do IRRF do mês (a dedução é na declaração anual, que o eSocial recebe).
// Esta peça só CALCULA e organiza: não gera nem transmite evento do eSocial. O contador confere as incidências antes de qualquer envio.
function cnpjValidoPS(v){const d=String(v||'').replace(/\D/g,'');if(d.length!==14||/^(\d)\1+$/.test(d))return false;const dv=(b,n)=>{let s=0,p=n;for(const x of b){s+=+x*p;p=p===2?9:p-1}const r=s%11;return r<2?0:11-r};return dv(d.slice(0,12),5)===+d[12]&&dv(d.slice(0,13),6)===+d[13]}
function cpfValidoPS(v){const d=String(v||'').replace(/\D/g,'');if(d.length!==11||/^(\d)\1+$/.test(d))return false;const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);const r=(s*10)%11;return r===10?0:r};return dv(9)===+d[9]&&dv(10)===+d[10]}
const dinPS=x=>Math.round((+x+(x<0?-1e-7:1e-7))*100)/100;
// ps: {operadora:{nome,cnpj,regANS}, autorizacao:{data:'AAAA-MM-DD',por}, titular:{mensalidade,coparticipacao}, dependentes:[{nome,cpf,mensalidade,coparticipacao}], custoEmpresa}
function planoSaudeFolha(ps,hoje){
  const erros=[],avisos=[];if(!ps)return {ok:true,linhas:[],total:0,custoEmpresa:0,avisos,esocial:null};
  const T=ps.titular||{},D=(ps.dependentes||[]).filter(d=>d&&(d.nome||d.cpf||+d.mensalidade||+d.coparticipacao));
  const val=x=>{const n=+x||0;return n};
  const campos=[['mensalidade do titular',T.mensalidade],['coparticipação do titular',T.coparticipacao],['custo da empresa',ps.custoEmpresa]].concat(D.flatMap((d,i)=>[['mensalidade do dependente '+(i+1),d.mensalidade],['coparticipação do dependente '+(i+1),d.coparticipacao]]));
  for(const [n,x] of campos)if(x!==undefined&&x!==''&&!(Number.isFinite(+x)&&+x>=0))erros.push('valor inválido em '+n);
  const tit=dinPS(val(T.mensalidade)),titC=dinPS(val(T.coparticipacao)),dep=dinPS(D.reduce((s,d)=>s+val(d.mensalidade),0)),depC=dinPS(D.reduce((s,d)=>s+val(d.coparticipacao),0)),total=dinPS(tit+titC+dep+depC);
  if(total<=0&&!(+ps.custoEmpresa>0))return {ok:erros.length===0,erros:erros.length?erros:undefined,linhas:[],total:0,custoEmpresa:0,avisos,esocial:null};
  if(total>0){const a=ps.autorizacao||{},h=hoje||new Date().toISOString().slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(a.data||'')))erros.push('Desconto de plano de saúde exige autorização prévia e por escrito do empregado (Súmula 342 do TST): informe a data da autorização assinada.');
    else if(a.data>h)erros.push('A data da autorização do plano de saúde está no futuro.')}
  D.forEach((d,i)=>{if(total>0&&!String(d.nome||'').trim())erros.push('dependente '+(i+1)+' sem nome');if(d.cpf&&!cpfValidoPS(d.cpf))erros.push('CPF inválido do dependente '+(i+1))});
  const o=ps.operadora||{};if(o.cnpj&&!cnpjValidoPS(o.cnpj))erros.push('CNPJ da operadora inválido');if(o.regANS&&!/^\d{6}$/.test(String(o.regANS).trim()))erros.push('O registro da operadora na ANS tem 6 dígitos');
  if(erros.length)return {ok:false,erros};
  if(total>0&&(!o.cnpj||!o.regANS))avisos.push('Para informar o plano ao eSocial (S-1210, grupo planSaude) faltam o CNPJ e o registro ANS da operadora.');
  if(total>0&&D.some(d=>!d.cpf))avisos.push('Há dependente sem CPF: o eSocial pede o CPF de cada dependente do plano.');
  avisos.push('Autorização escrita do empregado: o sistema guarda só a data informada; arquive o documento assinado (Súmula 342 do TST, a conferir).');
  avisos.push('O desconto do plano não reduz a base do INSS, do FGTS nem do IRRF do mês; os valores servem à declaração anual (S-1210). O contador confere as incidências no S-1010 antes de enviar.');
  const linhas=[];const add=(cod,desc,valor)=>{if(valor>0)linhas.push({cod,desc,valor,reduzBase:false})};
  add('PS1','Plano de saúde (titular)',tit);add('PS2','Coparticipação do plano (titular)',titC);add('PS3','Plano de saúde (dependentes)',dep);add('PS4','Coparticipação do plano (dependentes)',depC);
  const esocial=total>0?{planSaude:{cnpjOper:(o.cnpj||'').replace(/\D/g,''),regANS:String(o.regANS||'').trim(),vlrSaudeTit:dinPS(tit+titC),infoDepSau:D.filter(d=>+d.mensalidade>0||+d.coparticipacao>0).map(d=>({cpfDep:String(d.cpf||'').replace(/\D/g,''),vlrSaudeDep:dinPS(val(d.mensalidade)+val(d.coparticipacao))}))},nota:'Estrutura informativa, não transmitida: conferir nomes e regras no leiaute S-1.3 vigente.'}:null;
  return {ok:true,linhas,total,custoEmpresa:dinPS(val(ps.custoEmpresa)),avisos,esocial,rubricaEmpresa:'9911 (assistência médica prestada pela empresa), a conferir com o contador',rubricaDesconto:'desconto em folha com autorização'}}
if(typeof module!=='undefined')module.exports={planoSaudeFolha,cnpjValidoPS,cpfValidoPS};
