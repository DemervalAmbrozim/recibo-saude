/* Raio-X automático do profissional (H3, 30/12/2026; plano projeto/PLANO-RAIO-X-AUTOMATICO-H3-2026-12-30.md).
   Função pura: recebe as respostas do questionário (q1..q25, texto livre, supabase/041) e devolve um RASCUNHO organizado para a EQUIPE revisar.
   Sem IA externa, sem rede, sem gravar nada. Regras por palavra-chave, cada item mostra de qual pergunta saiu; sem resposta = "(sem resposta)", nunca suposição.
   As notas G/U/T são SUGESTÃO (a equipe ajusta). Só liga serviços que existem (ver projeto/promessas-matriz.md). Não é parecer contábil nem jurídico. */
function montaRaioX(o){
  const R=o&&typeof o==='object'?o:{},get=k=>{const v=R[k];return v==null?'':String(v).trim()},
    cut=s=>s.length>140?s.slice(0,137).trimEnd()+'…':s,g=k=>get(k)?cut(get(k)):'(sem resposta)',
    norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),
    resp=Object.keys(R).filter(k=>get(k)).length;
  if(resp<8)return {ok:false,motivo:'Poucas respostas ('+resp+'): são necessárias pelo menos 8 para montar o rascunho.',itens:[],texto:''};
  const REGRAS=[
    {id:'recibos',nome:'Recibos e Carnê-Leão',campos:['q12','q13','q17','q21','q22'],re:/recibo|carne|leao|imposto|receita saude|darf|irpf/,G:5,U:4,T:4,
      opp:'Ter uma rotina simples de recibo e de Carnê-Leão libera tempo para atender mais.',acao:'Recibos e Carnê-Leão em dia (plano Completo)'},
    {id:'controle',nome:'Controle do mês e do que sobra',campos:['q12','q13','q15','q21'],re:/despesa|quanto sobra|sobra|planilha|controle|livro.?caixa|gasto|caixa/,G:4,U:3,T:4,
      opp:'Saber quanto sobra no mês ajuda a decidir preço e agenda.',acao:'Controle do mês (já incluído no app)'},
    {id:'cobranca',nome:'Atrasos e faltas de pacientes',campos:['q17','q13','q21'],re:/atras|falt|calote|inadimpl|nao paga|cancela|desmarc/,G:3,U:3,T:3,
      opp:'Combinar uma regra de reposição e de pagamento reduz a perda de horários.',acao:'Conversa da consultoria de apoio (30 a 40 minutos)'},
    {id:'redes',nome:'Presença nas redes',campos:['q7'],re:/\b(nenhum|nenhuma|nao divulgo|nao tenho|nao uso)\b|parad|sem conteudo|nao posto/,G:3,U:2,T:3,
      opp:'Um perfil organizado, dentro das regras do seu conselho, ajuda quem procura o seu nome (sem prometer resultado).',acao:'Presença nas redes (serviço à parte)'},
    {id:'cnpj',nome:'Comparar com a empresa (CNPJ)',campos:['q2','q15','q20','q21'],re:/cnpj|\bmei\b|virar empresa|abrir empresa|abrir cnpj|clinica propria/,G:3,U:2,T:2,
      opp:'Comparar o seu caso como pessoa física e como empresa mostra se vale conversar com o contador.',acao:'Comparar PF × CNPJ no app e conversar com o contador (serviço à parte)'}];
  const itens=[];
  for(const r of REGRAS){const origem=r.campos.filter(k=>get(k)&&r.re.test(norm(get(k))));if(!origem.length)continue;
    const U=Math.min(5,r.U+(origem.length>=2?1:0));
    itens.push({id:r.id,nome:r.nome,G:r.G,U,T:r.T,prioridade:r.G*U*r.T,origem:origem.map(k=>+k.slice(1)),opp:r.opp,acao:r.acao})}
  itens.sort((a,b)=>b.prioridade-a.prioridade).splice(5);
  const nq=a=>a.length===1?'na pergunta '+a[0]:'nas perguntas '+a.slice(0,-1).join(', ')+' e '+a[a.length-1];
  const atencao=itens.length?itens.map(x=>`- ${x.nome} (pelo que você escreveu ${nq(x.origem)})`).join('\n'):'Nenhum sinal automático encontrado: definir na conversa.';
  const opps=itens.slice(0,3).map(x=>'- '+x.opp).join('\n')||'A definir na conversa.';
  const gut=itens.length?itens.map(x=>`| ${x.nome} | ${x.G} | ${x.U} | ${x.T} | ${x.prioridade} |`).join('\n'):'(preencher 3 a 5 itens na conversa)';
  const acoes=itens.length?itens.map((x,i)=>`${i+1}. ${x.nome}: ${x.acao}`).join('\n'):'A definir na conversa.';
  const texto=`RAIO-X DO PROFISSIONAL (RASCUNHO para a equipe revisar antes de enviar; confira se há nome de paciente nas respostas)

O que você pediu: ${g('q20')}

Como o seu trabalho funciona hoje: ${g('q2')} | ${g('q3')} atendimentos por semana | ${g('q12')}

Pontos fortes: ${g('q9')} | Diferencial: ${g('q18')} | ${g('q19')}

Pontos de atenção:
${atencao}
Já tentou: ${g('q22')}

Oportunidades (no máximo 3):
${opps}

MATRIZ GUT (notas de 1 a 5, sugeridas; a equipe ajusta. Prioridade = G × U × T, máximo 125)
| Item | G | U | T | Prioridade |
|---|---|---|---|---|
${gut}

Opções de ação (você escolhe por onde começar):
${acoes}

O que depende de você: o seu retorno nos prazos combinados. Não prometemos número de pacientes, seguidores ou faturamento; o resultado depende de muitos fatores. Orientações respeitam o código de ética do seu conselho. Este documento é um diagnóstico de gestão, não um parecer contábil ou jurídico.`;
  return {ok:true,itens,texto};
}
if(typeof window!=='undefined')window.montaRaioX=montaRaioX;
if(typeof module!=='undefined')module.exports={montaRaioX};
