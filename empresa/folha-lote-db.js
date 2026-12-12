/* FOLHA EM LOTE com dados REAIS (21/11/2026): liga folha-lote.js ao banco pelo criaDados (pj-dados.js). Carregar DEPOIS de folha-lote.js.
   Regras: nunca rebaixa folha aprovada sem mudança de números; só grava como 'sombra'; aprovar chama pj_aprovar_folha (só o contador, com 2º fator, no servidor);
   o sistema não paga. As variáveis do mês (faltas, horas extras) o contador digita depois que a cliente responde; ficam só na tela até gravar a sombra. */
const empParaFolha=r=>({id:r.id,nome:r.nome,salario:+r.salario,divisor:220,dependentes:+r.dependentes||0,filhosSF:+r.filhos_sf||0,vtCusto:+r.vt_custo||0});
const ativoNaComp=(r,comp)=>{const ini=String(r.admissao||'0000').slice(0,7),fim=r.desligamento?String(r.desligamento).slice(0,7):'9999-99';return ini<=comp&&comp<=fim};
// Lê empresas, empregados e folhas já gravadas do mês. Devolve {carteira, folhas:{empregadoId:{id,status,resultado}}, empresaDe:{clienteId:empresaId}}
async function carregarCarteiraReal(DB,comp){
  const emps=(await DB.empresas()).filter(e=>e.situacao!=='cancelada'&&e.situacao!=='baixada');
  const carteira=[],folhas={},empresaDe={},foraDoLote=[];
  for(const e of emps){
    const lista=(await DB.empregadosFolha(e.id)).filter(r=>ativoNaComp(r,comp));
    // S-37: a folha em lote só guarda empregado (pj_folha_mes exige empregado). Pró-labore de sócio NÃO entra: a tela precisa dizer, nunca calar.
    let comProLabore=[];try{if(DB.socios)comProLabore=(await DB.socios(e.id)).filter(x=>+x.prolabore>0)}catch(_x){console.warn('sócios não lidos para o aviso de pró-labore:',_x&&_x.message)}
    if(comProLabore.length)foraDoLote.push({id:e.id,nome:e.razao_social||'Empresa sem nome',socios:comProLabore.map(x=>x.nome),soProLabore:!lista.length&&!(+e.num_empregados>0)});
    if(!lista.length&&!(+e.num_empregados>0))continue;   // empresa sem empregados não entra na fila
    // afastamentos: se a tabela ainda não existe ou falha, a folha segue sem avisos (não derruba o lote)
    let afast;try{const ev=DB.afastamentos?await DB.afastamentos(e.id):[];if(ev.length){afast={};for(const x of ev)(afast[x.empregado_id]=afast[x.empregado_id]||[]).push({tipo:x.tipo,inicio:x.inicio,fim:x.fim||x.inicio,acidenteTrabalho:!!x.acidente_trabalho,nascimento:x.nascimento||undefined})}}catch(_){afast=undefined}
    carteira.push({id:e.id,nome:e.razao_social||'Empresa sem nome',anterior:lista.map(empParaFolha),afastamentos:afast});empresaDe[e.id]=e.id;
    for(const f of await DB.folhasDoMes(e.id,comp))folhas[f.empregado_id]={id:f.id,status:f.status,resultado:f.resultado}}
  return {carteira,folhas,empresaDe,foraDoLote}}
// Texto de tela para o que o lote não cobre (pró-labore). Vazio quando não há nada a dizer.
function avisoForaDoLote(lista){if(!lista||!lista.length)return '';const so=lista.filter(x=>x.soProLabore),mist=lista.filter(x=>!x.soProLabore);
  return 'A folha em lote NÃO cobre pró-labore de sócio. '+(so.length?'Só com pró-labore (fora da fila): '+so.map(x=>x.nome).join(', ')+'. ':'')+(mist.length?'Com empregados e pró-labore (o pró-labore fica de fora): '+mist.map(x=>x.nome).join(', ')+'. ':'')+'Calcule e aprove o pró-labore à parte, pela folha da empresa.'}
// Aprovações vindas do banco: um cliente conta como aprovado se TODAS as folhas dos empregados estão 'aprovada' ou 'paga' e os números gravados batem com os calculados agora
function aprovacoesDoBanco(lote,folhas){
  const ap={};
  for(const c of lote.clientes){
    if(!c.folha.completa||!c.folha.itens.length)continue;
    const ok=c.folha.itens.every(i=>{const f=folhas[i.id];return i.pronto&&f&&(f.status==='aprovada'||f.status==='paga')&&f.resultado&&Math.abs((+f.resultado.liquido||0)-(i.folha.liquido||0))<0.005&&Math.abs((+f.resultado.fgts||0)-(i.folha.fgts||0))<0.005});
    if(ok)ap[c.id]={por:'banco',em:null,assinatura:c.assinatura}}
  return ap}
// Grava como sombra o que está pronto e ainda não existe igual no banco. Não toca em folha aprovada/paga com os mesmos números.
async function gravarSombras(DB,lote,folhas,versao){
  const r={gravadas:0,ignoradas:0,falhas:[]};
  for(const c of lote.clientes){if(!c.folha.completa)continue;
    for(const i of c.folha.itens){if(!i.pronto)continue;const f=folhas[i.id];
      const igual=f&&f.resultado&&Math.abs((+f.resultado.liquido||0)-(i.folha.liquido||0))<0.005&&Math.abs((+f.resultado.fgts||0)-(i.folha.fgts||0))<0.005;
      if(igual){r.ignoradas++;continue}
      try{await DB.guardarFolha(c.id,i.id,lote.comp,i.folha,versao||'folha.js','sombra');r.gravadas++}catch(e){r.falhas.push({cliente:c.nome,empregado:i.nome,motivo:String(e.message||e)})}}}
  return r}
// Aprova no banco todas as folhas do cliente (recarregue os ids antes: a gravação cria as linhas). Qualquer erro do servidor (sem 2º fator, sem permissão) volta para a tela.
// 21/11: o servidor diz "so o contador aprova a folha" tanto para quem não é contador quanto para quem não confirmou o 2º fator; a tela explica as duas coisas
function motivoAprovacao(e){const m=String((e&&e.message)||e||'');
  if(/so o contador aprova/i.test(m))return 'não foi aceito: confirme o 2º fator (código do app autenticador) e tente de novo; se já confirmou, esta conta não é de contador desta empresa';
  if(/segundo fator/i.test(m))return 'confirme o código do 2º fator e tente de novo';
  return m}
async function aprovarClienteNoBanco(DB,cliente,folhas){
  const r={aprovadas:0,falhas:[]};
  for(const i of cliente.folha.itens){const f=folhas[i.id];if(!f){r.falhas.push({empregado:i.nome,motivo:'folha ainda não gravada'});continue}
    if(f.status==='aprovada'||f.status==='paga'){r.aprovadas++;continue}
    try{await DB.aprovarFolha(f.id);r.aprovadas++}catch(e){r.falhas.push({empregado:i.nome,motivo:motivoAprovacao(e)})}}
  return r}
// S-37 (209): pró-labore de sócio em lote. Lista os sócios com pró-labore de cada empresa, calcula (calcula = calculaProLabore de folha.js, passada de fora) e cruza com o que já está gravado no mês.
// O cálculo é ESTIMATIVA (sem dependentes nem INSS de outro vínculo): o contador confere antes de aprovar.
async function carregarProLabores(DB,comp,calcula){
  const emps=(await DB.empresas()).filter(e=>e.situacao!=='cancelada'&&e.situacao!=='baixada'),out=[],ano=+String(comp).slice(0,4);
  for(const e of emps){let socios=[];try{socios=(await DB.socios(e.id)).filter(x=>+x.prolabore>0)}catch(_x){console.warn('sócios não lidos:',_x&&_x.message)}
    if(!socios.length)continue;let reg=[];try{reg=await DB.prolaboresDoMes(e.id,comp+'-01')}catch(_y){console.warn('pró-labore do mês não lido:',_y&&_y.message)}
    for(const s of socios){const calc=calcula({proLabore:+s.prolabore,dependentes:0},ano),r=reg.find(x=>x.socio_id===s.id)||null;
      out.push({empresaId:e.id,empresa:e.razao_social||'Empresa sem nome',socioId:s.id,socio:s.nome,calculo:calc&&calc.ok?{bruto:calc.bruto,inss:calc.inss,irrf:calc.irrf,liquido:calc.liquido}:null,registro:r})}}
  return out}
// Grava como sombra o que ainda não existe igual; nunca mexe em aprovado/pago.
async function gravarProLabores(DB,lista,comp,versao){const r={gravados:0,ignorados:0,falhas:[]};
  for(const x of lista){if(!x.calculo){r.falhas.push({socio:x.socio,motivo:'cálculo indisponível'});continue}
    if(x.registro&&['aprovada','paga'].includes(x.registro.status)){r.ignorados++;continue}
    const g=x.registro&&x.registro.resultado;if(g&&Math.abs((+g.liquido||0)-x.calculo.liquido)<0.005&&Math.abs((+g.bruto||0)-x.calculo.bruto)<0.005){r.ignorados++;continue}
    try{await DB.gravarProlabore(x.empresaId,x.socioId,comp+'-01',x.calculo,versao||'folha.js','sombra');r.gravados++}catch(e){r.falhas.push({socio:x.socio,motivo:String(e.message||e)})}}
  return r}
if(typeof module!=='undefined')module.exports={carregarProLabores,gravarProLabores,avisoForaDoLote,motivoAprovacao,carregarCarteiraReal,aprovacoesDoBanco,gravarSombras,aprovarClienteNoBanco,empParaFolha,ativoNaComp};
