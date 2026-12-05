// Camada de dados do TEMPO POR CLIENTE (migração 132, 04/12/2026). Registro de minutos por tarefa e cliente, responsável da tarefa, estorno com motivo e resumos do mês.
// O tempo é dado INTERNO da Assessoria: o banco só deixa equipe ou contador designado ler e escrever (RLS); o dono do cliente nunca vê. A tela só abre se podeOperar() for verdadeiro.
(function(g){
const traduzPadrao=e=>{if(typeof g.traduzErroPj==='function')return g.traduzErroPj(e);
  if(typeof require!=='undefined'){try{return require('./pj-dados.js').traduzErroPj(e)}catch(_){/* sem o tradutor geral: cai na frase simples abaixo */}}
  return 'Não consegui concluir. Confira a internet e tente de novo.'};
const mesPrimeiro=m=>/^\d{4}-\d{2}$/.test(m)?m+'-01':m;
function criaTempoDB(sb,opts){
  const traduz=(opts&&opts.traduz)||traduzPadrao;
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  const ler=async f=>{try{return ck(await f())||[]}catch(e){const er=new Error(traduz(e,'ler'));er.tela=true;throw er}};
  const nulo='00000000-0000-0000-0000-000000000000';let nomes=null;
  return {
    // Sonda sem escrever nada: atribuir uma tarefa que não existe. Quem não é da equipe nem contador recebe "só a equipe"; quem é recebe "tarefa não encontrada". Outro erro (rede): null.
    async podeOperar(emp){try{ck(await sb.rpc('pj_atribuir_tarefa',{emp,p_tarefa:nulo,p_user:null}));return true}catch(e){const s=String(e&&e.message||e);if(/so a equipe ou o contador atribui tarefa/.test(s))return false;if(/tarefa nao encontrada/.test(s))return true;return null}},
    async meuId(){try{const r=await sb.auth.getSession();return r&&r.data&&r.data.session&&r.data.session.user&&r.data.session.user.id||null}catch(_){return null}},
    async tarefas(emp,mes){return ler(()=>sb.from('pj_tarefa').select('id,titulo,status,responsavel,data_meta').eq('empresa_id',emp).eq('competencia',mesPrimeiro(mes)).order('data_meta'))},
    // Nomes legíveis (migração 144, pj_equipe). Devolve {id: nome} ou null se a função ainda não existe no banco (aí a tela mostra só "Colega"). Guarda para quem()/nomeConhecido().
    async equipeNomes(emp){try{const d=ck(await sb.rpc('pj_equipe',{emp}))||[];const m={};d.forEach(x=>{if(x&&x.user_id&&x.tem_nome&&x.nome)m[x.user_id]=x.nome});nomes=m;return m}catch(_){nomes=null;return null}},
    nomeConhecido:u=>(nomes&&u&&nomes[u])||null,
    quem:(u,eu)=>!u?'—':(eu&&u===eu)?'Você':(nomes&&nomes[u])||'Colega',
    // quem pode ser responsável: contadores designados da empresa (a equipe entra pelo próprio id, no campo "Eu"). Aproveita para carregar os nomes da equipe.
    async designados(emp){await this.equipeNomes(emp);return ler(()=>sb.from('pj_contador').select('user_id').eq('empresa_id',emp))},
    atribuirTarefa:async(emp,tarefa,user)=>{await rpc('pj_atribuir_tarefa',{emp,p_tarefa:tarefa,p_user:user||null});return true},
    registrar:(emp,t)=>rpc('pj_registrar_tempo',{emp,p_tarefa:t.tarefa||null,p_minutos:Math.round(+t.minutos),p_data:t.data,p_descricao:t.descricao||null}),
    estornar:(emp,id,motivo)=>rpc('pj_estornar_tempo',{emp,p_id:id,p_motivo:String(motivo||'')}),
    registros:(emp,de,ate)=>ler(()=>sb.from('pj_tempo_registro').select('id,tarefa_id,user_id,data,minutos,descricao,estorna_id').eq('empresa_id',emp).gte('data',de).lte('data',ate).order('data',{ascending:false})),
    async resumoCliente(de,ate){return(await rpc('pj_tempo_resumo_cliente',{p_de:de,p_ate:ate}))||[]},
    async resumoColaborador(de,ate){return(await rpc('pj_tempo_resumo_colaborador',{p_de:de,p_ate:ate}))||[]}};}
// "1h30" a partir de minutos; usado nas telas e nos testes
const horasMin=m=>{m=Math.round(+m||0);const s=m<0?'-':'',a=Math.abs(m);return s+Math.floor(a/60)+'h'+String(a%60).padStart(2,'0')};
g.criaTempoDB=criaTempoDB;g.horasMin=horasMin;
if(typeof module!=='undefined')module.exports={criaTempoDB,horasMin};
})(typeof window!=='undefined'?window:globalThis);
