// Camada de dados dos PAPÉIS POR ÁREA e da EQUIPE COM NOME (migrações 143 e 144, 04/12/2026). Fala com as funções pj_* pelo cliente do Supabase (ou um simulado nos testes).
// Rascunho: as migrações só existem no PC até o "pode rodar"; sem elas o banco responde "função não existe" e a tela mostra o aviso certo (nada quebra).
// As frases de erro abaixo são a MESMA lista de projeto/matriz-2026-12-04/traducoes-papeis.json (o teste confere que as duas listas não se afastam).
(function(g){
const ERROS_PAPEIS={
 "so o administrador concede papel":"Só o administrador pode dar um papel a alguém.",
 "so o administrador revoga papel":"Só o administrador pode tirar o papel de alguém.",
 "este papel nao se concede aqui":"Este papel não se dá por aqui. O administrador é o titular (ou o reserva) e o auditor entra por convite com prazo.",
 "papel desconhecido":"Esse papel não existe. Escolha um da lista.",
 "pessoa inexistente":"Não encontrei essa pessoa. Ela precisa ter entrado no sistema pelo menos uma vez.",
 "ninguem muda o proprio papel":"Você não pode mudar o seu próprio papel. Peça a outro administrador.",
 "a pessoa precisa cadastrar o segundo fator antes de receber papel de poder":"Para ter este papel, a pessoa precisa antes ligar o segundo fator (código no celular) no login dela.",
 "a pessoa precisa cadastrar o segundo fator antes de ser reserva":"Para ser administrador reserva, a pessoa precisa antes ligar o segundo fator (código no celular) no login dela.",
 "so o administrador titular define o reserva":"Só o administrador titular pode escolher o administrador reserva.",
 "so o administrador titular remove o reserva":"Só o administrador titular pode tirar o administrador reserva.",
 "o reserva precisa ser outra pessoa":"O reserva precisa ser outra pessoa, diferente do titular.",
 "so o administrador titular declara ausencia":"Só o administrador titular pode avisar que vai se ausentar.",
 "so o administrador titular encerra a ausencia":"Só o administrador titular pode encerrar a ausência.",
 "defina antes o administrador reserva":"Escolha antes o administrador reserva. Sem ele, ninguém assume durante a ausência.",
 "a ausencia vai de hoje ate no maximo 60 dias":"A ausência vai de hoje até, no máximo, 60 dias.",
 "informe o motivo da ausencia":"Conte o motivo da ausência (mínimo 5 letras).",
 "este registro nao se apaga":"Este registro não se apaga. Para desfazer, revogue.",
 "este registro so muda ao ser revogado":"Este registro não se edita. Só pode ser revogado, uma vez.",
 "so a equipe da assessoria informa nome de exibicao":"Só a equipe da Assessoria informa nome de exibição.",
 "so o administrador define o nome de outra pessoa":"Só o administrador define o nome de outra pessoa. O seu próprio nome você mesmo informa.",
 "so a equipe da assessoria tem nome de exibicao":"Só a equipe da Assessoria tem nome de exibição.",
 "nome de exibicao invalido":"Nome inválido. Use de 2 a 60 letras, sem e-mail e sem sinais como @ ou <.",
 "so a equipe ou o contador ve a equipe interna":"A equipe interna da Assessoria não aparece para o cliente."};
const SEM_BANCO='Esta parte ainda não está ligada no banco. Peça a liberação das migrações 143 e 144.';
const traduzErroPapeis=e=>{const s=String(e&&e.message||e).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/could not find the function|does not exist|schema cache|function .* not found/.test(s)&&/pj_(equipe|pode_area|conceder_papel|revogar_papel|meu_papel|minha_matriz|definir_|declarar_ausencia|encerrar_ausencia|remover_admin|contador_da_empresa|aviso_seguranca)/.test(s))return SEM_BANCO;
  const k=Object.keys(ERROS_PAPEIS).find(x=>s.includes(x));if(k)return ERROS_PAPEIS[k];
  if(typeof g.traduzErroPj==='function')return g.traduzErroPj(e);
  if(typeof require!=='undefined'){try{return require('./pj-dados.js').traduzErroPj(e)}catch(_){/* sem o tradutor geral */}}
  return 'Não consegui concluir. Confira a internet e tente de novo.'};
const ROTULO_PAPEL={administrador:'Administrador',administrador_reserva:'Administrador reserva (sem poder enquanto o titular está ativo)',contador:'Contador',auxiliar:'Auxiliar',somente_relatorios:'Somente relatórios',auditor:'Auditor',sem_papel:'Sem papel definido'};
const ROTULO_AREA={livro:'Livro contábil',folha:'Folha de pagamento',fiscal:'Fiscal',conciliacao:'Conciliação',honorarios:'Honorários',tempo:'Tempo por cliente',auditoria:'Trilha de auditoria',relatorios:'Relatórios'};
const ACOES=[['ver','Ver'],['criar','Criar'],['editar','Editar'],['excluir','Excluir'],['aprovar','Aprovar']];
function criaPapeisDB(sb,opts){
  const traduz=(opts&&opts.traduz)||traduzErroPapeis;
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  const rpc=async(n,a)=>{try{return ck(await sb.rpc(n,a))}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  const ler=async f=>{try{return ck(await f())||[]}catch(e){const er=new Error(traduz(e));er.tela=true;throw er}};
  return {
    meuPapel:emp=>rpc('pj_meu_papel',{emp}),
    minhaMatriz:async emp=>(await rpc('pj_minha_matriz',{emp}))||[],
    equipe:async emp=>(await rpc('pj_equipe',{emp}))||[],
    papeis:()=>ler(()=>sb.from('pj_papel').select('codigo,nome,descricao,poder,atribuivel').order('codigo')),
    matriz:()=>ler(()=>sb.from('pj_papel_matriz').select('papel,area,ver,criar,editar,excluir,aprovar')),
    conceder:async(emp,user,papel)=>{await rpc('pj_conceder_papel',{emp,p_user:user,p_papel:papel});return true},
    revogar:async(emp,user)=>(await rpc('pj_revogar_papel',{emp,p_user:user})),
    definirMeuNome:async nome=>{await rpc('pj_definir_meu_nome',{p_nome:String(nome||'')});return true},
    definirNomeEquipe:async(user,nome)=>{await rpc('pj_definir_nome_equipe',{p_user:user,p_nome:String(nome||'')});return true},
    definirReserva:async user=>{await rpc('pj_definir_admin_reserva',{p_user:user});return true},
    removerReserva:()=>rpc('pj_remover_admin_reserva',{}),
    declararAusencia:async(ate,motivo)=>{await rpc('pj_declarar_ausencia_titular',{p_ate:ate,p_motivo:String(motivo||'')});return true},
    encerrarAusencia:()=>rpc('pj_encerrar_ausencia_titular',{}),
    // texto do banco; se a função ainda não existe, o mesmo aviso fixo (códigos de reserva dependem do provedor de login: não inventamos)
    async aviso(){try{return ck(await sb.rpc('pj_aviso_seguranca'))||AVISO}catch(_){return AVISO}}};}
const AVISO='Papéis de poder (administrador, contador, auditor) só valem com o segundo fator ligado. Códigos de reserva do segundo fator dependem do provedor de login e ainda não estão ligados aqui: guarde o aparelho do segundo fator com cuidado e deixe um administrador reserva definido.';
g.criaPapeisDB=criaPapeisDB;g.ROTULO_PAPEL=ROTULO_PAPEL;g.ROTULO_AREA=ROTULO_AREA;g.ACOES_PAPEL=ACOES;
if(typeof module!=='undefined')module.exports={criaPapeisDB,traduzErroPapeis,ERROS_PAPEIS,ROTULO_PAPEL,ROTULO_AREA,ACOES,AVISO};
})(typeof window!=='undefined'?window:globalThis);
