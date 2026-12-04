// Camada de dados dos LANÇAMENTOS RECORRENTES (migração 142, 04/12/2026) + cálculo puro das datas das ocorrências.
// Espelha o SQL (pj_recorrente_data e pj_recorrente_ocorre): o app mostra "as próximas datas" e o banco decide de verdade. Nada aqui lança: quem lança é pj_lancar, dentro do banco.
(function(g){
const ERROS_RECORRENTE={
 'so o contador cria lancamento recorrente':'Só o contador da empresa cria lançamento recorrente.',
 'so o contador muda o lancamento recorrente':'Só o contador da empresa pausa ou encerra lançamento recorrente.',
 'so o contador gera lancamentos recorrentes':'Só o contador da empresa gera os lançamentos recorrentes.',
 'so o contador confirma lancamento recorrente':'Só o contador da empresa confirma lançamento recorrente.',
 'so o contador pula lancamento recorrente':'Só o contador da empresa pula uma ocorrência.',
 'so o contador usa lancamento recorrente':'Só o contador da empresa usa o modelo.',
 'o modelo precisa de pelo menos duas partidas':'O modelo precisa de pelo menos duas partidas: uma de débito e uma de crédito.',
 'toda partida do modelo precisa de conta':'Toda partida do modelo precisa de uma conta.',
 'cada partida do modelo tem debito OU credito':'Cada partida tem valor de débito ou de crédito, nunca os dois nem nenhum.',
 'as partidas do modelo estao desequilibradas':'O débito precisa ser igual ao crédito.',
 'e sintetica (tem contas filhas)':'Essa conta tem contas filhas: escolha uma delas.',
 'nao existe ou esta desativada no plano da empresa':'Uma das contas não existe ou está desativada no plano de contas da empresa.',
 'lancamento nao encontrado nesta empresa':'Lançamento não encontrado nesta empresa.',
 'um estorno nao serve de modelo recorrente':'Um estorno não serve de modelo: escolha o lançamento original.',
 'recorrente nao encontrado nesta empresa':'Modelo recorrente não encontrado nesta empresa.',
 'modelo encerrado nao reabre':'Modelo encerrado não reabre: crie um novo.',
 'o modelo recorrente nao se edita':'O modelo não se edita: encerre e crie outro.',
 'ocorrencia nao encontrada nesta empresa':'Ocorrência não encontrada nesta empresa.',
 'ocorrencia ja encerrada':'Essa ocorrência já foi resolvida.',
 'a data do lancamento precisa ficar dentro da competencia':'A data precisa ficar dentro do mês da ocorrência.',
 'periodo fechado':'Esse mês está fechado. Reabra o mês (com motivo) antes de lançar, ou pule a ocorrência.',
 'informe o motivo (minimo 10 caracteres)':'Explique o motivo (pelo menos 10 letras).',
 'o modelo esta pausado ou encerrado':'O modelo está pausado ou encerrado.',
 'este modelo e ':'Esse modelo não é manual: use a confirmação da ocorrência.',
 'ja existe ocorrencia deste modelo nesta competencia':'Já existe uma ocorrência deste modelo nesse mês.',
 'informe a data do lancamento':'Informe a data do lançamento (não pode ser antes do início do modelo).',
 'segundo fator necessario':'Confirme o segundo fator de segurança para continuar.'};
const traduzErroRecorrente=e=>{const s=String((e&&e.message)||e||'');const k=Object.keys(ERROS_RECORRENTE).find(x=>s.includes(x));if(k)return ERROS_RECORRENTE[k];
  if(/Could not find the function|does not exist/i.test(s))return 'O módulo de lançamentos recorrentes ainda não está ligado no servidor.';return 'Não consegui concluir. Confira a internet e tente de novo.'};
const mesPrimeiro=m=>/^\d{4}-\d{2}$/.test(m)?m+'-01':m;

// ===== cálculo puro (datas em texto AAAA-MM-DD, sem fuso)
const pad=n=>String(n).padStart(2,'0');
const ultimoDia=(a,m)=>new Date(Date.UTC(a,m,0)).getUTCDate();
const iso=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
const dd=s=>new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)));
const somaDias=(s,n)=>{const d=dd(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const fimSemana=s=>{const w=dd(s).getUTCDay();return w===0||w===6};
// dia útil como pj_dia_util (102): pula sábado, domingo e feriados; no máximo 15 passos
function diaUtil(s,sentido,feriados){const f=new Set(feriados||[]),p=sentido==='util_anterior'?-1:1;let d=s,n=0;while((fimSemana(d)||f.has(d))&&n<15){d=somaDias(d,p);n++}return d}
// data prevista na competência: dia maior que o do mês vale o último; dia útil sem sair do mês (próximo útil; se sair, o anterior)
function dataDaCompetencia(comp,dia,util,feriados){const a=+comp.slice(0,4),m=+comp.slice(5,7),d=a+'-'+pad(m)+'-'+pad(Math.min(dia,ultimoDia(a,m)));
  if(!util)return d;let x=diaUtil(d,'proximo_util',feriados);if(x.slice(0,7)!==d.slice(0,7))x=diaUtil(d,'util_anterior',feriados);return x}
const PASSO={mensal:1,trimestral:3,anual:12};
// a competência (AAAA-MM) é ocorrência deste modelo? devolve {competencia,data,ordem} ou null
function ocorrenciaDoMes(mod,mes,feriados){const m=mes.slice(0,7),m0=mod.inicio.slice(0,7),passo=PASSO[mod.periodicidade];if(!passo)return null;
  const meses=(+m.slice(0,4)-+m0.slice(0,4))*12+(+m.slice(5,7)-+m0.slice(5,7));if(meses<0||meses%passo!==0)return null;
  const k0=dataDaCompetencia(m0+'-01',mod.dia,!!mod.dia_util,feriados)<mod.inicio?1:0,ordem=meses/passo+1-k0;if(ordem<1)return null;
  if(mod.fim_ocorrencias!=null&&ordem>mod.fim_ocorrencias)return null;
  const data=dataDaCompetencia(m+'-01',mod.dia,!!mod.dia_util,feriados);if(mod.fim_data&&data>mod.fim_data)return null;
  return {competencia:m+'-01',data,ordem}}
// ocorrências entre dois meses (inclusive), em ordem; limite de segurança de 600 meses
function calculaOcorrencias(mod,de,ate,feriados){const out=[];let a=+de.slice(0,4),m=+de.slice(5,7);const fa=+ate.slice(0,4),fm=+ate.slice(5,7);let n=0;
  while((a<fa||(a===fa&&m<=fm))&&n++<600){const o=ocorrenciaDoMes(mod,a+'-'+pad(m),feriados);if(o)out.push(o);m++;if(m>12){m=1;a++}}return out}
const MODOS={agendado:'Lança sozinho na data',lembrete:'Avisa e espera você confirmar',manual:'Só quando você usar'};
const PERIODOS={mensal:'Todo mês',trimestral:'A cada 3 meses',anual:'Uma vez por ano'};
const SITUACAO_OC={gerada:'Lançada sozinha',lembrete:'Aguardando confirmação',confirmada:'Confirmada e lançada',falhou:'Não saiu: precisa de você',pulada:'Pulada',mes_fechado:'Mês fechado: nada foi lançado'};

function criaRecorrentesDB(sb,opts){
  const traduz=e=>{const m=traduzErroRecorrente(e);return /^Não consegui concluir/.test(m)&&opts&&opts.traduz?opts.traduz(e):m};   // as mensagens daqui primeiro; o resto vai para o tradutor geral do livro
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  const ler=async f=>{try{return ck(await f())||[]}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  const corpo=m=>({p_nome:m.nome,p_periodicidade:m.periodicidade,p_dia:+m.dia,p_dia_util:!!m.diaUtil,p_inicio:m.inicio,p_fim_data:m.fimData||null,p_fim_ocorrencias:m.fimOcorrencias?+m.fimOcorrencias:null,p_antecedencia:+m.antecedencia||0,p_modo:m.modo});
  return {
    criar:(emp,m)=>rpc('pj_criar_recorrente',Object.assign({emp,p_historico:m.historico,p_partidas:m.partidas},corpo(m))),
    criarDeLancamento:(emp,lanc,m)=>rpc('pj_recorrente_de_lancamento',Object.assign({emp,p_lancamento:+lanc},corpo(m))),
    pausar:async(emp,id)=>{await rpc('pj_recorrente_situacao',{emp,p_id:id,p_status:'pausado',p_motivo:null});return true},
    retomar:async(emp,id)=>{await rpc('pj_recorrente_situacao',{emp,p_id:id,p_status:'ativo',p_motivo:null});return true},
    encerrar:async(emp,id,motivo)=>{await rpc('pj_recorrente_situacao',{emp,p_id:id,p_status:'encerrado',p_motivo:String(motivo||'')});return true},
    gerar:(emp,mes,hoje,id)=>rpc('pj_gerar_recorrentes',{emp,p_mes:mesPrimeiro(mes),p_hoje:hoje||new Date().toISOString().slice(0,10),p_recorrente:id||null}),
    confirmar:(emp,oc,data,partidas)=>rpc('pj_confirmar_recorrente',{emp,p_ocorrencia:oc,p_data:data||null,p_partidas:partidas||null}),
    pular:async(emp,oc,motivo)=>{await rpc('pj_pular_recorrente',{emp,p_ocorrencia:oc,p_motivo:String(motivo||'')});return true},
    usarManual:(emp,id,data,partidas)=>rpc('pj_usar_recorrente_manual',{emp,p_id:id,p_data:data,p_partidas:partidas||null}),
    async pendentes(emp,hoje){return(await rpc('pj_recorrentes_pendentes',{emp,p_hoje:hoje||new Date().toISOString().slice(0,10)}))||[]},
    modelos:emp=>ler(()=>sb.from('pj_recorrente').select('id,nome,historico,partidas,periodicidade,dia,dia_util,inicio,fim_data,fim_ocorrencias,antecedencia_dias,modo,status,encerrado_motivo,criado_em').eq('empresa_id',emp).order('criado_em',{ascending:false})),
    ocorrencias:(emp,id)=>ler(()=>{let q=sb.from('pj_recorrente_ocorrencia').select('id,recorrente_id,competencia,data_prevista,status,lancamento_id,motivo').eq('empresa_id',emp);if(id)q=q.eq('recorrente_id',id);return q.order('competencia',{ascending:false})}),
    feriados:()=>ler(()=>sb.from('pj_feriado').select('data'))};
}
g.criaRecorrentesDB=criaRecorrentesDB;g.RecorrentesCalc={dataDaCompetencia,ocorrenciaDoMes,calculaOcorrencias,diaUtil,MODOS,PERIODOS,SITUACAO_OC};g.traduzErroRecorrente=traduzErroRecorrente;g.ERROS_RECORRENTE=ERROS_RECORRENTE;
if(typeof module!=='undefined')module.exports={criaRecorrentesDB,traduzErroRecorrente,ERROS_RECORRENTE,dataDaCompetencia,ocorrenciaDoMes,calculaOcorrencias,diaUtil,MODOS,PERIODOS,SITUACAO_OC};
})(typeof window!=='undefined'?window:globalThis);
