// Camada de dados do FECHAMENTO POR ÁREA e das EXCEÇÕES AO FECHAMENTO (migração 139, 04/12/2026). Fala com as funções pj_fechar_area, pj_reabrir_area, pj_fechamento_status,
// pj_fechamento_quadro, pj_registrar_tentativa_recusada e pj_relatorio_excecoes pelo cliente do Supabase (ou um simulado nos testes).
// Rascunho: a migração 139 só existe no PC até o "pode rodar" do dono; sem ela o banco responde "função não existe" e a tela mostra o aviso certo.
(function(g){
const AREAS=['receber','pagar','folha','conciliacao','livro'];
const ROTULO={receber:'Receber (notas emitidas)',pagar:'Pagar (despesas)',folha:'Folha',conciliacao:'Conciliação do extrato',livro:'Livro contábil'};
const AJUDA={receber:'Notas emitidas e recebimentos do mês.',pagar:'Contas a pagar e despesas do mês.',folha:'Folha de pagamento do mês.',conciliacao:'Movimentos do extrato do banco do mês.',livro:'Lançamentos e selo do mês. Só fecha com as outras quatro fechadas.'};
const ERROS={ // trecho sem acento do erro do banco -> frase em português (o mesmo conteúdo de projeto/matriz-2026-12-04/traducoes-fechamento-area.json)
 'mes fechado na area':'Este mês está fechado nesta área. Reabra a área com um motivo (pelo menos 10 letras) para poder alterar.',
 'feche antes as areas':'Falta fechar antes outras áreas deste mês. O cadeado mostra quais.',
 'area ja fechada neste mes':'Esta área já está fechada neste mês.',
 'a area nao esta fechada neste mes':'Esta área não está fechada neste mês.',
 'area invalida':'Área inválida. Use: receber, pagar, folha, conciliação ou livro.',
 'so o contador fecha a area':'Só o contador designado fecha uma área.',
 'so o contador reabre a area':'Só o contador designado reabre uma área.',
 'so quem tem a funcao de fechar o mes fecha a area':'Você não tem a função de fechar o mês nesta empresa.',
 'so quem tem a funcao de fechar o mes reabre a area':'Você não tem a função de fechar o mês nesta empresa, então não reabre.',
 'informe o motivo da reabertura da area':'Explique o motivo da reabertura (pelo menos 10 letras).',
 'a area so fecha depois que o mes terminar':'O mês ainda não terminou. Para fechar antes do fim, explique o motivo (pelo menos 10 letras).',
 'o fechamento por area e imutavel':'O fechamento de uma área não se apaga nem se edita: só se reabre, com motivo.',
 'o registro de excecoes ao fechamento nao se altera':'O registro de exceções ao fechamento não se altera nem se apaga.',
 'registro de tentativa invalido':'Não foi possível registrar a tentativa: dados inválidos.',
 'intervalo invalido: no maximo 36 meses':'Escolha um intervalo de até 36 meses.'};
const semAcento=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'');
const traduzPadrao=e=>{if(typeof g.traduzErroPj==='function')return g.traduzErroPj(e);
  if(typeof require!=='undefined'){try{return require('./pj-dados.js').traduzErroPj(e)}catch(_){/* sem o tradutor geral: cai na frase simples abaixo */}}
  return 'Não consegui concluir. Confira a internet e tente de novo.'};
function traduzErroFechamento(e,fallback){const s=String((e&&e.message)||e||'');
  const falta=s.match(/feche antes as areas:\s*(.+)$/);
  if(falta)return 'Falta fechar antes: '+falta[1].split(',').map(x=>ROTULO[x.trim()]||x.trim()).join(', ')+'.';
  const k=Object.keys(ERROS).find(x=>s.includes(x));if(k)return ERROS[k];
  if(/Could not find the function|does not exist/i.test(s))return 'O fechamento por área ainda não está ligado no servidor.';
  return (fallback||traduzPadrao)(e)}
// "mes fechado na area pagar (despesas): reabra a area com motivo para alterar (2026-01)" -> {area:'pagar',competencia:'2026-01-01'}; outro erro -> null
function tentativaDoErro(e){const s=semAcento((e&&e.message)||e||'');const m=s.match(/mes fechado na area ([a-z]+)[^()]*(?:\([^)]*\))?:.*\((\d{4}-\d{2})\)\s*$/);
  if(!m||!AREAS.includes(m[1]))return null;return {area:m[1],competencia:m[2]+'-01'}}
const mesPrimeiro=m=>/^\d{4}-\d{2}$/.test(m)?m+'-01':m;
function criaFechamentoDB(sb,opts){
  const traduz=(opts&&opts.traduz)||traduzErroFechamento;
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduzErroFechamento(e,traduz));er.tela=true;throw er}};
  return {
    status:async(emp,mes)=>(await rpc('pj_fechamento_status',{emp,p_periodo:mesPrimeiro(mes)}))||[],
    quadro:async(emp,de,ate)=>(await rpc('pj_fechamento_quadro',{emp,p_de:mesPrimeiro(de),p_ate:mesPrimeiro(ate)}))||[],
    fechar:async(emp,mes,area,motivo)=>{await rpc('pj_fechar_area',{emp,p_periodo:mesPrimeiro(mes),p_area:area,p_motivo:motivo?String(motivo):null});return true},
    // 195: fechar antes do fim do mês exige a confirmação de uma SEGUNDA pessoa (pedido de uma, confirmação de outra, vale 48 h e uma vez só)
    pedirAntecipado:async(emp,mes,area,motivo)=>await rpc('pj_solicitar_fechamento_antecipado',{emp,p_periodo:mesPrimeiro(mes),p_area:area,p_motivo:String(motivo||'')}),
    confirmarAntecipado:async pedido=>{await rpc('pj_confirmar_fechamento_antecipado',{p_pedido:pedido});return true},
    pedidosAntecipado:async(emp,mes)=>{const r=await sb.from('pj_fechamento_antecipado').select('id,area,motivo,solicitado_por,solicitado_em,confirmado_em,usado_em').eq('empresa_id',emp).eq('periodo',mesPrimeiro(mes)).order('id',{ascending:false}).limit(20);if(r&&r.error)throw new Error(r.error.message);return r&&r.data||[]},
    reabrir:async(emp,mes,area,motivo)=>(await rpc('pj_reabrir_area',{emp,p_periodo:mesPrimeiro(mes),p_area:area,p_motivo:String(motivo||'')}))||[],
    relatorioExcecoes:async(emp,de,ate)=>(await rpc('pj_relatorio_excecoes',{emp,p_de:de,p_ate:ate}))||[],
    registrarTentativa:async(emp,t)=>!!(await rpc('pj_registrar_tentativa_recusada',{emp,p_area:t.area,p_competencia:mesPrimeiro(t.competencia),p_tabela:t.tabela,p_operacao:t.operacao})),
    // Para as outras telas: quando o banco recusa por mês fechado, chame isto com o erro CRU; ele guarda a tentativa (só tabela, operação, área e mês) e devolve true. Nunca lança.
    async registrarSeRecusada(emp,erro,tabela,operacao){const t=tentativaDoErro(erro);if(!t)return false;try{return await this.registrarTentativa(emp,{area:t.area,competencia:t.competencia,tabela,operacao})}catch(_){return false}}};}
g.criaFechamentoDB=criaFechamentoDB;g.traduzErroFechamento=traduzErroFechamento;g.tentativaDoErro=tentativaDoErro;g.FECHAMENTO_AREAS={AREAS,ROTULO,AJUDA};
if(typeof module!=='undefined')module.exports={criaFechamentoDB,traduzErroFechamento,tentativaDoErro,AREAS,ROTULO,AJUDA,ERROS};
})(typeof window!=='undefined'?window:globalThis);
