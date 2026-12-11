// Camada de dados da TRILHA DE AUDITORIA e da DISCREPÂNCIA DA CONCILIAÇÃO (migrações 140 e 141, 04/12/2026).
// Fala com as funções pj_consultar_auditoria, pj_historico_registro, pj_discrepancia_conciliacao e afins pelo cliente do Supabase (ou um simulado nos testes).
// Rascunho: as migrações só existem no PC até o "pode rodar" do dono; sem elas o banco responde "função não existe" e a tela mostra o aviso certo.
// A retenção da auditoria é só um PARÂMETRO (padrão: guardar sempre; prazo a definir com o advogado): nada aqui apaga auditoria.
(function(g){
// Mensagens do banco (sem acento) -> português simples. A MESMA lista está em projeto/matriz-2026-12-04/traducoes-auditoria.json, para entrar depois no tradutor geral.
const ERROS_AUDITORIA={
 'so o contador com permissao de fechar fecha o relatorio de conciliacao':'Só o contador com permissão de fechar pode fechar o relatório de conciliação.',
 'o mes deve ser o dia 1':'Escolha o mês (o sistema usa o dia 1).',
 'nao se fecha relatorio de mes futuro':'Não dá para fechar o relatório de um mês que ainda não começou.',
 'conta bancaria nao encontrada nesta empresa':'Conta bancária não encontrada nesta empresa.',
 'informe o saldo do banco no fim do mes (o extrato nao trouxe)':'Informe o saldo do banco no fim do mês: o extrato importado não trouxe esse valor.',
 'ha diferenca ou movimento pendente: explique na observacao (minimo 10 caracteres)':'Há diferença no saldo ou movimento pendente. Explique na observação (pelo menos 10 letras).',
 'o relatorio de conciliacao fechado nao se altera nem se apaga: feche uma nova versao':'O relatório fechado não se altera nem se apaga. Para corrigir, feche uma nova versão.',
 'periodo invalido':'Período inválido: a data final não pode ser antes da inicial.',
 'periodo muito longo (maximo de 3 anos)':'Período longo demais. Escolha no máximo 3 anos.',
 'sem acesso a auditoria desta empresa':'Você não tem acesso à auditoria desta empresa.',
 'so o admin define a retencao da auditoria':'Só o administrador define a retenção da auditoria.',
 'a retencao deve ser de 1 mes ou mais (ou vazia para guardar sempre)':'A retenção deve ser de 1 mês ou mais. Deixe vazio para guardar sempre.',
 'tipo de registro invalido':'Tipo de registro inválido.',
 'informe o numero ou o codigo do registro':'Informe o número ou o código do registro.',
 'o codigo do lancamento e um numero':'O código do lançamento é um número.',
 'o codigo do registro deve ser o identificador completo':'Informe o identificador completo do registro (o código longo, com traços).',
 'tipo de consulta invalido':'Tipo de consulta inválido.',
 'acao de consulta invalida':'Ação de consulta inválida.',
 'filtros grandes demais':'Filtros grandes demais.',
 'so a equipe ou o dono veem quem consultou a auditoria':'Só a equipe da Assessoria e o dono da empresa veem quem consultou a auditoria.',
 'o registro de consulta da auditoria nao se altera nem se apaga':'O registro de consultas da auditoria não se altera nem se apaga.',
 'informe o motivo (minimo 10 caracteres)':'Explique o motivo (pelo menos 10 letras).',
 'segundo fator necessario':'Confirme o segundo fator de segurança para continuar.'};
const traduzPadrao=e=>{if(typeof g.traduzErroPj==='function')return g.traduzErroPj(e);
  if(typeof require!=='undefined'){try{return require('./pj-dados.js').traduzErroPj(e)}catch(_){/* sem o tradutor geral: frase simples */}}
  return 'Não consegui concluir. Confira a internet e tente de novo.'};
const traduzErroAuditoria=(e,ctx,geral)=>{const s=String((e&&e.message)||e||'');
  if(/Could not find the function|PGRST202|does not exist|schema cache/i.test(s))return 'A trilha de auditoria ainda não está ligada no servidor (aguarda a liberação do dono).';
  const k=Object.keys(ERROS_AUDITORIA).find(x=>s.includes(x));if(k)return ERROS_AUDITORIA[k];return (geral||traduzPadrao)(e,ctx)};

// Nome simples de cada tipo de evento (o código fica no CSV). Evento novo sem nome aqui aparece com o código "limpo", nunca some.
const ROTULOS={empresa_cadastrada:'Empresa cadastrada',passo_concluido:'Passo concluído',folha_aprovada:'Folha aprovada',lancamento_estornado:'Lançamento estornado',
 documento_cancelado:'Nota cancelada',nota_registrada:'Nota registrada',conciliacao:'Conciliação feita',conciliacao_desfeita:'Conciliação desfeita',periodo_fechado:'Mês fechado no livro',
 transferencia_pareada:'Transferência entre contas pareada',contador_designado:'Contador designado',permissao_concedida:'Permissão concedida',permissao_revogada:'Permissão retirada',
 cadastro_alterado:'Cadastro da empresa alterado',permissao_migrada_130:'Permissões gravadas (migração de segurança)',auditor_designado:'Auditor designado',auditor_revogado:'Auditor retirado',documento_descartado:'Documento descartado',
 relatorio_conciliacao_fechado:'Relatório de conciliação fechado',retencao_auditoria_definida:'Retenção da auditoria definida',autonoma_ativada:'Conta de autônoma ativada'};
const rotuloEvento=a=>ROTULOS[a]||String(a||'').replace(/_/g,' ').replace(/^./,x=>x.toUpperCase());
const TIPOS_DISC={conciliacao_desfeita:'Conciliação desfeita',nota_cancelada:'Nota cancelada',lancamento_estornado:'Lançamento estornado',valor_alterado:'Valor do movimento mudou',
 data_alterada:'Data do movimento mudou',movimento_removido:'Movimento removido do extrato',valor_diferente:'Valor conciliado não bate'};
const rotuloDiscrepancia=t=>TIPOS_DISC[t]||rotuloEvento(t);
const CHAVES={motivo:'Motivo',valor:'Valor',user:'Pessoa',mes:'Mês',versao:'Versão',diferenca:'Diferença',pendentes:'Pendentes',meses:'Meses',numero:'Número',passo:'Passo',ate:'Até',funcao:'Função',funcoes:'Funções'};
// Resumo curto do detalhe, em frases: "Motivo: ...; Valor: 500". Passa por cima de objetos grandes e corta em 160 letras.
const resumoDetalhe=d=>{if(d==null)return '';if(typeof d!=='object')return String(d).slice(0,160);
  if(d.campos&&typeof d.campos==='object'&&Object.keys(d).length===1){const q=Object.keys(d.campos).map(k=>{const m=d.campos[k]||{};const f=x=>x==null?'(vazio)':(typeof x==='object'?JSON.stringify(x):String(x));return k.replace(/_/g,' ')+': '+f(m.antes)+' → '+f(m.depois)}).join('; ');return q.length>160?q.slice(0,157)+'...':q}   // 180: cadastro_alterado
  const p=[];for(const k of Object.keys(d)){const v=d[k];if(v==null)continue;const t=typeof v==='object'?JSON.stringify(v):String(v);p.push((CHAVES[k]||k.replace(/_/g,' '))+': '+t)}
  const s=p.join('; ');return s.length>160?s.slice(0,157)+'...':s};
const dataHoraBR=s=>{if(!s)return '';const d=new Date(s);if(isNaN(d))return String(s);
  try{return d.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',','')}catch(_){return d.toISOString().slice(0,16).replace('T',' ')}};
const dataBR=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'';
const reais=n=>(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});

// CSV para o Excel do contador: ponto e vírgula, BOM, CRLF; texto que começa como fórmula ganha apóstrofo (mesmo cuidado de exportar.js)
const _csvCell=typeof csvCell==='function'?csvCell:require('../csv-seguro.js').csvCell;   // navegador: csv-seguro.js; Node (testes): require
const csvCel=(v,sep)=>{const s=_csvCell(v);return /["\r\n]/.test(s)||s.indexOf(sep)>=0?'"'+s.replace(/"/g,'""')+'"':s};
const csv=(cab,linhas,sep)=>{sep=sep||';';return '﻿'+[cab].concat(linhas).map(r=>r.map(c=>csvCel(c,sep)).join(sep)).join('\r\n')+'\r\n'};
const csvAuditoria=(linhas,quem)=>csv(['Data e hora (Brasília)','Quem','Evento','Código do evento','Detalhe'],linhas.map(x=>[dataHoraBR(x.em),quem?quem(x.user_id):(x.user_id||''),rotuloEvento(x.acao),x.acao,resumoDetalhe(x.detalhe)]));
const csvDiscrepancia=(linhas,quem)=>csv(['O que mudou','Data do movimento','Valor na conciliação','Valor agora','Diferença','Quando','Quem','Motivo','Explicação'],
  linhas.map(x=>[rotuloDiscrepancia(x.tipo),dataBR(x.data_item),reais(x.valor_na_conciliacao),reais(x.valor_atual),reais(x.diferenca),dataHoraBR(x.ocorreu_em),x.por_usuario?(quem?quem(x.por_usuario):x.por_usuario):'não registrado',x.motivo||'',x.descricao||'']));

function criaAuditoriaDB(sb,opts){
  const geral=(opts&&opts.traduz)||null;
  const traduz=(e,ctx)=>traduzErroAuditoria(e,ctx,geral);
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  const ler=async f=>{try{return ck(await f())||[]}catch(e){const er=new Error(traduz(e,'ler'));er.tela=true;throw er}};
  let nomes=null;
  const lim=(n,pad,max)=>Math.min(Math.max(Math.round(+n)||pad,1),max);
  const filtro=f=>({p_de:f&&f.de||null,p_ate:f&&f.ate||null,p_usuario:f&&f.usuario||null,p_evento:f&&f.evento||null});
  const api={
    // Sonda: quem pode ver a trilha recebe a política de retenção; quem não pode, o erro "sem acesso". Falha de rede: null.
    async podeVer(emp){try{ck(await sb.rpc('pj_retencao_auditoria',{emp}));return true}catch(e){const s=String(e&&e.message||e);if(/sem acesso a auditoria/.test(s))return false;return null}},
    async meuId(){try{const r=await sb.auth.getSession();return r&&r.data&&r.data.session&&r.data.session.user&&r.data.session.user.id||null}catch(_){return null}},
    // Nomes legíveis da equipe (pj_equipe, migração 144). Se a função não existir ou a pessoa não puder ver a equipe, fica "Colega".
    async equipeNomes(emp){try{const d=ck(await sb.rpc('pj_equipe',{emp}))||[];const m={};d.forEach(x=>{if(x&&x.user_id&&x.tem_nome&&x.nome)m[x.user_id]=x.nome});nomes=m;return m}catch(_){nomes=null;return null}},
    quem:(u,eu)=>!u?'—':(eu&&u===eu)?'Você':(nomes&&nomes[u])||'Colega '+String(u).slice(0,8),
    // ---- auditoria
    async consultar(emp,f){f=f||{};const limite=lim(f.limite,150,500),des=Math.max(0,Math.round(+f.deslocamento)||0);
      return (await rpc('pj_consultar_auditoria',Object.assign({emp,p_limite:limite,p_deslocamento:des},filtro(f))))||[]},
    async eventos(emp){return (await rpc('pj_eventos_auditoria',{emp}))||[]},
    async historicoRegistro(emp,tabela,registro,f){f=f||{};return (await rpc('pj_historico_registro',{emp,p_tabela:tabela,p_registro:String(registro||'').trim(),p_limite:lim(f.limite,100,500),p_deslocamento:Math.max(0,Math.round(+f.deslocamento)||0)}))||[]},
    // Junta todas as páginas do filtro (até 5.000 linhas) para exportar. A 1ª página já fica registrada como consulta; a exportação é registrada à parte.
    async todas(emp,f,max){max=max||5000;const out=[];let des=0;for(;;){const p=await api.consultar(emp,Object.assign({},f,{limite:500,deslocamento:des}));out.push(...p);des+=p.length;if(!p.length||p.length<500||out.length>=max)break}
      const total=out.length?+out[0].total:0;return {linhas:out.slice(0,max),total,cortado:total>max}},
    registrarConsulta:(emp,tipo,acao,filtros,qtd)=>rpc('pj_registrar_consulta_auditoria',{emp,p_tipo:tipo,p_acao:acao,p_filtros:filtros||{},p_qtd:qtd==null?null:Math.round(+qtd)}),
    async consultas(emp,f){f=f||{};return (await rpc('pj_consultas_auditoria',{emp,p_limite:lim(f.limite,100,500),p_deslocamento:Math.max(0,Math.round(+f.deslocamento)||0)}))||[]},
    async retencao(emp){const r=(await rpc('pj_retencao_auditoria',{emp}))||[];return r[0]||{retencao_meses:null,politica:'guardar_sempre',nota:'Guardar sempre. Prazo de retenção a definir com o advogado.'}},
    definirRetencao:(emp,meses,motivo)=>rpc('pj_definir_retencao_auditoria',{emp,p_meses:meses==null||meses===''?null:Math.round(+meses),p_motivo:String(motivo||'')}),
    // ---- discrepância e relatórios de conciliação fechados
    async discrepancia(emp,de,ate){return (await rpc('pj_discrepancia_conciliacao',{emp,p_de:de,p_ate:ate}))||[]},
    async contasBancarias(emp){return ler(()=>sb.from('pj_conta_bancaria').select('id,apelido,conta_codigo,ativa').eq('empresa_id',emp).order('apelido'))},
    async relatorios(emp,conta){return (await rpc('pj_historico_relatorios_conciliacao',{emp,p_conta:conta||null}))||[]},
    fecharRelatorio:(emp,conta,mes,saldoBanco,obs)=>rpc('pj_fechar_relatorio_conciliacao',{emp,p_conta:conta,p_mes:mes,p_saldo_banco:saldoBanco==null||saldoBanco===''?null:+saldoBanco,p_observacao:obs?String(obs):null})};
  return api;}
g.criaAuditoriaDB=criaAuditoriaDB;g.traduzErroAuditoria=traduzErroAuditoria;g.AuditoriaUtil={ERROS_AUDITORIA,rotuloEvento,rotuloDiscrepancia,resumoDetalhe,dataHoraBR,dataBR,reais,csvAuditoria,csvDiscrepancia,csvCel};
if(typeof module!=='undefined')module.exports={criaAuditoriaDB,traduzErroAuditoria,ERROS_AUDITORIA,rotuloEvento,rotuloDiscrepancia,resumoDetalhe,dataHoraBR,csvAuditoria,csvDiscrepancia,csvCel};
})(typeof window!=='undefined'?window:globalThis);
