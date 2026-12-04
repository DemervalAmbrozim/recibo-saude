// Camada de dados dos HONORÁRIOS no banco (migração 131, 04/12/2026). Fala com as funções pj_*honorario* pelo cliente do Supabase (ou um simulado nos testes).
// Rascunho: a migração 131 só existe no PC até o "pode rodar" do dono; sem ela o banco responde "função não existe" e a tela mostra o aviso certo.
const ERROS_HONORARIO={
 'so a equipe ou o contador cria contrato de honorario':'Só a equipe da Assessoria ou o contador cria contrato de honorário.',
 'ja existe contrato de honorario ativo':'Esta empresa já tem contrato de honorário ativo: reajuste ou encerre o atual.',
 'contrato nao encontrado ou ja encerrado':'Contrato não encontrado ou já encerrado.',
 'ja existe parcela gerada a partir desse mes':'Já existe parcela gerada a partir desse mês: cancele-a antes de reajustar.',
 'o reajuste precisa comecar depois do inicio':'O reajuste precisa começar depois do início do contrato.',
 'parcela nao encontrada nesta empresa':'Parcela não encontrada nesta empresa.',
 'parcela cancelada nao recebe baixa':'Parcela cancelada não recebe baixa.',
 'parcela ja recebida':'Esta parcela já foi recebida. Para corrigir, estorne o recebimento com motivo.',
 'o valor da baixa deve ser igual':'O valor da baixa deve ser igual ao da parcela (baixa parcial ainda não existe).',
 'o recebimento nao pode ser antes da competencia':'O recebimento não pode ser antes da competência.',
 'informe a conta de banco do recebimento':'Informe a conta de banco do recebimento.',
 'recebimento ja estornado':'Este recebimento já foi estornado.',
 'recebimento nao encontrado nesta empresa':'Recebimento não encontrado nesta empresa.',
 'parcela com recebimento ativo e imutavel':'Parcela com recebimento ativo não muda: estorne o recebimento antes.',
 'parcela ja cancelada':'Parcela já cancelada.',
 'informe o motivo (minimo 10 caracteres)':'Explique o motivo (pelo menos 10 caracteres).',
 'registro de honorario nao se apaga':'Registro de honorário não se apaga: cancele, encerre ou estorne com motivo.',
 'nao aceita lancamento nessa data':'O livro do escritório já está fechado nessa data.',
 'segundo fator necessario':'Confirme o segundo fator de segurança para continuar.'};
const traduzErroHonorario=e=>{const s=String((e&&e.message)||e||'');const k=Object.keys(ERROS_HONORARIO).find(x=>s.includes(x));if(k)return ERROS_HONORARIO[k];
  if(/Could not find the function|does not exist/i.test(s))return 'O módulo de honorários ainda não está ligado no servidor.';return 'Não consegui concluir. Confira a internet e tente de novo.'};
const mesPrimeiro=m=>/^\d{4}-\d{2}$/.test(m)?m+'-01':m;
function criaHonorariosDB(sb,opts){
  const traduz=(opts&&opts.traduz)||traduzErroHonorario; // na tela do livro usa o tradutor geral (traduzErroPj); sozinho, o próprio

  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  return {
    criarContrato:(emp,c)=>rpc('pj_criar_honorario_contrato',{emp,p_descricao:c.descricao,p_valor:+c.valorMensal,p_dia_vencimento:+c.diaVencimento,p_inicio:mesPrimeiro(c.inicio),p_escritorio:c.escritorioEmpresaId||null}),
    encerrarContrato:async(emp,id,fim,motivo)=>{await rpc('pj_encerrar_honorario_contrato',{emp,p_id:id,p_fim:fim,p_motivo:String(motivo||'')});return true},
    reajustar:(emp,contrato,novoValor,aPartir,motivo)=>rpc('pj_reajustar_honorario',{emp,p_contrato:contrato,p_novo_valor:+novoValor,p_a_partir:mesPrimeiro(aPartir),p_motivo:String(motivo||'')}),
    gerarParcelas:(emp,mes)=>rpc('pj_gerar_parcelas_honorario',{emp,p_mes:mesPrimeiro(mes)}),
    baixar:(emp,parcela,b)=>rpc('pj_baixar_honorario',{emp,p_parcela:parcela,p_data:b.data,p_valor:+b.valor,p_forma:b.forma,p_conta_banco:b.contaBanco||null}),
    estornarRecebimento:async(emp,recebimento,data,motivo)=>{await rpc('pj_estornar_recebimento_honorario',{emp,p_recebimento:recebimento,p_data:data,p_motivo:String(motivo||'')});return true},
    cancelarParcela:async(emp,parcela,data,motivo)=>{await rpc('pj_cancelar_parcela_honorario',{emp,p_parcela:parcela,p_data:data,p_motivo:String(motivo||'')});return true},
    situacao:async(emp,de,ate,hoje)=>(await rpc('pj_honorario_situacao',{emp,p_de:mesPrimeiro(de),p_ate:ate,p_hoje:hoje||new Date().toISOString().slice(0,10)}))||[],
    async contratos(emp){return ck(await sb.from('pj_honorario_contrato').select('id,descricao,valor_mensal,dia_vencimento,inicio,fim,status,anterior_id,escritorio_empresa_id').eq('empresa_id',emp).order('inicio',{ascending:false}))||[]},
    async recebimentos(emp){return ck(await sb.from('pj_honorario_recebimento').select('id,parcela_id,data,valor,forma,conta_banco').eq('empresa_id',emp).order('data',{ascending:false}))||[]},
    async estornos(emp){return ck(await sb.from('pj_honorario_estorno').select('recebimento_id,motivo,criado_em').eq('empresa_id',emp))||[]},
    async trilha(emp){return ck(await sb.from('pj_honorario_trilha').select('id,contrato_id,parcela_id,acao,detalhe,em').eq('empresa_id',emp).order('id',{ascending:false}))||[]}};}
if(typeof module!=='undefined')module.exports={criaHonorariosDB,traduzErroHonorario,ERROS_HONORARIO};
