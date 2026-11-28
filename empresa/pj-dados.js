// Camada de dados da frente Empresa (17/11/2026): fala com as funções e tabelas pj_* do supabase/048 pelo cliente do Supabase (ou por um simulado nos testes).
// Regra: nada de dado clínico de paciente. Erros do banco viram frases em português. RLS e permissões moram no banco; aqui só chamamos.
// Rascunho: o SQL 048 só existe no PC até o "pode publicar" da frente Empresa; sem ele, o banco real responde "função não existe" e a tela mostra o aviso certo.
const ERROS_PJ_EXTRA={
 'so o contador reprocessa apuracao':'Só o contador reprocessa apuração.',
 'motivo do reprocesso com pelo menos 10 caracteres':'Explique o motivo do reprocesso (pelo menos 10 caracteres).',
 'nao ha apuracao gravada neste mes':'Não há apuração gravada neste mês.',
 'reprocesso nao se altera nem se apaga':'O registro de reprocesso não se altera nem se apaga.',
 'sem acesso a esta empresa':'Você não tem acesso a esta empresa.',
 'so quem tem a funcao de fechar o mes':'Você não tem a função de fechar o mês nesta empresa. Peça ao administrador.',
 'so quem tem a funcao de aprovar':'Você não tem a função de aprovar nesta empresa. Peça ao administrador.',
 'so o admin concede permissao':'Só o administrador concede permissão.',
 'so o admin revoga permissao':'Só o administrador revoga permissão.',
 'a pessoa precisa ser contador designado':'A pessoa precisa ser contador designado desta empresa.',
 'permissao nao se apaga':'Permissão não se apaga: revogue.',
 'permissao so muda ao ser revogada':'A permissão só muda ao ser revogada, uma vez.',
 'so o contador registra nota tomada':'Só o contador registra nota tomada.',
 'a nota nao e contra o CNPJ desta empresa':'Esta nota não é contra o CNPJ desta empresa.',
 'fornecedor precisa ter CNPJ':'O fornecedor precisa ter CNPJ: nota de pessoa física não entra aqui.',
 'nota tomada ja registrada':'Essa nota tomada já está registrada.',
 'nota tomada nao se altera nem se apaga':'Nota tomada não se altera nem se apaga: estorne o lançamento.',
 'so o contador gera tarefas':'Só o contador gera tarefas.',
 'so o contador atualiza tarefas':'Só o contador atualiza tarefas.',
 'so o contador conclui tarefa':'Só o contador conclui tarefa.',
 'tarefa nao encontrada ou ja encerrada':'Tarefa não encontrada ou já encerrada.',
 'so o admin publica o modelo de contrato':'Só o administrador publica o modelo de contrato.',
 'so o responsavel da empresa aceita o contrato':'Só o responsável da empresa aceita o contrato.',
 'esta versao do contrato foi substituida':'Esta versão do contrato foi substituída: aceite a mais recente.',
 'modelo de contrato inexistente':'Modelo de contrato não encontrado.',
 'informe o ano da carta de responsabilidade':'Informe o ano da carta de responsabilidade.',
 'contrato e aceite nao se alteram':'Contrato e aceite não se alteram nem se apagam: publique uma nova versão.',
 'pj_contrato_aceite_unico':'Este contrato já foi aceito por esta empresa.',
 'so o contador abre solicitacao':'Só o contador abre solicitação.',
 'so o contador ou o responsavel da empresa responde':'Só o contador ou o responsável da empresa responde.',
 'solicitacao nao encontrada':'Solicitação não encontrada nesta empresa.',
 'solicitacao ja encerrada':'Essa solicitação já foi encerrada.',
 'so o contador escreve nota interna':'Só o contador escreve nota interna.',
 'so o contador resolve solicitacao':'Só o contador resolve solicitação.',
 'solicitacao e mensagem nao se apagam':'Solicitação e mensagem não se apagam.',
 'mensagem nao se altera':'Mensagem não se altera.',
 'solicitacao so muda de situacao':'A solicitação só muda de situação pelas ações próprias.',
 'so o contador importa historico':'Só o contador importa histórico.',
 'informe de 1 a 24 meses de historico':'Informe de 1 a 24 meses de histórico.',
 'so o admin ou o dono busca usuario':'Só o administrador ou o dono busca usuário.',
 'so o contador cadastra servico':'Só o contador cadastra serviço.',
 'conta do imobilizado invalida':'Conta do imobilizado inválida: use uma conta 1.2.1.xx que não seja a depreciação acumulada.',
 'pague pelo banco ou lance a pagar':'Pague pelo banco ou lance como conta a pagar a fornecedores.',
 'informe a taxa anual de depreciacao':'Informe a taxa anual de depreciação ou escolha uma classe.',
 'conta de despesa invalida':'Conta de despesa inválida.',
 'informe os saldos iniciais':'Informe os saldos iniciais (ao menos duas contas).',
 'o balanco de abertura ja foi implantado':'O balanço de abertura já foi implantado nesta empresa.',
 'ha lancamentos antes da data de abertura':'Há lançamentos antes da data de abertura: implante os saldos antes de qualquer lançamento.',
 'valor de saldo invalido':'Valor de saldo inválido.',
 'lado do saldo deve ser D ou C':'O lado do saldo deve ser D (devedor) ou C (credor).',
 'o balanco de abertura nao fecha':'O balanço de abertura não fecha: débitos e créditos precisam ser iguais.',
 'registro contabil nao se apaga':'Registro contábil não se apaga: estorne o lançamento.',
 'registro contabil nao se altera':'Registro contábil não se altera: estorne o lançamento e registre de novo.',
 'so o admin ou o dono designa auditor':'Só o administrador ou o dono da empresa designa um auditor.',
 'so o admin ou o dono revoga auditor':'Só o administrador ou o dono da empresa revoga um auditor.',
 'o acesso de auditor vale de hoje ate 90 dias':'O acesso de auditor vale de hoje até 90 dias.',
 'usuario inexistente':'Usuário não encontrado.',
 'auditor nao se apaga':'O acesso de auditor não se apaga: revogue.',
 'o acesso de auditor so muda':'O acesso de auditor só muda ao ser revogado, uma vez.',
 'documento dentro do prazo de guarda':'Esse documento está dentro do prazo de guarda de 5 anos e não pode ser apagado.',
 'so o contador descarta documento':'Só o contador descarta documento.',
 'documento nao encontrado nesta empresa':'Não encontrei esse documento nesta empresa.',
 'o vencimento nao pode ser antes da competencia':'O vencimento não pode ser antes da competência.',
 'o pagamento nao pode ser antes da competencia':'O pagamento não pode ser antes da competência da despesa.',
 'conta a pagar nao encontrada':'Conta a pagar não encontrada nesta empresa.',
 'conta a pagar ja paga':'Essa conta já foi paga.',
 'conta a pagar nao se apaga':'Conta a pagar não se apaga: estorne o lançamento.',
 'conta a pagar so muda':'A conta a pagar só muda ao ser paga, uma vez.',
 'so o contador registra nota fiscal':'Só o contador registra nota fiscal.',
 'informe ao menos um item da nota':'Informe ao menos um item da nota.',
 'nota ja registrada':'Essa nota já está registrada nesta empresa.',
 'regra do IBS no sublimite ainda nao carregada':'A regra do IBS acima do sublimite ainda não está carregada para esta data. O contador confere.',
 'so o admin revoga acessos de contador':'Só o administrador revoga o acesso de um contador.',
 'codigo invalido: use o codigo da conta pai':'Código inválido. Use o código da conta pai mais .NN.', 'ja existe':'Esse cadastro já existe.', 'nao existe ou ja esta desativada':'A conta não existe ou já está desativada.', 'so o contador sincroniza o plano':'Só o contador traz as contas novas do modelo.', 'nao existe nesta empresa':'Não encontrei esse lançamento nesta empresa.', 'sem acesso a este empregado':'Você não tem acesso a este empregado.', 'nao encontrado nesta empresa':'Não encontrei esse registro nesta empresa.', 'nao encontrada nesta empresa':'Não encontrei esse registro nesta empresa.', 'registro imutavel':'Esse registro não muda. Corrija estornando o lançamento e fazendo um novo.', 'retencao invalida':'Retenção inválida. Confira o percentual.', 'so o contador desfaz o encerramento':'Só o contador desfaz o encerramento do ano.', 'valor invalido':'Valor inválido.', 'evento contabil':'Esse evento contábil não existe para a data informada.', 'falta a conta':'Falta uma conta do evento contábil.', 'falta o campo':'Falta preencher um campo do evento contábil.', 'nao pode ser negativo':'O valor não pode ser negativo.', 'calculo inexistente':'Cálculo não encontrado.', 'so a funcao de aprovar muda o status':'O cálculo só passa a aprovado pela aprovação do contador.', 'regra do ISS no sublimite ainda nao carregada':'A regra do ISS acima do sublimite ainda não está carregada para esta data. O contador confere.', 'regra do teto de 5% do ISS ainda nao carregada':'A regra do teto de 5% do ISS ainda não está carregada para esta data. O contador confere.', 'sem faixa do anexo':'Não achei a faixa do Simples para esse faturamento e essa data.', 'a data de pagamento nao muda':'A data de pagamento não muda depois de gravada.', 'informe a data de pagamento':'Informe a data de pagamento da folha.', 'pagamento antes da competencia':'O pagamento não pode ser antes do mês da folha.', 'rubrica nao cadastrada':'Essa rubrica ainda não foi cadastrada na empresa.', 'so folha paga tem data':'Só folha marcada como paga tem data de pagamento.', 'so o contador ajusta rubricas':'Só o contador ajusta rubricas.', 'so o contador cadastra rubricas':'Só o contador cadastra rubricas.', 'checklist de fechamento pendente':'Não dá para fechar o mês: há itens do checklist de fechamento pendentes. Confira a aba Conferir o livro.', 'conciliacao acima do valor da nota':'A conciliação passa do valor da nota.', 'conciliacao acima do valor do movimento':'A conciliação passa do valor do movimento do banco.', 'conciliacao desfeita nao muda':'Essa conciliação já foi desfeita e não muda.', 'conciliacao ja desfeita':'Essa conciliação já foi desfeita.', 'conciliacao nao se apaga':'Conciliação não se apaga: desfaça informando o motivo.', 'conciliacao so muda':'Conciliação só muda quando é desfeita.', 'conta de destino invalida':'Conta de destino inválida: precisa existir, estar ativa e não ser conta de grupo.', 'informe o motivo (minimo 10':'Informe o motivo (pelo menos 10 letras).', 'informe os destinos da conciliacao':'Informe para onde vai o valor da conciliação.', 'nota cancelada nao se concilia':'Nota cancelada não se concilia.', 'o balancete rapido usa meses inteiros':'O balancete rápido usa meses inteiros (do dia 1 ao último dia).', 'so o contador concilia':'Só o contador concilia o extrato.', 'so o contador desfaz conciliacao':'Só o contador desfaz conciliação.', 'tipo de destino invalido':'Tipo de destino inválido.', 'valor do destino invalido':'Valor do destino inválido.', 'regime de caixa so existe ate 2026':'O regime de caixa só vale até 2026. De 2027 em diante é competência (Res. CGSN 196/2026). O contador confere.', 'fora do prazo da opcao':'Fora do prazo: para o semestre de janeiro, de 1 a 30 de setembro do ano anterior; para julho, de 1 a 31 de março.', 'fora do prazo de cancelamento':'Fora do prazo de cancelamento: de 1 a 30 de novembro (semestre de janeiro) e de 1 a 31 de maio (semestre de julho).', 'o semestre comeca em janeiro ou julho':'O semestre começa em janeiro ou em julho.', 'nao se apaga: e irretratavel':'A opção de IBS e CBS é irretratável e não se apaga.', 'so muda ao ser cancelada':'A opção de IBS e CBS só muda ao ser cancelada, uma vez.', 'opcao ja cancelada':'Essa opção já foi cancelada.', 'opcao nao encontrada':'Opção não encontrada.', 'regime invalido':'Regime inválido.', 'so o contador cancela a opcao':'Só o contador cancela a opção de IBS e CBS.', 'so o contador faz a opcao':'Só o contador faz a opção de IBS e CBS.',

 'cnpj invalido':'O CNPJ não confere. Confira os 14 números e tente de novo.','cnpj ja cadastrado':'Este CNPJ já está cadastrado.','cpf invalido':'O CPF não confere. Confira os 11 números.','cpf ja cadastrado':'Este CPF já está cadastrado.',
 'regime fora do escopo por enquanto':'Por enquanto atendemos só empresas do Simples Nacional.','mais de 3 empregados: fora do escopo por enquanto':'Por enquanto a folha atende até 3 empregados.','limite de 3 empresas por profissional':'Cada profissional pode ter até 3 empresas.',
 'participacao total acima de 100':'A soma da participação dos sócios passa de 100%. Ajuste os percentuais.','lancamento desequilibrado':'O lançamento não fecha: o total de débitos precisa ser igual ao de créditos.',
 'cadastre-se como profissional primeiro':'Cadastre-se como profissional antes de abrir a empresa.','precisa aceitar os termos':'É preciso aceitar os termos para continuar.','precisa estar logado':'Entre na sua conta e tente de novo.',
 'entrada invalida':'Escolha como você chegou: já tenho CNPJ ou vou abrir.','ciclo invalido':'Escolha o ciclo do plano: mensal ou anual.','razao social invalida':'Informe a razão social da empresa.','nome invalido':'Informe o nome completo.','profissao invalida':'Escolha a profissão.','whatsapp invalido':'O WhatsApp não confere. Informe o DDD e o número.',
 'conta ja cadastrada':'Esta conta já existe. Entre com o seu e-mail.','so para titular da frente Empresa':'Esta função é só para quem tem a frente Empresa.','a frente Autonoma ja esta ativa':'A frente de autônomo já está ativa nesta conta.',
 'folha inexistente':'Não encontrei esta folha. Atualize a tela e tente de novo.','empresa inexistente':'Não encontrei esta empresa.','empresa cancelada':'Esta empresa está cancelada.','empresa nao e sua':'Esta empresa não é da sua conta.','conta nao encontrada':'Não encontrei a conta.',
 'evento aceito nao muda':'Este evento já foi aceito e não pode mudar.','evento ja enviado nao volta nem muda':'Este evento já foi enviado e não pode mudar.','retorno da transmissao so o servico grava':'O retorno da transmissão é gravado só pelo serviço de envio.','dados do pedido grandes demais':'O pedido ficou grande demais. Reduza o texto.',
 'empregado de outra empresa':'Este empregado é de outra empresa.','muitos pedidos abertos nesta empresa':'Há muitos pedidos abertos nesta empresa. Conclua alguns antes de abrir outro.','prova longa demais':'A prova ficou longa demais. Resuma em poucas linhas.',
 'link invalido':'Este link não vale mais. Peça um novo.','ja existe pedido de exclusao em andamento':'Já existe um pedido de exclusão em andamento.',
 'so o dono pode dar acesso':'Só o dono da conta pode dar acesso a outra pessoa.','so o dono da empresa pode dar acesso':'Só o dono da empresa pode dar acesso a outra pessoa.','so o dono tira acesso':'Só o dono da conta pode tirar um acesso.','so o dono ve quem tem acesso':'Só o dono da conta vê quem tem acesso.','essa pessoa ja tem outro acesso':'Esta pessoa já tem outro tipo de acesso.','nada para tirar':'Não há acesso para tirar.',
 'registro invalido':'Este registro profissional não confere.','ciclo so no teste':'O ciclo só pode ser escolhido durante o teste.','ciclo ja definido':'O ciclo do plano já foi escolhido.','sem cnpj':'Esta empresa ainda não tem CNPJ cadastrado.','incluido em nota':'Este pagamento já está em uma nota e não pode ser mudado.',
 'so a Assessoria confere a procuracao':'Só a Assessoria confere a procuração. Envie a sua e aguarde a conferência.','so a Assessoria informa a validade da procuracao':'Só a Assessoria informa a validade da procuração.','so a Assessoria muda a situacao da conta':'Só a Assessoria muda a situação da conta.',
 'ano invalido':'O ano informado não vale.','orcado invalido':'O orçado tem valor inválido. Use só números.','sem permissao':'Sua conta não tem permissão para esta ação.',
 'competencia fechada':'Esta competência está fechada. O contador precisa reabrir, com o motivo, para alterar.','so o contador fecha a competencia':'Só o contador fecha a competência.','so o contador reabre a competencia':'Só o contador reabre a competência.',
 'ha folha nao aprovada nesta competencia':'Ainda há folha em rascunho ou sombra neste mês. Aprove todas antes de fechar.','competencia ja fechada':'Esta competência já está fechada.','competencia deve ser o dia 1 do mes':'A competência deve ser o primeiro dia do mês.',
 'informe o motivo da reabertura':'Escreva o motivo da reabertura (pelo menos 10 letras).','competencia nao esta fechada':'Esta competência não está fechada.','o historico de parametros nao se reescreve':'O histórico de parâmetros não muda: registre uma nova vigência.',
 'pj_empregado_conta_coerente':'Para pagar em conta, informe banco, agência e conta.','pj_empregado_pix_coerente':'Para pagar por Pix, informe a chave Pix.','pj_empregado_pis_check':'O PIS/NIS deve ter 11 números.','pj_empregado_cbo_check':'O CBO deve ter 6 números.',
 'pj_empregado_pensao_coerente':'Confira a pensão: valor fixo precisa do valor; percentual precisa do percentual (até 50%).','pj_empregado_vinculo_coerente':'Confira o vínculo: aprendiz precisa de nascimento, horas e fim do contrato; estagiário, de nível e horas; intermitente, de valor da hora.'};
const ERROS_PJ_LIVRO={
 'o livro e imutavel':'O livro não se altera nem se apaga. Para corrigir, faça um estorno com o motivo.','periodo fechado':'Este mês está fechado. Reabra com o motivo ou lance em um mês aberto.','feche os meses anteriores primeiro':'Feche os meses anteriores antes, na ordem.',
 'periodo ja fechado':'Este mês já está fechado.','reabra primeiro os periodos mais recentes':'Reabra primeiro os meses mais recentes.','periodo nao esta fechado':'Este mês não está fechado.','nao se fecha periodo futuro':'Não dá para fechar um mês que ainda não chegou.',
 'so o contador estorna':'Só o contador faz estorno.','informe o motivo do estorno':'Escreva o motivo do estorno (pelo menos 10 letras).','ja foi estornado':'Este lançamento já foi estornado.','um estorno nao se estorna':'Um estorno não se estorna: faça um novo lançamento.','a data do estorno nao pode ser anterior':'A data do estorno não pode ser anterior à do lançamento original.',
 'so o contador fecha o periodo':'Só o contador fecha o mês.','so o contador reabre o periodo':'Só o contador reabre o mês.','periodo deve ser o dia 1':'O mês deve ser informado pelo dia 1.',
 'fora do plano da empresa':'Esta conta não existe no plano de contas da empresa.','desativada no plano da empresa':'Esta conta está desativada.','e sintetica':'Esta conta tem contas filhas: lance em uma delas.','so o contador abre conta':'Só o contador abre conta no plano.','so o contador desativa conta':'Só o contador desativa conta.','tem filhas ativas':'Esta conta tem contas filhas ativas.','saldo diferente de zero':'Esta conta tem saldo e não pode ser desativada.','nao existe ou esta desativada':'A conta pai não existe ou está desativada.',
 'precisa de data_caixa':'Informe a data em que o dinheiro entrou ou saiu da conta.','sem acesso a esta empresa':'Você não tem acesso a esta empresa.','sem acesso a esta importacao':'Você não tem acesso a esta importação.',
 'valores diferentes: nao e a mesma transferencia':'Os valores são diferentes: não é a mesma transferência.','as duas pontas precisam ser contas diferentes':'As duas pontas precisam ser contas diferentes da empresa.','datas muito distantes':'As datas estão muito distantes para uma transferência.','movimento ja conciliado':'Este movimento já foi conciliado.','a saida precisa ser negativa':'A saída precisa ser negativa e a entrada positiva.','so o contador pareia':'Só o contador pareia transferências.','o arquivo nao trouxe o saldo final':'O arquivo do banco não trouxe o saldo final.',
 'distribuicao acima do lucro disponivel':'A distribuição passa do lucro disponível. O contador precisa registrar o motivo.','informe a retencao ou o motivo de nao reter':'Neste mês a distribuição passa do limite da retenção: informe a retenção ou o motivo de não reter.','informe a ata ou deliberacao':'Informe a ata ou deliberação que autoriza a distribuição.','conta bancaria invalida ou inativa':'A conta bancária não está cadastrada ou está inativa.','so o contador registra distribuicao':'Só o contador registra distribuição de lucros.','socio de outra empresa':'Este sócio é de outra empresa.',
 'feche o periodo':'Feche os meses de janeiro a novembro antes de encerrar o exercício.','dezembro ja esta fechado':'Dezembro já está fechado: encerre o exercício antes de fechar dezembro.','ja encerrado':'Este exercício já foi encerrado. Desfaça o encerramento, com motivo, para encerrar de novo.','nao ha movimento de resultado':'Não há movimento de resultado para encerrar neste ano.','nao esta encerrado':'Este exercício não está encerrado.','so o contador encerra':'Só o contador encerra o exercício.','nao se encerra exercicio futuro':'Não dá para encerrar um ano que ainda não chegou.',
 'vigencia sobreposta':'Já existe uma vigência para este período.','historico imutavel':'O histórico legal não muda: publique uma nova vigência.','historico de salario e imutavel':'O histórico de salário não muda: registre uma nova vigência.','empregado de outra empresa':'Este empregado é de outra empresa.',
 'nota fiscal desequilibrada':'Os itens da nota não somam o valor total da nota.','recebimentos passam do valor da nota':'Os recebimentos passam do valor da nota.','nota cancelada nao recebe pagamento':'Esta nota está cancelada e não recebe pagamento.','documento fiscal e imutavel':'A nota fiscal não se altera. Para corrigir, cancele com o motivo.','so o contador cancela documento':'Só o contador cancela nota.','informe o motivo do cancelamento':'Escreva o motivo do cancelamento (pelo menos 10 letras).','documento ja cancelado':'Esta nota já está cancelada.','ha recebimento nesta nota':'Esta nota já tem recebimento: estorne o recebimento antes de cancelar.','so o contador define o regime':'Só o contador define o regime do Simples.','ja foi definido e nao muda no ano':'O regime deste ano já foi definido e não muda até o fim do ano.','ha diferenca de':'Há diferença entre o cálculo e o valor de referência: explique o motivo (pelo menos 10 letras).','apuracao de outra empresa':'Esta apuração é de outra empresa.','documento de outra empresa':'Esta nota é de outra empresa.','pj_importacao_extrato':'Este arquivo de extrato já foi importado nesta conta.','calculo aprovado nao se altera':'Este cálculo já foi aprovado e não muda. Faça um novo cálculo com outra referência.','so o contador aprova o calculo':'Só o contador aprova o cálculo.','este calculo ja foi aprovado':'Este cálculo já foi aprovado.','so se paga calculo aprovado':'Só se marca como pago um cálculo aprovado.','so o contador marca como pago':'Só o contador marca como pago.'};
const ERROS_PJ={'essa pessoa ainda nao tem conta':'Essa pessoa ainda não entrou no app. Peça que ela entre com este e-mail e tente de novo.','voce ja tem acesso':'Esse é o seu próprio e-mail.','essa pessoa ja e dona':'Essa pessoa já é dona desta conta.','segundo fator necessario':'Confirme o código do 2º fator e tente de novo.','mensagem vazia':'Escreva a mensagem.','precisa estar logado':'Entre com o seu e-mail primeiro.','sem permissao':'Você não tem permissão para esta ação.','so o contador lanca':'Só o contador lança na escrituração.','so o contador aprova a folha':'Só o contador aprova a folha.',
  'passos anteriores ainda nao concluidos':'Conclua os passos anteriores antes deste.','informe a prova da conclusao':'Escreva a prova da conclusão (protocolo, número ou data).','passo anterior pendente':'Conclua o passo anterior antes deste.','so o contador conclui este passo':'Este passo é do contador.','passo invalido':'Passo inválido.','dados grandes demais':'Dados grandes demais para guardar.','segundo fator necessario':'Confirme o segundo fator (código do aplicativo autenticador) e tente de novo.','folha aprovada nao se altera':'Folha aprovada não pode ser alterada.','folha aprovada nao se apaga':'Folha aprovada não pode ser apagada.','passo concluido nao volta atras':'Passo concluído não volta atrás.','so a operacao altera':'Só a equipe altera situação, plano e dados de cobrança.','so o admin designa o contador':'Só o administrador designa o contador da empresa.','so o admin remove o contador':'Só o administrador remove o contador da empresa.','limite de 3 empresas por profissional':'Você já tem 3 empresas cadastradas (limite por profissional).','empresa inexistente':'Empresa não encontrada.','evento ja encerrado':'Este pedido já foi encerrado.','evento inexistente':'Pedido não encontrado.','total de passos invalido':'Pedido sem passos válidos.','evento ja enviado nao volta nem muda':'Evento já enviado não volta nem muda.','evento do esocial nao muda':'O evento do eSocial não muda de empresa, tipo ou empregado.','cpf invalido':'CPF inválido. Confira os números.','mais de 3 empregados':'Mais de 3 empregados: fora do escopo por enquanto.','passo inexistente':'Esse passo ainda não foi criado para a empresa.'};
function traduzErroPj(e,ctx){const s=String((e&&e.message)||e||'');
  if(/Could not find the function|PGRST202|PGRST205|does not exist|schema cache/i.test(s))return 'A frente Empresa ainda não está ligada no servidor.';
  const k=Object.keys(ERROS_PJ).find(x=>s.includes(x));if(k)return ERROS_PJ[k];const kl=Object.keys(ERROS_PJ_LIVRO).find(x=>s.includes(x));if(kl)return ERROS_PJ_LIVRO[kl];const k2=Object.keys(ERROS_PJ_EXTRA).find(x=>s.includes(x));if(k2)return ERROS_PJ_EXTRA[k2];return (ctx==='ler'?'Não consegui carregar agora. Confira a internet e tente de novo.':'Não consegui salvar. Confira a internet e tente de novo.')}
// Converte o lançamento do livro (partidas com d e c) para o formato de pj_lancar: [{conta, d} | {conta, c}] em reais.
function partidasParaBanco(l){const out=[];for(const p of l.partidas||[]){if(p.d>0)out.push({conta:p.conta,d:Math.round(p.d*100)/100});if(p.c>0)out.push({conta:p.conta,c:Math.round(p.c*100)/100})}return out}
const primeiroDia=comp=>/^\d{4}-\d{2}$/.test(comp)?comp+'-01':comp;
// Campos do cadastro completo (070): só entram no envio se vierem preenchidos.
const CAMPOS_EMPREGADO_NOVOS=['pis','ctps_numero','ctps_serie','ctps_uf','cbo','categoria_esocial','sindicato','forma_pagamento','banco_codigo','agencia','conta_numero','pix_chave','tipo_vinculo','nascimento','fim_contrato','estagio_nivel','horas_semanais','valor_hora'];
function camposNovosEmpregado(e){const o={};for(const k of CAMPOS_EMPREGADO_NOVOS){if(e[k]!==undefined&&e[k]!==null&&String(e[k]).trim()!=='')o[k]=['horas_semanais','valor_hora'].includes(k)?+e[k]:String(e[k]).trim()}
  if(e.opcao_fgts!==undefined)o.opcao_fgts=!!e.opcao_fgts;if(e.pcd!==undefined)o.pcd=!!e.pcd;return o}
function criaDados(sb){
  const ck=r=>{if(r&&r.error)throw new Error(r.error.message||String(r.error));return r&&r.data};
  return {
    async empresas(){return ck(await sb.rpc('pj_minhas_empresas'))||[]},
    async passos(emp){return ck(await sb.from('pj_passo').select('passo,status,dono,prova,prazo').eq('empresa_id',emp).order('passo'))||[]},
    async empregados(emp){return ck(await sb.from('pj_empregado').select('id,nome').eq('empresa_id',emp).order('nome'))||[]},
    // Mensagens e documentos com o contador, e acesso de sócio (supabase/058)
    async mensagens(emp){return ck(await sb.from('pj_mensagem').select('id,lado,texto,criado_em,lida_em').eq('empresa_id',emp).order('id'))||[]},
    async enviarMensagem(emp,texto){return ck(await sb.rpc('pj_enviar_mensagem',{emp,p_texto:String(texto||'')}))},
    async marcarLidas(emp){return ck(await sb.rpc('pj_marcar_lidas',{emp}))},
    async documentos(emp){return ck(await sb.from('pj_documento').select('id,tipo,nome_arquivo,caminho,enviado_em').eq('empresa_id',emp).order('enviado_em',{ascending:false}))||[]},
    async enviarDocumento(emp,tipo,arquivo){
      if(!arquivo)throw new Error('Escolha o arquivo.');
      if(arquivo.size>10*1024*1024)throw new Error('Arquivo acima de 10 MB.');
      if(!/\.(pdf|png|jpe?g|xlsx?|csv|ofx|docx?)$/i.test(arquivo.name||''))throw new Error('Tipo de arquivo não aceito. Use PDF, imagem, planilha ou documento.');
      const nome=String(arquivo.name).replace(/[^\w.\-]+/g,'_').slice(-80),caminho=emp+'/'+Date.now()+'-'+nome;
      const up=await sb.storage.from('empresa-docs').upload(caminho,arquivo,{upsert:false});if(up.error)throw new Error(up.error.message||'envio');
      return ck(await sb.from('pj_documento').insert({empresa_id:emp,tipo,nome_arquivo:String(arquivo.name).slice(0,120),caminho}))},
    async linkDocumento(caminho){const r=await sb.storage.from('empresa-docs').createSignedUrl(caminho,60);if(r.error)throw new Error(r.error.message||'link');return r.data&&r.data.signedUrl},
    async souDono(){const r=await sb.rpc('minha_profissional');return !!ck(r)},
    async darAcessoSocio(emp,email){return ck(await sb.rpc('dar_acesso_socio',{emp,p_email:String(email||'')}))},
    async pessoasDaEmpresa(emp){const m=await sb.rpc('minha_profissional');const prof=ck(m);if(!prof)return[];const l=ck(await sb.rpc('pessoas_com_acesso',{prof}))||[];return l.filter(x=>x.papel==='socio'&&x.empresa_id===emp).map(x=>({...x,prof}))},
    async tirarAcessoSocio(prof,user,emp){return ck(await sb.rpc('tirar_acesso',{prof,p_user:user,emp}))},
    async souTitular(){return ck(await sb.rpc('pj_sou_titular'))},
    async eventos(emp){return ck(await sb.from('pj_evento').select('id,tipo,status,passos,dados,criado_em,concluido_em').eq('empresa_id',emp).order('criado_em',{ascending:false}))||[]},
    async abrirEvento(emp,tipo,dados,total){return ck(await sb.rpc('pj_abrir_evento',{emp,p_tipo:tipo,p_dados:dados||{},p_total:total}))},
    async passoEvento(evento,i,prova){return ck(await sb.rpc('pj_evento_passo',{p_evento:evento,p_i:i,p_prova:String(prova||'')}))},
    async cancelarEvento(evento){await ck(await sb.rpc('pj_cancelar_evento',{p_evento:evento}));return true},
    async filaEsocial(emp){return ck(await sb.from('pj_esocial_evento').select('id,empresa_id,empregado_id,tipo,competencia,status,protocolo,recibo,erro,criado_em').eq('empresa_id',emp).order('criado_em',{ascending:false}))||[]},
    // Só entra como rascunho ou pronto; enviado e aceito vêm do retorno da transmissão (com protocolo e recibo)
    async marcarEsocialPronto(id){return ck(await sb.from('pj_esocial_evento').update({status:'pronto'}).eq('id',id).eq('status','rascunho'))},
    async enfileirarEsocial(emp,tipo,competencia,payload,empregadoId=null,status='rascunho'){if(!['rascunho','pronto'].includes(status))throw new Error('status invalido para enfileirar');if(!/^S-\d{4}$/.test(tipo))throw new Error('tipo do evento invalido');
      return ck(await sb.from('pj_esocial_evento').insert({empresa_id:emp,empregado_id:empregadoId,tipo,competencia:competencia?primeiroDia(competencia):null,payload,status}))},
    async socios(emp){return ck(await sb.from('pj_socio').select('id,nome,cpf,participacao,administrador,prolabore').eq('empresa_id',emp).order('nome'))||[]},
    async salvarSocio(emp,s){const cpf=String(s.cpf||'').replace(/\D/g,'');return ck(await sb.from('pj_socio').upsert({empresa_id:emp,nome:String(s.nome||'').trim(),cpf,participacao:+s.participacao,administrador:!!s.administrador,prolabore:s.prolabore==null||s.prolabore===''?null:+s.prolabore},{onConflict:'empresa_id,cpf'}))},
    async empregadosFolha(emp){return ck(await sb.from('pj_empregado').select('id,nome,salario,admissao,desligamento,dependentes,filhos_sf,vt_custo').eq('empresa_id',emp).order('nome'))||[]},
    // Afastamentos (SQL 063): eventos de atestado, doença, acidente, maternidade, paternidade, demissão. Sem CID.
    async afastamentos(emp){return ck(await sb.from('pj_afastamento').select('id,empregado_id,tipo,inicio,fim,acidente_trabalho,nascimento,obs').eq('empresa_id',emp).order('inicio',{ascending:false}))||[]},
    async salvarAfastamento(emp,empregadoId,a){const tipos=['atestado','doenca','acidente','maternidade','paternidade','demissao','mudanca_funcao'];
      if(!tipos.includes(a.tipo))throw new Error('tipo de afastamento invalido');if(!/^\d{4}-\d{2}-\d{2}$/.test(a.inicio||''))throw new Error('data de inicio invalida');
      return ck(await sb.from('pj_afastamento').insert({empresa_id:emp,empregado_id:empregadoId,tipo:a.tipo,inicio:a.inicio,fim:a.fim||null,acidente_trabalho:!!a.acidenteTrabalho,nascimento:a.nascimento||null,obs:String(a.obs||'').slice(0,300)}))},
    // Trilha de auditoria (21/11/2026): quem aprovou o quê e quando. A leitura segue a regra do banco (equipe/contador); sem permissão volta vazio.
    async auditoria(emp,limite=30){return ck(await sb.from('pj_auditoria').select('id,acao,detalhe,em').eq('empresa_id',emp).order('em',{ascending:false}).limit(Math.min(100,Math.max(1,+limite||30))))||[]},
    async excluirAfastamento(emp,id){return ck(await sb.from('pj_afastamento').delete().eq('empresa_id',emp).eq('id',id))},
    async folhasDoMes(emp,comp){return ck(await sb.from('pj_folha_mes').select('id,empregado_id,status,resultado,aprovado_em').eq('empresa_id',emp).eq('competencia',primeiroDia(comp)))||[]},
    // 27/11 (supabase/069 e 070, já no banco): cadastro completo, parâmetros com vigência, lançamentos por competência e fechamento
    async empregadoCompleto(emp,id){return ck(await sb.from('pj_empregado').select('*').eq('empresa_id',emp).eq('id',id).maybeSingle())},
    async parametrosVigencia(emp){return ck(await sb.from('pj_parametro_vigencia').select('id,chave,valor,desde,motivo,criado_em').eq('empresa_id',emp).order('desde',{ascending:false}))||[]},
    async gravarParametro(emp,chave,valor,desde,motivo){return ck(await sb.from('pj_parametro_vigencia').insert({empresa_id:emp,chave:String(chave),valor,desde,motivo:String(motivo||'').trim()}))},
    async lancamentosDaCompetencia(emp,comp){return ck(await sb.from('pj_folha_lancamento').select('id,empregado_id,tipo,codigo,descricao,referencia,valor,origem').eq('empresa_id',emp).eq('competencia',primeiroDia(comp)).order('empregado_id'))||[]},
    async salvarLancamento(emp,empregadoId,comp,l){return ck(await sb.from('pj_folha_lancamento').insert({empresa_id:emp,empregado_id:empregadoId,competencia:primeiroDia(comp),tipo:l.tipo,codigo:String(l.codigo||'').trim(),descricao:String(l.descricao||'').trim(),referencia:l.referencia||null,valor:Math.round((+l.valor||0)*100)/100,origem:l.origem||'manual'}))},
    async apagarLancamento(emp,id){return ck(await sb.from('pj_folha_lancamento').delete().eq('empresa_id',emp).eq('id',id))},
    async competenciasFechadas(emp){return ck(await sb.from('pj_competencia_fechada').select('competencia,fechada_em').eq('empresa_id',emp).order('competencia',{ascending:false}))||[]},
    async fecharCompetencia(emp,comp){await ck(await sb.rpc('pj_fechar_competencia',{p_empresa:emp,p_competencia:primeiroDia(comp)}));return true},
    async reabrirCompetencia(emp,comp,motivo){await ck(await sb.rpc('pj_reabrir_competencia',{p_empresa:emp,p_competencia:primeiroDia(comp),p_motivo:String(motivo||'')}));return true},
    async reaberturas(emp){return ck(await sb.from('pj_competencia_reabertura').select('competencia,reaberta_em,motivo').eq('empresa_id',emp).order('reaberta_em',{ascending:false}))||[]},
    async empregadosFicha(emp){return ck(await sb.from('pj_empregado').select('id,nome,cargo,salario,admissao,desligamento').eq('empresa_id',emp).order('nome'))||[]},
    async salvarEmpregado(emp,e){const cpf=String(e.cpf||'').replace(/\D/g,'');return ck(await sb.from('pj_empregado').upsert({empresa_id:emp,nome:String(e.nome||'').trim(),cpf,cargo:String(e.cargo||''),salario:+e.salario,admissao:e.admissao,dependentes:+e.dependentes||0,vt_custo:+e.vt_custo||0,...camposNovosEmpregado(e)},{onConflict:'id'}))},
    async alertas(emp){return ck(await sb.from('pj_alerta').select('id,nivel,texto,criado_em,resolvido_em').eq('empresa_id',emp).order('criado_em',{ascending:false}))||[]},
    async relatorios(emp){return ck(await sb.from('pj_relatorio_mes').select('competencia,dados,enviado_em').eq('empresa_id',emp).order('competencia',{ascending:false}))||[]},
    async criarPassos(emp){return ck(await sb.rpc('pj_criar_passos',{emp}))},
    async concluirPasso(emp,passo,prova){await ck(await sb.rpc('pj_concluir_passo',{emp,p_passo:passo,p_prova:String(prova||'')}));return true},
    // Lança no livro do banco todos os lançamentos gerados pela conciliação. Devolve {ok, falhas:[{ref,motivo}]}; não para no primeiro erro.
    async lancarLote(emp,lancamentos,origem='conciliacao'){const res={ok:0,falhas:[]};
      for(const l of lancamentos){try{await ck(await sb.rpc('pj_lancar',{emp,p_data:l.data,p_historico:l.historico,p_partidas:partidasParaBanco(l),p_origem:origem,p_ref:l.ref||null}));res.ok++}catch(e){res.falhas.push({ref:l.ref||l.historico,motivo:traduzErroPj(e)})}}
      return res},
    async guardarRelatorio(emp,comp,dados){return ck(await sb.from('pj_relatorio_mes').upsert({empresa_id:emp,competencia:primeiroDia(comp),dados},{onConflict:'empresa_id,competencia'}))},
    async guardarFolha(emp,empregadoId,comp,resultado,versaoRegras,status='sombra'){if(!['rascunho','sombra'].includes(status))throw new Error('status de folha inválido para salvar');
      return ck(await sb.from('pj_folha_mes').upsert({empresa_id:emp,empregado_id:empregadoId,competencia:primeiroDia(comp),resultado,versao_regras:versaoRegras,status},{onConflict:'empregado_id,competencia'}))},
    async designarContador(emp,userId){await ck(await sb.rpc('pj_designar_contador',{emp,p_user:userId}));return true},
    async removerContador(emp,userId){await ck(await sb.rpc('pj_remover_contador',{emp,p_user:userId}));return true},
    async aprovarFolha(folhaId){await ck(await sb.rpc('pj_aprovar_folha',{p_folha:folhaId}));return true},
    // 055: diagnóstico fiscal e estado da baixa
    async guardarDiagnostico(emp,entrada,r){return ck(await sb.rpc('pj_guardar_diagnostico',{emp,p_entrada:entrada||{},p_nivel:r.nivel,p_recomendacao:r.recomendacao,p_horas:(r.orcamentoRegularizacao&&r.orcamentoRegularizacao.horasEstimadas)||0,p_resultado:{achados:r.achados,mensagem:r.mensagem,totalDasAtrasado:r.totalDasAtrasado}}))},
    async diagnosticos(emp){return ck(await sb.from('pj_diagnostico').select('id,nivel,recomendacao,horas_estimadas,criado_em').eq('empresa_id',emp).order('criado_em',{ascending:false}).limit(5))||[]},
    async baixaFeitos(emp){const r=ck(await sb.from('pj_baixa').select('feitos').eq('empresa_id',emp).maybeSingle());return (r&&r.feitos)||[]},
    async baixaMarcar(emp,passo,feito){return ck(await sb.rpc('pj_baixa_marcar',{emp,p_passo:passo,p_feito:!!feito}))||[]},
    // ===== 072: plano de contas por empresa
    async planoDaEmpresa(emp){return ck(await sb.from('pj_conta_empresa').select('codigo,nome,grupo,natureza,origem,ativa').eq('empresa_id',emp).order('codigo'))||[]},
    async abrirConta(emp,codigo,nome){await ck(await sb.rpc('pj_abrir_conta',{emp,p_codigo:String(codigo||'').trim(),p_nome:String(nome||'').trim()}));return true},
    async desativarConta(emp,codigo){await ck(await sb.rpc('pj_desativar_conta',{emp,p_codigo:codigo}));return true},
    async sincronizarPlano(emp){return ck(await sb.rpc('pj_sincronizar_plano',{emp}))},
    // ===== 073 e 075: tabelas legais com vigência (leitura)
    async simplesFaixaEm(anexo,rbt12,data){const r=ck(await sb.rpc('pj_simples_faixa_em',{p_anexo:anexo,p_rbt12:+rbt12,p_data:data}));return Array.isArray(r)?r[0]||null:r},
    async parametroLegalEm(chave,data){return ck(await sb.rpc('pj_parametro_legal_em',{p_chave:chave,p_data:data}))},
    // DINHEIRO: tudo em REAIS com 2 casas (numeric(15,2)), padrão único desde a 079 (decisão D5: "real"). Nada de centavos inteiros aqui.
    // ===== 074: livro imutável (duas datas, chave de idempotência, estorno, período fechado com selo) e consultas
    async lancar(emp,l){return ck(await sb.rpc('pj_lancar',{emp,p_data:l.data,p_historico:l.historico,p_partidas:partidasParaBanco(l),p_origem:l.origem||'manual',p_ref:l.ref||null,p_data_caixa:l.dataCaixa||null,p_chave_idem:l.chaveIdem||null}))},
    async estornar(emp,lancamento,data,motivo){return ck(await sb.rpc('pj_estornar',{emp,p_lancamento:lancamento,p_data:data,p_motivo:String(motivo||'')}))},
    async fecharPeriodo(emp,periodo){return ck(await sb.rpc('pj_fechar_periodo',{emp,p_periodo:primeiroDia(periodo)}))},
    async reabrirPeriodo(emp,periodo,motivo){await ck(await sb.rpc('pj_reabrir_periodo',{emp,p_periodo:primeiroDia(periodo),p_motivo:String(motivo||'')}));return true},
    async verificarSelo(emp,periodo){return ck(await sb.rpc('pj_verificar_selo',{emp,p_periodo:primeiroDia(periodo)}))},
    async periodosFechados(emp){return ck(await sb.from('pj_periodo_livro').select('periodo,selo,qtd_lancamentos,fechado_em').eq('empresa_id',emp).order('periodo',{ascending:false}))||[]},
    async balancete(emp,de,ate){return ck(await sb.rpc('pj_balancete',{emp,p_de:de,p_ate:ate}))||[]},
    async balanceteConfere(emp,de,ate){const r=ck(await sb.rpc('pj_balancete_confere',{emp,p_de:de,p_ate:ate}));return Array.isArray(r)?r[0]||null:r},
    async razao(emp,conta,de,ate){return ck(await sb.rpc('pj_razao',{emp,p_conta:conta,p_de:de,p_ate:ate}))||[]},
    async dre(emp,de,ate){return ck(await sb.rpc('pj_dre',{emp,p_de:de,p_ate:ate}))||[]},          // por COMPETÊNCIA
    async fluxoCaixa(emp,de,ate){return ck(await sb.rpc('pj_fluxo_caixa',{emp,p_de:de,p_ate:ate}))||[]},   // por data de CAIXA: nunca somar com a DRE
    async auditarLivro(emp){return ck(await sb.rpc('pj_auditar_livro',{emp}))||[]},
    // ===== 083 a 091 (28/11/2026): Simples 2026 e teto do ISS, auditor de notas, folha por rubrica, conciliação, checklist, relatórios, IBS e CBS, anomalias
    async aliquotaEfetiva(anexo,rbt12,data){return ck(await sb.rpc('pj_simples_aliquota_efetiva',{p_anexo:anexo,p_rbt12:rbt12,p_data:data}))},
    async partilhaEfetiva(anexo,rbt12,data){return ck(await sb.rpc('pj_simples_partilha_efetiva',{p_anexo:anexo,p_rbt12:rbt12,p_data:data}))||[]},
    async issNoSublimite(anexo,rbt12,data){return ck(await sb.rpc('pj_simples_iss_sublimite',{p_anexo:anexo,p_rbt12:rbt12,p_data:data}))},
    async auditarFolha(emp){return ck(await sb.rpc('pj_auditar_folha',{emp}))||[]},
    async semearRubricas(emp){return ck(await sb.rpc('pj_semear_rubricas',{emp}))},
    async ajustarRubrica(emp,codigo,cp,irrf,fgts,fatorR){return ck(await sb.rpc('pj_ajustar_rubrica',{emp,p_codigo:codigo,p_cp:cp,p_irrf:irrf,p_fgts:fgts,p_fator_r:fatorR}))},
    async rubricas(emp){return ck(await sb.from('pj_rubrica').select('codigo,descricao,tp_rubr,nat_rubr,cod_inc_cp,cod_inc_irrf,cod_inc_fgts,compoe_fator_r,a_conferir').eq('empresa_id',emp).order('codigo'))||[]},
    async itensDaFolha(emp,comp){return ck(await sb.from('pj_folha_item').select('origem,origem_id,empregado_id,tipo,status,natureza,cod,descricao,referencia,valor').eq('empresa_id',emp).eq('competencia',primeiroDia(comp)).order('empregado_id'))||[]},
    async provisoesTrabalhistas(emp,ate){return ck(await sb.rpc('pj_provisoes_trabalhistas',{emp,p_ate:ate}))||[]},
    async remuneracaoFatorR(emp,de,ate){return ck(await sb.rpc('pj_folha_remuneracao_fator_r',{emp,p_de:de,p_ate:ate}))||[]},
    async conciliar(emp,itemId,destinos){return ck(await sb.rpc('pj_conciliar',{emp,p_item:itemId,p_destinos:destinos}))},
    async desfazerConciliacao(emp,id,motivo){return ck(await sb.rpc('pj_desfazer_conciliacao',{emp,p_conciliacao:id,p_motivo:motivo}))},
    async conciliacoes(emp,itemId){return ck(await sb.from('pj_conciliacao').select('id,extrato_item_id,documento_id,lancamento_id,valor,criado_em,desfeita_em,desfeita_motivo').eq('empresa_id',emp).eq('extrato_item_id',itemId).order('criado_em'))||[]},
    async movimentosPendentes(emp){return ck(await sb.from('pj_extrato_item').select('id,data,valor,descricao,status').eq('empresa_id',emp).in('status',['pendente','sugerido']).order('data'))||[]},
    async sugerirClassificacao(emp,itemId){const r=ck(await sb.rpc('pj_sugerir_classificacao',{emp,p_item:itemId}));return Array.isArray(r)?r[0]||null:r},
    async checklistFechamento(emp,periodo){return ck(await sb.rpc('pj_checklist_fechamento',{emp,p_periodo:primeiroDia(periodo)}))||[]},
    async balanceteSintetico(emp,de,ate){return ck(await sb.rpc('pj_balancete_sintetico',{emp,p_de:de,p_ate:ate}))||[]},
    async balanceteRapido(emp,de,ate){return ck(await sb.rpc('pj_balancete_rapido',{emp,p_de:de,p_ate:ate}))||[]},
    async balanceteComparativo(emp,mes){return ck(await sb.rpc('pj_balancete_comparativo',{emp,p_mes:primeiroDia(mes)}))||[]},
    async resultadoMensal(emp,ano){return ck(await sb.rpc('pj_resultado_mensal',{emp,p_ano:ano}))||[]},
    async caixaAIntegrarDez2026(emp){return ck(await sb.rpc('pj_caixa_a_integrar_dez2026',{emp}))||[]},
    async opcaoIbsCbs(emp,semestre,regime){return ck(await sb.rpc('pj_opcao_ibs_cbs',{emp,p_semestre:semestre,p_regime:regime}))},
    async cancelarOpcaoIbsCbs(emp,semestre){return ck(await sb.rpc('pj_cancelar_opcao_ibs_cbs',{emp,p_semestre:semestre}))},
    async regimeIbsCbs(emp,data){return ck(await sb.rpc('pj_regime_ibs_cbs',{emp,p_data:data}))},
    async detectarAnomalias(emp,de,ate){return ck(await sb.rpc('pj_detectar_anomalias',{emp,p_de:de,p_ate:ate}))||[]},
    async revogarAcessosContador(userId){return ck(await sb.rpc('pj_revogar_acessos_contador',{p_user:userId}))||[]},
    // ===== 076: bancos, extrato, transferência, lucros e encerramento
    async contasBancarias(emp){return ck(await sb.from('pj_conta_bancaria').select('id,conta_codigo,tipo,banco_codigo,agencia,numero,apelido,ativa').eq('empresa_id',emp).order('apelido'))||[]},
    async salvarContaBancaria(emp,c){return ck(await sb.from('pj_conta_bancaria').insert({empresa_id:emp,conta_codigo:c.contaCodigo,tipo:c.tipo||'banco',banco_codigo:c.bancoCodigo||null,agencia:c.agencia||null,numero:c.numero||null,apelido:String(c.apelido||'').trim()}))},
    async registrarImportacao(emp,i){return ck(await sb.from('pj_importacao_extrato').insert({empresa_id:emp,conta_bancaria_id:i.contaBancariaId,arquivo_hash:i.arquivoHash,periodo_de:i.de,periodo_ate:i.ate,saldo_final_informado:i.saldoFinal==null?null:Math.round(i.saldoFinal*100)/100,qtd_movimentos:i.qtd||0}))},
    async conferirSaldoExtrato(importacao){const r=ck(await sb.rpc('pj_conferir_saldo_extrato',{p_importacao:importacao}));return Array.isArray(r)?r[0]||null:r},
    async parearTransferencia(emp,saida,entrada){return ck(await sb.rpc('pj_parear_transferencia',{emp,p_saida:saida,p_entrada:entrada}))},
    async lucroDisponivel(emp,ate){return ck(await sb.rpc('pj_lucro_disponivel',{emp,p_ate:ate}))},
    async distribuirLucro(emp,d){return ck(await sb.rpc('pj_distribuir_lucro',{emp,p_socio:d.socioId,p_competencia:primeiroDia(d.competencia),p_data_pagamento:d.dataPagamento,p_valor:Math.round(d.valor*100)/100,p_tipo_isencao:d.tipoIsencao||'contabil',p_conta_bancaria:d.contaBancaria,p_ata_ref:String(d.ataRef||''),p_retencao:Math.round((d.retencao||0)*100)/100,p_motivo_sem_retencao:d.motivoSemRetencao||null,p_motivo_excesso:d.motivoExcesso||null}))},
    async distribuicoes(emp){return ck(await sb.from('pj_distribuicao_lucro').select('id,socio_id,competencia,data_pagamento,valor,tipo_isencao,retencao,alerta_retencao,ata_ref').eq('empresa_id',emp).order('data_pagamento',{ascending:false}))||[]},
    async encerrarExercicio(emp,ano){return ck(await sb.rpc('pj_encerrar_exercicio',{emp,p_ano:+ano}))},
    async desfazerEncerramento(emp,ano,motivo){return ck(await sb.rpc('pj_desfazer_encerramento',{emp,p_ano:+ano,p_motivo:String(motivo||'')}))},
    async exerciciosEncerrados(emp){return ck(await sb.from('pj_exercicio_encerrado').select('ano,lancamento_id,resultado,encerrado_em').eq('empresa_id',emp).order('ano',{ascending:false}))||[]},
    // ===== 080: De/Para dos eventos contábeis (regra em dados) e lançamento por evento
    async eventosContabeis(){return ck(await sb.from('pj_evento_contabil').select('codigo,versao,nome,origem').order('nome'))||[]},
    async camposDoEvento(codigo){const l=ck(await sb.from('pj_evento_contabil_linha').select('conta,campo,obrigatoria,ordem,lado').eq('codigo',codigo).order('ordem'))||[];const campos=[],vistos={};
      for(const x of l){if(!vistos[x.campo]){vistos[x.campo]=1;campos.push({campo:x.campo,obrigatoria:x.obrigatoria})}if(String(x.conta).startsWith('@')){const v=String(x.conta).slice(1);if(!vistos[v]){vistos[v]=1;campos.push({campo:v,conta:true,obrigatoria:true})}}}return campos},
    async contabilizar(emp,evento,data,valores,ref,chaveIdem){return ck(await sb.rpc('pj_contabilizar',{emp,p_evento:evento,p_data:data,p_valores:valores||{},p_historico:null,p_ref:ref||null,p_chave_idem:chaveIdem||null}))},
    async lancamentos(emp,de,ate){return ck(await sb.from('pj_lancamento').select('id,exercicio,numero,data,data_caixa,historico,origem,estorna_id,pj_partida(conta,debito,credito)').eq('empresa_id',emp).gte('data',de).lte('data',ate).order('exercicio').order('numero'))||[]},
    // ===== 075: parâmetros legais do ano vindos do banco, aplicados ao motor (INSS, IRRF com a redução da Lei 15.270, salário mínimo, salário-família, VT, FGTS)
    async parametrosLegaisDoAno(ano){const d=ano+'-06-30',g=async k=>ck(await sb.rpc('pj_parametro_legal_em',{p_chave:k,p_data:d})),sm=await g('salario_minimo'),inss=await g('inss_empregado'),sf=await g('salario_familia'),vt=await g('vale_transporte'),fg=await g('fgts'),ir=await g('irrf_mensal');
      if(![sm,inss,sf,vt,fg,ir].every(Boolean))throw new Error('parâmetros legais de '+ano+' não cadastrados no banco');
      return {folha:{sm:sm.valor,teto:inss.teto,inss:inss.faixas,depIR:ir.deducao_dependente,sfLimite:sf.limite,sfCota:sf.cota,vtPct:vt.pct_desconto_max,fgts:fg.aliquota,fonte:'parâmetros legais do banco (pj_parametro_legal)',conferido:'vigência de '+ano},ir}},
    async aplicaParametrosLegais(ano){const p=await this.parametrosLegaisDoAno(ano);if(typeof registraTabelaFolha==='function')registraTabelaFolha(ano,p.folha);if(typeof aplicaTabelaIR==='function')aplicaTabelaIR(p.ir);return p},
    // ===== 082: cálculos de férias, 13º, rescisão, complementar e RPA gravados (rascunho/sombra; o contador aprova; aprovado não muda)
    async salvarCalculo(emp,empregado,c){if(!['ferias','decimo_1','decimo_2','rescisao','complementar','rpa'].includes(c.tipo))throw new Error('tipo de cálculo inválido');const st=c.status||'sombra';if(!['rascunho','sombra'].includes(st))throw new Error('status de cálculo inválido para salvar');
      return ck(await sb.from('pj_folha_calculo').insert({empresa_id:emp,empregado_id:empregado,tipo:c.tipo,competencia:primeiroDia(c.competencia),referencia:String(c.referencia||''),resultado:c.resultado,versao_regras:c.versaoRegras,bruto:Math.round((+c.bruto||0)*100)/100,liquido:Math.round((+c.liquido||0)*100)/100,status:st}).select('id'))},
    async calculos(emp,comp){return ck(await sb.from('pj_folha_calculo').select('id,empregado_id,tipo,competencia,referencia,bruto,liquido,status,aprovado_em,pago_em').eq('empresa_id',emp).eq('competencia',primeiroDia(comp)).order('tipo'))||[]},
    async aprovarCalculo(id){await ck(await sb.rpc('pj_aprovar_calculo',{p_calculo:id}));return true},
    async pagarCalculo(id,data){await ck(await sb.rpc('pj_pagar_calculo',{p_calculo:id,p_data:data}));return true},
    // ===== 076: importar o extrato OFX no banco novo: hash do arquivo (o mesmo arquivo não entra duas vezes), movimentos pendentes sem repetir os já importados, saldo do banco guardado para conferir com o livro
    async importarExtrato(emp,contaBancariaId,texto,opts){opts=opts||{};const parse=opts.parse||(typeof parseOFX==='function'?parseOFX:null);if(!parse)throw new Error('leitor de OFX indisponível');const r=parse(texto);
      if(!r.transacoes||!r.transacoes.length)throw new Error((r.erros&&r.erros[0]&&r.erros[0].motivo)||'nenhuma transação encontrada no arquivo');
      const sha=opts.sha256||(async t=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')});
      const hash=await sha(String(texto)),ds=r.transacoes.map(x=>x.data).sort();
      const imp=ck(await sb.from('pj_importacao_extrato').insert({empresa_id:emp,conta_bancaria_id:contaBancariaId,arquivo_hash:hash,periodo_de:ds[0],periodo_ate:ds[ds.length-1],saldo_final_informado:r.saldoFinal==null?null:Math.round(r.saldoFinal*100)/100,qtd_movimentos:r.transacoes.length}).select('id'));
      const importacaoId=Array.isArray(imp)?imp[0].id:imp&&imp.id;
      const linhas=r.transacoes.map(x=>({empresa_id:emp,data:x.data,valor:Math.round(x.valor*100)/100,descricao:String(x.descricao||'').slice(0,200)||'sem descrição',id_banco:String(x.id),status:'pendente',conta_bancaria_id:contaBancariaId,importacao_id:importacaoId}));
      const novos=ck(await sb.from('pj_extrato_item').upsert(linhas,{onConflict:'empresa_id,id_banco,data,valor',ignoreDuplicates:true}).select('id'))||[];
      return {importacaoId,total:linhas.length,novos:novos.length,repetidos:linhas.length-novos.length,saldoFinal:r.saldoFinal,avisos:r.erros||[]}},
    // ===== 075: cadastro completo da folha
    async dependentes(emp,empregado){return ck(await sb.from('pj_dependente').select('id,nome,cpf,nascimento,tipo,deduz_irrf,salario_familia').eq('empresa_id',emp).eq('empregado_id',empregado).order('nome'))||[]},
    async salvarDependente(emp,empregado,d){const cpf=String(d.cpf||'').replace(/\D/g,'');return ck(await sb.from('pj_dependente').insert({empresa_id:emp,empregado_id:empregado,nome:String(d.nome||'').trim(),cpf:cpf||null,nascimento:d.nascimento,tipo:d.tipo,deduz_irrf:!!d.deduzIrrf,salario_familia:!!d.salarioFamilia}))},
    async apagarDependente(id){return ck(await sb.from('pj_dependente').delete().eq('id',id))},
    async historicoSalario(emp,empregado){return ck(await sb.from('pj_salario_historico').select('vigencia_inicio,valor,motivo').eq('empresa_id',emp).eq('empregado_id',empregado).order('vigencia_inicio',{ascending:false}))||[]},
    async novoSalario(emp,empregado,s){return ck(await sb.from('pj_salario_historico').insert({empresa_id:emp,empregado_id:empregado,vigencia_inicio:s.vigencia,valor:+s.valor,motivo:s.motivo||'reajuste'}))},
    // ===== 078: notas fiscais, recebimentos, regime do Simples, base segregada e apuração gravada
    async notas(emp,de,ate){return ck(await sb.from('pj_documento_fiscal').select('id,chave_acesso,tipo_operacao,incide_simples,serie,numero,data_emissao,data_competencia,status,valor_total,tomador_tipo,lancamento_id').eq('empresa_id',emp).gte('data_emissao',de).lte('data_emissao',ate).order('data_emissao',{ascending:false}))||[]},
    async rastroLancamento(emp,id){return ck(await sb.rpc('pj_rastro_lancamento',{emp,p_lancamento:id}))||[]},
    async lancarContaPagar(emp,c){return ck(await sb.rpc('pj_lancar_conta_pagar',{emp,p_fornecedor:c.fornecedor,p_documento:c.documento||null,p_vencimento:c.vencimento,p_competencia:c.competencia,p_valor:+c.valor,p_conta_despesa:c.contaDespesa}))},
    async pagarConta(emp,id,data,contaBanco){return ck(await sb.rpc('pj_pagar_conta',{emp,p_id:id,p_data_pagamento:data,p_conta_banco:contaBanco}))},
    async contasAPagar(emp){return ck(await sb.from('pj_conta_pagar').select('id,fornecedor,documento,vencimento,competencia,valor,conta_despesa,status,data_pagamento').eq('empresa_id',emp).order('vencimento'))||[]},
    async fluxoProjetado(emp,de,ate){return ck(await sb.rpc('pj_fluxo_projetado',{emp,p_de:de,p_ate:ate}))||[]},
    async designarAuditor(emp,userId,ate,motivo){return ck(await sb.rpc('pj_designar_auditor',{emp,p_user:userId,p_valido_ate:ate,p_motivo:motivo}))},
    async revogarAuditor(emp,userId){return ck(await sb.rpc('pj_revogar_auditor',{emp,p_user:userId}))},
    async auditores(emp){return ck(await sb.from('pj_auditor').select('id,user_id,valido_ate,motivo,criado_em,revogado_em').eq('empresa_id',emp).order('criado_em',{ascending:false}))||[]},
    async documentosDescartaveis(emp){return ck(await sb.rpc('pj_documentos_descartaveis',{emp}))||[]},
    async descartarDocumento(emp,id,motivo){return ck(await sb.rpc('pj_descartar_documento',{emp,p_id:id,p_motivo:motivo}))},
    async excecoes(){return ck(await sb.rpc('pj_excecoes'))||[]},
    async limitesSimples(emp,ano){return ck(await sb.rpc('pj_limites_simples',{emp,p_ano:+ano}))||[]},
    async adquirirImobilizado(emp,b){return ck(await sb.rpc('pj_adquirir_imobilizado',{emp,p_descricao:b.descricao,p_classe:b.classe||null,p_data:b.data,p_valor:+b.valor,p_conta_ativo:b.contaAtivo,p_conta_credito:b.contaCredito,p_taxa:b.taxa==null||b.taxa===''?null:+b.taxa,p_residual:+b.residual||0}))},
    async depreciarMes(emp,mes){return ck(await sb.rpc('pj_depreciar_mes',{emp,p_mes:primeiroDia(mes)}))},
    async imobilizado(emp,ate){return ck(await sb.rpc('pj_imobilizado_resumo',{emp,p_ate:ate}))||[]},
    async lancarDespesaAntecipada(emp,d){return ck(await sb.rpc('pj_lancar_despesa_antecipada',{emp,p_descricao:d.descricao,p_valor:+d.valor,p_data_pagamento:d.dataPagamento,p_meses:+d.meses,p_inicio:d.inicio,p_conta_despesa:d.contaDespesa,p_conta_credito:d.contaCredito}))},
    async apropriarAntecipadas(emp,mes){return ck(await sb.rpc('pj_apropriar_antecipadas',{emp,p_mes:primeiroDia(mes)}))},
    async implantarSaldos(emp,data,saldos){return ck(await sb.rpc('pj_implantar_saldos',{emp,p_data:data,p_saldos:saldos}))},
    async servicos(emp){return ck(await sb.from('pj_servico_empresa').select('ctribnac,nome,anexo,sujeito_fator_r,iss_fixo,cnae').eq('empresa_id',emp).order('ctribnac'))||[]},
    async gravarServico(emp,s){return ck(await sb.rpc('pj_gravar_servico',{emp,p_ctribnac:s.ctribnac,p_nome:s.nome,p_anexo:s.anexo,p_fator_r:!!s.fatorR,p_iss_fixo:!!s.issFixo,p_cnae:s.cnae||null}))},
    async sugerirConciliacao(emp,itemId){return ck(await sb.rpc('pj_sugerir_conciliacao',{emp,p_item:itemId}))||[]},
    async contratoSituacao(emp,ano){return ck(await sb.rpc('pj_contrato_situacao',{emp,p_ano:+ano}))||[]},
    async aceitarContrato(emp,modelo,nome,cpf,ano){return ck(await sb.rpc('pj_aceitar_contrato',{emp,p_modelo:modelo,p_nome:nome,p_cpf:cpf,p_ano:ano==null?null:+ano}))},
    async modelosContrato(){return ck(await sb.from('pj_contrato_modelo').select('id,tipo,versao,titulo,texto,hash_sha256').order('versao',{ascending:false}))||[]},
    async publicarContratoModelo(tipo,titulo,texto){return ck(await sb.rpc('pj_publicar_contrato_modelo',{p_tipo:tipo,p_titulo:titulo,p_texto:texto}))},
    async registrarAcesso(emp,tipo,ref,acao){return ck(await sb.rpc('pj_registrar_acesso',{emp,p_tipo:tipo,p_ref:ref,p_acao:acao}))},
    async abrirSolicitacao(emp,s){return ck(await sb.rpc('pj_abrir_solicitacao',{emp,p_origem:s.origem,p_referencia:s.referencia||null,p_assunto:s.assunto,p_mensagem:s.mensagem,p_competencia:s.competencia||null}))},
    async responderSolicitacao(emp,protocolo,mensagem,interno){return ck(await sb.rpc('pj_responder_solicitacao',{emp,p_protocolo:+protocolo,p_mensagem:mensagem,p_interno:!!interno}))},
    async resolverSolicitacao(emp,protocolo){return ck(await sb.rpc('pj_resolver_solicitacao',{emp,p_protocolo:+protocolo}))},
    async solicitacoes(emp){return ck(await sb.from('pj_solicitacao').select('id,protocolo,competencia,origem,assunto,status,sla_pausado_desde,pausa_total_seg,criado_em,resolvido_em').eq('empresa_id',emp).order('protocolo',{ascending:false}))||[]},
    async mensagensSolicitacao(id){return ck(await sb.from('pj_solicitacao_msg').select('autor,interno,mensagem,criado_em').eq('solicitacao_id',id).order('criado_em'))||[]},
    async importarHistorico(emp,meses,origem){return ck(await sb.rpc('pj_importar_historico',{emp,p_meses:meses,p_origem:origem||'importado_pgdas'}))},
    async rbt12Historico(emp,mes){const r=ck(await sb.rpc('pj_rbt12_historico',{emp,p_mes:primeiroDia(mes)}));return Array.isArray(r)?r[0]||null:r},
    async defisDados(emp,ano){return ck(await sb.rpc('pj_defis_dados',{emp,p_ano:+ano}))||[]},
    async buscarUsuario(email){return ck(await sb.rpc('pj_buscar_usuario',{p_email:email}))},
    async gerarTarefas(emp,mes){return ck(await sb.rpc('pj_gerar_tarefas',{emp,p_mes:primeiroDia(mes)}))},
    async atualizarTarefas(emp,mes){return ck(await sb.rpc('pj_atualizar_tarefas',{emp,p_mes:primeiroDia(mes)}))},
    async concluirTarefa(emp,id,dispensar,motivo){return ck(await sb.rpc('pj_concluir_tarefa',{emp,p_id:id,p_dispensar:!!dispensar,p_motivo:motivo||null}))},
    async tarefas(emp,mes){return ck(await sb.from('pj_tarefa').select('id,modelo,titulo,data_limite_legal,data_meta,status,concluida_automaticamente').eq('empresa_id',emp).eq('competencia',primeiroDia(mes)).order('data_meta'))||[]},
    async filaTarefas(){return ck(await sb.rpc('pj_fila_tarefas'))||[]},
    async registrarNotaTomada(emp,nota,contaDespesa,vencimento){return ck(await sb.rpc('pj_registrar_nota_tomada',{emp,p_nota:nota,p_conta_despesa:contaDespesa,p_vencimento:vencimento}))},
    async notasTomadas(emp){return ck(await sb.from('pj_nota_tomada').select('id,fornecedor_nome,serie,numero,data_competencia,valor,ret_irrf,ret_csll,ret_pis,ret_cofins,ret_inss,iss_retido').eq('empresa_id',emp).order('data_competencia',{ascending:false}))||[]},
    async concederPermissao(emp,userId,funcao){return ck(await sb.rpc('pj_conceder_permissao',{emp,p_user:userId,p_funcao:funcao}))},
    async revogarPermissao(emp,userId,funcao){return ck(await sb.rpc('pj_revogar_permissao',{emp,p_user:userId,p_funcao:funcao}))},
    async permissoes(emp){return ck(await sb.from('pj_permissao').select('user_id,funcao,criada_em,revogada_em').eq('empresa_id',emp).order('criada_em',{ascending:false}))||[]},
    async pessoasMascaradas(emp){return ck(await sb.rpc('pj_pessoas_mascaradas',{emp}))||[]},
    async reprocessarApuracao(emp,mes,motivo){return ck(await sb.rpc('pj_reprocessar_apuracao',{emp,p_periodo:primeiroDia(mes),p_motivo:motivo}))},
    async reprocessos(emp){return ck(await sb.from('pj_apuracao_reprocesso').select('periodo,status_apuracao,aliquota_antes,aliquota_depois,das_antes,das_depois,diferenca,resultado,motivo,criado_em').eq('empresa_id',emp).order('criado_em',{ascending:false}))||[]},
    async registrarNota(emp,nota,itens){return ck(await sb.rpc('pj_registrar_nota',{emp,p_nota:nota,p_itens:itens}))},
    async cancelarNota(emp,documento,motivo){await ck(await sb.rpc('pj_cancelar_documento',{emp,p_documento:documento,p_motivo:String(motivo||'')}));return true},
    async definirRegimeSimples(emp,ano,regime){await ck(await sb.rpc('pj_definir_regime_simples',{emp,p_ano:+ano,p_regime:regime}));return true},
    async regimeSimples(emp,ano){const r=ck(await sb.from('pj_simples_opcao').select('regime').eq('empresa_id',emp).eq('ano',+ano).maybeSingle());return (r&&r.regime)||'competencia'},
    async receitaSegregada(emp,de,ate){return ck(await sb.rpc('pj_receita_segregada',{emp,p_de:de,p_ate:ate}))||[]},
    async gravarApuracao(emp,a){return ck(await sb.from('pj_simples_apuracao').insert({empresa_id:emp,periodo:primeiroDia(a.periodo),status:a.status||'sombra',regime:a.regime,receita_mes:Math.round(a.receitaMes*100)/100,rbt12:Math.round(a.rbt12*100)/100,folha12:Math.round(a.folha12*100)/100,fator_r:a.fatorR,anexo:a.anexo,faixa:a.faixa,vigencia_tabela:a.vigenciaTabela,aliquota_efetiva:a.aliquotaEfetiva,valor_das:Math.round(a.valorDas*100)/100,reparticao:a.reparticao||{},versao_regras:a.versaoRegras}).select('id'))},
    async conferirApuracao(emp,apuracao,valorReferencia,fonte,explicacao){return ck(await sb.from('pj_simples_conferencia').insert({empresa_id:emp,apuracao_id:apuracao,valor_referencia:Math.round(valorReferencia*100)/100,fonte,explicacao:explicacao||null}))},
    async inssOutroVinculo(emp,empregado){return ck(await sb.from('pj_inss_outro_vinculo').select('competencia,remuneracao_outro,inss_outro,origem').eq('empresa_id',emp).eq('empregado_id',empregado).order('competencia',{ascending:false}))||[]},
    async salvarInssOutroVinculo(emp,empregado,v){return ck(await sb.from('pj_inss_outro_vinculo').upsert({empresa_id:emp,empregado_id:empregado,competencia:primeiroDia(v.competencia),remuneracao_outro:+v.remuneracao,inss_outro:+v.inss,origem:v.origem||'declaracao_do_empregado'},{onConflict:'empregado_id,competencia'}))}
  }}
if(typeof module!=='undefined')module.exports={criaDados,traduzErroPj,partidasParaBanco,primeiroDia,camposNovosEmpregado};
