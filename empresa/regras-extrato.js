// Regras do extrato (04/12/2026): motor PURO que propõe um destino para cada linha do extrato a partir das regras da empresa (migração 138). Não lê nem grava nada: recebe linhas e regras e devolve propostas.
// REGRA DE OURO: a regra só PROPÕE. Nenhuma proposta baixa, lança ou concilia; todas saem com `confirmar:true` e `baixa:false`. Quem grava é o contador, ao confirmar (pj_confirmar_proposta_extrato).
// Espelha a lógica do banco (pj_regra_extrato_casa, pj_historico_chave): texto sem acento e em maiúsculas; condições de texto por "todas" ou "qualquer"; valor mínimo/máximo e sentido são restrições que sempre valem.
// Linha: {id, data, valor (+ entrada/crédito, - saída/débito), descricao}. Regra: {id, nome, prioridade (menor = primeiro), modo:'todas'|'qualquer', condicoes:[{op:'igual'|'contem'|'comeca', texto}],
//        valor_min, valor_max, sentido:'credito'|'debito'|null, conta_destino | divisao:[{conta, percentual}], ativa}.
(function(root){
'use strict';
const semAcento=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'');
const norm=s=>semAcento(s).toUpperCase().replace(/\s+/g,' ').trim();
// chave do histórico para a memória: sem datas (dd/mm) e números de 4+ dígitos, primeiros 30 caracteres; menos de 4 caracteres = sem chave
function chaveHistorico(s){const k=norm(s).replace(/\d{2}\/\d{2}|\d{4,}/g,'').replace(/\s+/g,' ').trim().slice(0,30).trim();return k.length>=4?k:null}
const c2=x=>Math.round((+x+Number.EPSILON)*100);
const brl=n=>(Math.round(n*100)/100).toFixed(2).replace('.',',');
const OPS={igual:'é igual a',contem:'contém',comeca:'começa com'};

// Confere a regra. Devolve a lista de problemas em português (vazia = regra boa). Os mesmos limites do banco.
function validaRegra(r){const e=[];if(!r||typeof r!=='object')return ['regra inválida'];
  const nome=String(r.nome||'').trim();if(nome.length<3||nome.length>80)e.push('o nome da regra precisa ter de 3 a 80 caracteres');
  const pr=r.prioridade==null?100:+r.prioridade;if(!Number.isInteger(pr)||pr<1||pr>9999)e.push('a prioridade vai de 1 a 9999');
  const modo=r.modo||'todas';if(modo!=='todas'&&modo!=='qualquer')e.push('as condições se combinam por "todas" ou "qualquer"');
  const cs=r.condicoes;if(!Array.isArray(cs)||cs.length<1||cs.length>10)e.push('a regra precisa de 1 a 10 condições de texto');
  else cs.forEach(c=>{const t=norm(c&&c.texto);if(!c||!OPS[c.op]||t.length<3||t.length>80)e.push('condição de texto inválida: escolha igual, contém ou começa com, e um texto de 3 a 80 caracteres')});
  const mn=r.valor_min==null||r.valor_min===''?null:+r.valor_min,mx=r.valor_max==null||r.valor_max===''?null:+r.valor_max;
  if((mn!=null&&!(mn>=0))||(mx!=null&&!(mx>=0))||(mn!=null&&mx!=null&&mx<mn))e.push('valor mínimo e máximo inválidos (o máximo não pode ser menor que o mínimo)');
  if(r.sentido!=null&&r.sentido!==''&&r.sentido!=='credito'&&r.sentido!=='debito')e.push('o sentido é crédito ou débito');
  const temConta=!!(r.conta_destino&&String(r.conta_destino).trim()),temDiv=Array.isArray(r.divisao)&&r.divisao.length>0;
  if(temConta===temDiv)e.push('informe uma conta de destino ou a divisão por percentual, não os dois');
  else if(temDiv){const d=r.divisao;if(d.length<2||d.length>10||d.some(x=>!x||!x.conta||!(+x.percentual>0)||Math.abs(Math.round(x.percentual*100)-x.percentual*100)>1e-6))e.push('a divisão precisa de 2 a 10 contas, cada uma com percentual maior que zero e até 2 casas');
    else{if(new Set(d.map(x=>x.conta)).size!==d.length)e.push('a divisão não pode repetir a conta');if(d.reduce((s,x)=>s+Math.round(x.percentual*100),0)!==10000)e.push('a divisão por percentual precisa somar 100%')}}
  return e}

const condOk=(c,d)=>{const t=norm(c.texto);return c.op==='igual'?d===t:c.op==='contem'?d.includes(t):c.op==='comeca'?d.startsWith(t):false};
// A regra casa com a linha? Devolve também os motivos (o "porquê") das condições que bateram.
function casaRegra(r,linha){const d=norm(linha.descricao),v=+linha.valor,motivos=[];
  if(r.sentido==='credito'&&!(v>0))return {casa:false,motivos};if(r.sentido==='debito'&&!(v<0))return {casa:false,motivos};
  const a=Math.abs(v);if(r.valor_min!=null&&r.valor_min!==''&&c2(a)<c2(r.valor_min))return {casa:false,motivos};if(r.valor_max!=null&&r.valor_max!==''&&c2(a)>c2(r.valor_max))return {casa:false,motivos};
  const cs=r.condicoes||[];if(!cs.length)return {casa:false,motivos};
  const bateu=cs.filter(c=>condOk(c,d));
  const casa=(r.modo==='qualquer')?bateu.length>0:bateu.length===cs.length;
  if(casa)bateu.forEach(c=>motivos.push('o histórico '+OPS[c.op]+' "'+String(c.texto).trim()+'"'));
  return {casa,motivos}}

// Divide o valor da linha pelos percentuais, em centavos exatos: o último destino absorve a diferença de arredondamento, então a soma é SEMPRE o valor da linha.
function dividir(valorAbs,divisao){const tot=c2(valorAbs);let usado=0;
  return divisao.map((x,i)=>{const cent=i===divisao.length-1?tot-usado:Math.round(tot*x.percentual/100);usado+=cent;return {conta:x.conta,percentual:x.percentual,valor:cent/100}})}

function explica(r,linha,motivos,nomeConta){const nc=c=>c+(nomeConta&&nomeConta[c]?' '+nomeConta[c]:'');
  const cond=(r.condicoes||[]).map(c=>'o histórico '+OPS[c.op]+' "'+String(c.texto).trim()+'"').join(r.modo==='qualquer'?' ou ':' e ');
  const ex=[];if(r.sentido==='credito')ex.push('é entrada (crédito)');if(r.sentido==='debito')ex.push('é saída (débito)');
  const mn=r.valor_min!=null&&r.valor_min!=='',mx=r.valor_max!=null&&r.valor_max!=='';
  if(mn&&mx)ex.push('valor de '+brl(r.valor_min)+' a '+brl(r.valor_max));else if(mn)ex.push('valor a partir de '+brl(r.valor_min));else if(mx)ex.push('valor até '+brl(r.valor_max));
  const dest=r.conta_destino?'lançar em '+nc(r.conta_destino):'dividir '+r.divisao.map(x=>x.percentual+'% em '+nc(x.conta)).join(' e ');
  return 'Regra "'+r.nome+'" (prioridade '+(r.prioridade==null?100:r.prioridade)+'): '+[cond].concat(ex).join('; ')+'. Proposta: '+dest+'. Só vale depois que você confirmar.'}

// aplicarRegras: para cada linha, a regra ATIVA e VÁLIDA de menor número de prioridade que casar (empate: a que vem primeiro na lista, que o banco ordena pela data de criação).
// Retorna {propostas:[{linha, regra:{id,nome,prioridade}, destinos:[{conta,percentual,valor}], explicacao, motivos, tambemCasaram:[nomes], origem:'regra', confirmar:true, baixa:false}], semRegra:[linha], regrasIgnoradas:[{regra, erros}]}
function aplicarRegras(linhas,regras,opts){opts=opts||{};const ign=[],boas=[];
  (regras||[]).forEach((r,i)=>{if(r&&r.ativa===false)return;const e=validaRegra(r);if(e.length)ign.push({regra:r,erros:e});else boas.push({r,i})});
  boas.sort((a,b)=>(a.r.prioridade==null?100:a.r.prioridade)-(b.r.prioridade==null?100:b.r.prioridade)||a.i-b.i);
  const propostas=[],semRegra=[];
  (linhas||[]).forEach(l=>{const v=+l.valor;if(!isFinite(v)||v===0){semRegra.push(l);return}
    let achou=null;const outras=[];
    for(const {r} of boas){const m=casaRegra(r,l);if(!m.casa)continue;if(!achou)achou={r,m};else outras.push(r.nome)}
    if(!achou){semRegra.push(l);return}
    const r=achou.r,destinos=r.divisao&&r.divisao.length?dividir(Math.abs(v),r.divisao):[{conta:r.conta_destino,percentual:100,valor:Math.abs(c2(v))/100}];
    propostas.push({linha:l,regra:{id:r.id,nome:r.nome,prioridade:r.prioridade==null?100:r.prioridade},destinos,explicacao:explica(r,l,achou.m.motivos,opts.nomeConta),motivos:achou.m.motivos,tambemCasaram:outras,origem:'regra',confirmar:true,baixa:false})});
  return {propostas,semRegra,regrasIgnoradas:ign}}

// Camadas (ordem do Xero, sem "previsão" com dados de outros clientes): 1) correspondência com nota ou lançamento já existente, 2) regra, 3) memória da PRÓPRIA empresa, 4) manual.
// entrada: {correspondencia, regra, memoria} (cada um, ou null). Devolve a origem que vale e a sugestão; nunca baixa.
const ROTULO_ORIGEM={regra:'Regra',correspondencia:'Correspondência',memoria:'Memória',manual:'Manual'};
function escolheOrigem(c){c=c||{};const o=c.correspondencia?'correspondencia':c.regra?'regra':c.memoria?'memoria':'manual';return {origem:o,rotulo:ROTULO_ORIGEM[o],sugestao:c[o]||null,confirmar:true,baixa:false}}

const api={norm,chaveHistorico,validaRegra,casaRegra,dividir,aplicarRegras,escolheOrigem,ROTULO_ORIGEM,OPS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.RegrasExtrato=api;
})(typeof window!=='undefined'?window:null);
