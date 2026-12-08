// Camada de dados da REVISÃO MENSAL GUIADA, de MEUS CLIENTES e de PERGUNTAR AO CLIENTE (migração 145, 04/12/2026).
// Só lê o livro: quem escreve é só o passo "feito" e a pergunta ao cliente (tabelas novas). Rascunho: a 145 só vale depois do "pode rodar"; antes, o banco diz "função não existe" e a tela mostra o aviso certo.
(function(g){
const ERROS_REVISAO={
 'so a equipe ou o contador faz a revisao do mes':'Só a equipe da Assessoria ou o contador da empresa faz a revisão do mês.',
 'so a equipe ou o contador marca a revisao':'Só a equipe da Assessoria ou o contador da empresa marca passos da revisão.',
 'so a equipe ou o contador desfaz a revisao':'Só a equipe da Assessoria ou o contador da empresa desfaz a marcação de um passo.',
 'revisao nao se apaga':'A marcação da revisão não se apaga: use "Desfazer".',
 'revisao so muda ao ser desfeita':'Passo marcado não muda: desfaça a marcação e marque de novo.',
 'passo da revisao inexistente':'Esse passo da revisão não existe.',
 'passo ja marcado como feito':'Esse passo já está marcado como feito.',
 'passo com pendencia: explique':'Este passo ainda tem pendência. Explique em pelo menos 10 letras por que está sendo marcado como feito.',
 'so a equipe ou o contador pergunta ao cliente':'Só a equipe da Assessoria ou o contador da empresa pode perguntar ao cliente.',
 'ligue a pergunta a um lancamento ou a uma nota':'Ligue a pergunta a um lançamento ou a uma nota, não aos dois.',
 'lancamento nao e desta empresa':'Esse lançamento não é desta empresa.',
 'nota nao e desta empresa':'Essa nota não é desta empresa.',
 'anexo nao e desta empresa':'Esse anexo não é desta empresa.',
 'escreva a pergunta':'Escreva a pergunta (pelo menos 5 letras).',
 'o prazo da pergunta nao pode estar no passado':'O prazo da pergunta não pode ser uma data que já passou.',
 'pergunta nao encontrada':'Pergunta não encontrada.',
 'pergunta ja resolvida nao se altera':'Essa pergunta já foi resolvida e não muda mais.',
 'escreva a resposta':'Escreva a resposta.',
 'pergunta nao se apaga':'Pergunta não se apaga.',
 'so a resposta ou a dispensa mudam a pergunta':'Uma pergunta aberta só muda com a resposta ou com a dispensa.',
 'informe o motivo (minimo 10 caracteres)':'Explique o motivo (pelo menos 10 caracteres).',
 'informe o mes':'Escolha o mês.',
 'segundo fator necessario':'Confirme o segundo fator de segurança para continuar.'};
const traduzErroRevisao=e=>{const s=String((e&&e.message)||e||'');const k=Object.keys(ERROS_REVISAO).find(x=>s.includes(x));if(k)return ERROS_REVISAO[k];
  if(/Could not find the function|does not exist|schema cache/i.test(s))return 'A revisão mensal ainda não está ligada no servidor.';return 'Não consegui concluir. Confira a internet e tente de novo.'};
const mesPrimeiro=m=>/^\d{4}-\d{2}$/.test(m)?m+'-01':m;
// Nome bonito dos status (a cor nunca é a única pista: sempre vai o texto)
const STATUS_TEXTO={ok:'Em ordem',atencao:'Atenção',pendente:'Pendente'};
const SEMAFORO_TEXTO={verde:'Tudo em dia',amarelo:'Atenção',vermelho:'Tem pendência'};
function criaRevisaoDB(sb,opts){
  const traduz=(opts&&opts.traduz)||traduzErroRevisao;
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduzErroRevisao(e)===('Não consegui concluir. Confira a internet e tente de novo.')?traduz(e):traduzErroRevisao(e));er.tela=true;throw er}};
  const ler=async f=>{try{return ck(await f())||[]}catch(e){const er=new Error(/Could not find|does not exist|schema cache/i.test(String(e&&e.message||e))?traduzErroRevisao(e):traduz(e,'ler'));er.tela=true;throw er}};
  return {
    async passos(emp,mes){return(await rpc('pj_revisao_mensal',{emp,p_mes:mesPrimeiro(mes)}))||[]},
    async clientes(mes){return(await rpc('pj_revisao_clientes',{p_mes:mesPrimeiro(mes)}))||[]},
    marcar:(emp,mes,codigo,obs)=>rpc('pj_revisao_marcar',{emp,p_mes:mesPrimeiro(mes),p_codigo:codigo,p_obs:obs||null}),
    desfazer:(emp,mes,codigo)=>rpc('pj_revisao_desfazer',{emp,p_mes:mesPrimeiro(mes),p_codigo:codigo}),
    perguntar:(emp,p)=>rpc('pj_perguntar_cliente',{emp,p_pergunta:String(p.pergunta||''),p_lancamento:p.lancamento||null,p_documento:p.nota||null,p_prazo:p.prazo||null,p_anexo:p.anexo||null}),
    responder:(id,resposta,anexo)=>rpc('pj_responder_pergunta',{p_id:id,p_resposta:String(resposta||''),p_anexo:anexo||null}),
    dispensar:(id,motivo)=>rpc('pj_dispensar_pergunta',{p_id:id,p_motivo:String(motivo||'')}),
    // RLS decide quem vê: o cliente só enxerga as perguntas da empresa dele
    perguntas:emp=>ler(()=>sb.from('pj_pergunta_cliente').select('id,lancamento_id,documento_fiscal_id,pergunta,prazo,status,resposta,respondida_em,dispensa_motivo,criada_em').eq('empresa_id',emp).order('criada_em',{ascending:false}))};}
// Mês anterior ao de hoje (a revisão costuma ser do mês que acabou de fechar), em YYYY-MM
const mesAnterior=hoje=>{const a=+hoje.slice(0,4),m=+hoje.slice(5,7)-1;return m<1?(a-1)+'-12':a+'-'+String(m).padStart(2,'0')};
g.criaRevisaoDB=criaRevisaoDB;g.traduzErroRevisao=traduzErroRevisao;g.mesAnteriorRevisao=mesAnterior;g.REVISAO_STATUS_TEXTO=STATUS_TEXTO;g.REVISAO_SEMAFORO_TEXTO=SEMAFORO_TEXTO;
if(typeof module!=='undefined')module.exports={criaRevisaoDB,traduzErroRevisao,mesAnterior,ERROS_REVISAO,STATUS_TEXTO,SEMAFORO_TEXTO};
})(typeof window!=='undefined'?window:globalThis);
