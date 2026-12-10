// Cadastro da empresa e Parâmetros (01/12/2026, Demerval e o contador consultor). Campos tirados do estudo das telas do Domínio
// (projeto/folha-completa/comparacao/dominio-controle.md). Formato: "Rótulo~tipo" separados por "|".
// Tipos: s = sim/não, d = data, m = mês, t = texto longo, p = percentual, {a;b} = lista.
(function(){
const S=(titulo,campos)=>({titulo,campos});
const sn=l=>l.split('|').map(x=>x+'~s').join('|');
const FICHA={
cadastro:[
 {id:'empresa',nome:'Empresa',secoes:[
  S('Identificação','Código|Tipo de inscrição~{CNPJ;CPF;CEI}|CNPJ|Apelido|Nome|Razão social|Nome fantasia|Natureza jurídica'),
  S('Endereço','Tipo do endereço|Endereço|Número|Bairro|Complemento|Código do município|Município|UF|País|CEP|Caixa postal'),
  S('Contato','DDD|Fone|Fax|E-mail|Página na internet'),
  S('Inscrições','Inscrição estadual|Inscrição estadual de substituição tributária|Inscrição municipal|Inscrição Suframa|Inscrição na Junta Comercial|Data do registro na Junta~d|CNPJ de produtor rural'),
  S('Vínculo e situação','Contador|Início das atividades~d|Cliente desde~d|Situação|Data da situação~d|Motivo da situação|Duração do contrato|Data da duração~d|Foro / comarca|Outro registro~s')]},
 {id:'atividades',nome:'Atividades',lista:'cnaes',secoes:[S('Atividade','CNAE principal|Descrição da atividade principal|CNAE 2.3|CAE|Ramo de atividade|Objeto social~t')]},
 {id:'responsavel',nome:'Responsável Legal',secoes:[
  S('Pessoa','CPF do responsável|Nome do responsável|Qualificação|Cargo|Nacionalidade|Identidade profissional|Profissão|Estado civil|E-mail do responsável'),
  S('Endereço residencial','Endereço do responsável|Número da residência|Complemento da residência|Bairro do responsável|Cidade do responsável|UF do responsável|CEP do responsável'),
  S('Documento e assinatura','RG|Órgão emissor|UF do RG|Data de emissão do RG~d|Possui certificado para a Junta Comercial~s|Tem assinatura digital do responsável~s|É o responsável nas bases da Receita~s')]},
 {id:'registro',nome:'Registro',inativa:true},
 {id:'socios',nome:'Quadro Societário',lista:'socios',secoes:[]},
 {id:'observacoes',nome:'Observações',secoes:[S('Anotações por área','Geral~t|Societário~t|Contábil~t|Fiscal~t|Pessoal~t|Contatos~t')]},
 {id:'certificado',nome:'Autenticação',nota:'Aqui ficam só os dados do certificado digital. Senha, arquivo do certificado e chaves da Receita Integra não são pedidos nem guardados nesta tela.',secoes:[
  S('Certificado da empresa','Tipo do certificado~{A1;A3}|Nome do certificado|Emitido para|Emitido por|Válido de~d|Válido até~d')]},
 {id:'transmissora',nome:'Empresa Transmissora',secoes:[S('Dados que saem nos informativos e guias federais','CNPJ da empresa transmissora|Razão social da transmissora')]}
],
parametros:[
 {id:'p-geral',nome:'Geral',subs:[
  {id:'esocial',nome:'e-Social',subs:[
   {id:'envio',nome:'Configurações de Envio',subs:[
    {id:'envio-geral',nome:'Geral',secoes:[
     S('Geral','Gerar eSocial~s|Tipo de ambiente~{Ambiente de teste;Ambiente Oficial}|Empresa já enviada anteriormente~s|Competência de início da utilização nesse banco de dados~m|Certificado digital~{Empresa;Contador}|Código do contador|Contador|Tipo de centralização|Código da empresa centralizadora|Empresa centralizadora|Tipo de inscrição do transmissor~{C.N.P.J;C.P.F}|Inscrição do transmissor|Possui a empresa centralizadora em outro banco de dados~s|Não enviar eventos ao eSocial a partir de~d')]},
    {id:'faseamento',nome:'Faseamento',secoes:[
     S('Faseamento','Grupo de faseamento|Início das tabelas~d|Início dos não periódicos~d|Início dos periódicos~d|Início de SST~d|RPPS~s|Não enviar automaticamente não periódicos a partir de~d')]},
    {id:'sst',nome:'SST',secoes:[
     S('SST','Não enviar SST pela Folha a partir de~d|Vincular outro responsável pelo SST~s|Certificado usado no SST~{Do responsável;Da empresa}|Código do responsável pelo SST|Enviar S-2210~s|Enviar S-2220~s|Enviar S-2221~s|Enviar S-2240~s')]}]},
   {id:'es-geral',nome:'Geral',secoes:[
    S('Classificação e forma da empresa','Classificação tributária|Cooperativa~s|Construtora~s|Optou pelo registro eletrônico de empregados~s|Acordo internacional para isenção de multa~s|Produtor rural~s|Sem fins lucrativos~s|Entidade educativa ou desportiva (aprendiz)~s|Trabalho temporário~s|FUNRURAL sobre a folha~s|Módulo Web Simplificado ME/EPP~s|Número do registro no MTE|eSocial doméstico: tipo|eSocial doméstico: código|Situação especial')]},
   {id:'beneficente',nome:'Entidade beneficente',inativa:true},
   {id:'contratacoes',nome:'Contratações',secoes:[S('Contratações','Contratação de pessoa com deficiência~{Cumpre a cota;Dispensada}|Número do processo')]},
   {id:'orgaos',nome:'Órgãos Públicos',inativa:true}]},
  {id:'calculo',nome:'Cálculo',vigencia:true,secoes:[
  S('Regras gerais','Centavos do INSS e do FGTS~{Cortar, como no eSocial;Arredondar}|Competência atual~m|Tipo de folha atual|Usa rubricas da empresa~s|Empresa-base das rubricas|Discriminar DSR~s|Lançamento de horas~{Horas e minutos;Centesimal}|Proporcionalidade~{Sempre 30 dias;Dias do mês}|Salário proporcional no mês da alteração salarial~s|Proporcionalizar carga horária por alteração cadastral a partir de~d|Tributos federais conforme a DCTFWeb a partir de~d|INSS de múltiplos vínculos antes de 02/2020~s'),
  S('Trabalha com',sn('Folha de professores|Agente público|Folha semanal|Rateio por serviço')+'|Rateio a partir de~d|Tipo de rateio')]},
  {id:'unidade',nome:'Unidade de Cálculo',vigencia:true,secoes:[
   S('Vigência','Descrição da vigência|Conforme~{Unidade das rubricas;Categoria}'),
   S('Unidade por categoria','Mensalistas~{Dias;Horas}|Semanalistas~{Dias;Horas}|Tarefeiros~{Dias;Horas}|Diaristas~{Dias;Horas}|Comissionados~{Dias;Horas}|Contribuintes~{Dias;Horas}')]},
  {id:'personaliza',nome:'Personaliza',subs:[
   {id:'opcoes',nome:'Opções',subs:[
    {id:'op-geral',nome:'Geral',secoes:[S('Geral',sn('Salário abaixo do piso|Rubricas por serviço|Datas nas faltas parciais|Período por sindicato para a convenção|Dias do mês no estágio|Compensação do sábado|PLR para demitido|Remuneração integral de contribuinte no início ou retorno de afastamento')+'|Centros de custo~{Analítico;Sintético}|Limite de estagiários por supervisor|Diárias: base|Diárias não tributáveis a partir de~d|Crédito do Trabalhador: rubricas de desconto compulsório')]},
    {id:'op-dsr',nome:'DSR',secoes:[S('DSR',sn('Competência da falta|Mesma semana|Dia de folga da jornada|Feriados|Afastamento por doença|1/6 para horista, diarista variável e intermitente'))]},
    {id:'op-sf',nome:'Salário Família',secoes:[S('Salário-família',sn('Doméstico em licença-maternidade|Descontos maiores que os proventos|Ausência justificada|Diferença|Retroativo na compensação|Intermitente sem cálculo|Retorno em até 15 dias|Horista variável'))]},
    {id:'op-enc',nome:'Encargos',secoes:[S('Encargos','Alíquota de INSS de autônomo cooperado~p|Limitar Terceiros a 20 salários mínimos~s|Limitar Terceiros a partir de~d|'+sn('INSS de 8% no rural por prazo determinado|Redução do Sistema S (MP 932)|Carnê-Leão pelo CPF do responsável (CEI)|Somar encargos complementar e convenção abaixo do mínimo|IRRF de RPA de MEI|IRRF de autônomo de condomínio|Redução da Lei 15.270/2025 no IRRF da diferença de 13º|Rateio por serviço|Horas de repouso indenizado|Contribuintes no início ou retorno de afastamento|Multa de estabilidade|INSS de férias por outras bases|Categorias SEFIP 17, 18, 24 e 25|INSS do 13º proporcional ao período no Simples')+'|INSS do 13º~{Com desoneração;Sem desoneração}')]},
    {id:'op-resc',nome:'Rescisão',secoes:[S('Rescisão','Proporcionalidade~{Dias do mês;30 dias}|'+sn('Multa do art. 477, § 8º|Aviso indenizado no salário-família|Data de rescisão nos motivos 6 e 27 para o CAGED|Multa de estabilidade de acidente|Aviso indenizado na SEFIP|Multa dos arts. 479 e 480 proporcional|Indenização do temporário|Aviso por acordo pela metade|Base de FGTS do aviso separada|Não deduzir FGTS negativo|Aposentadoria')+'|Base de FGTS separada a partir de~d|Intermitente (3 opções, a detalhar)~t')]},
    {id:'op-afa',nome:'Afastamentos',secoes:[S('Afastamentos',sn('Dilatar contrato de experiência|Médias do primeiro afastamento|Alteração retroativa em afastamento por doença|90 dias do serviço militar|Motivos 3, 6, 17 e 18 em qualquer data|Cinco meses de estabilidade na licença-maternidade|Licença-maternidade em MEI|Dias úteis na licença-paternidade|Intermitente com pagamento pela empresa'))]},
    {id:'op-hn',nome:'Hora Noturna',secoes:[S('Hora noturna','Pelo horário do empregado a partir de~d|Início|Fim|Súmula 60 do TST~s|Jornada só noturna~s')]},
    {id:'op-sind',nome:'Contribuições ao Sindicato',secoes:[S('Sindicato',sn('Diferença por alteração ou antecipação|Comissionado pelo mês anterior|Médias de férias|Professor aulista|Horistas com 30 dias'))]},
    {id:'op-out',nome:'Outros',secoes:[S('Integrações',sn('DARF da DCTFWeb pela API Integra Contador|Lançamento de rubricas por API|Consulta do Crédito do Trabalhador por API na rescisão')+'|Certificado usado nas consultas~{Empresa;Contador}')]}]},
   {id:'aviso',nome:'Aviso Prévio / Covid-19',secoes:[
    S('Aviso prévio','Início do cálculo proporcional~d|Motivos de demissão que geram o acréscimo~t|Projeção como dias trabalhados~s|Dias acrescidos nos avos de 13º e férias~s|Dilatar pelos dias afastados~s'),
    S('Covid-19',sn('Salário diário|Indenização de garantia provisória no motivo 10|Indenização de garantia provisória no motivo 23|Salário-família na redução|Adicionais na indenização|Adicionais na ajuda compensatória de 30%|Postergar estabilidade|Insalubridade na redução|Compensação previdenciária desde 07/2020|Antecipação ou gratificação na redução|Suspensão dilata o período aquisitivo|Salário-família na suspensão|Avos indenizados|13º sobre salário reduzido'))]},
   {id:'datapag',nome:'Data de Pagamento',subs:[
    {id:'dp-emp',nome:'Empregados',secoes:[S('Folha mensal','Folha mensal: mês do pagamento~{Mesmo mês;Mês seguinte}|Folha mensal: forma de vencimento|Folha mensal: total de dias|Folha mensal: antecipar se cair no sábado~s'),
     S('Adiantamento','Adiantamento: mês do pagamento~{Mesmo mês;Mês seguinte}|Adiantamento: forma de vencimento|Adiantamento: total de dias|Adiantamento: antecipar se cair no sábado~s'),
     S('Participação nos lucros','Participação nos lucros: mês do pagamento~{Mesmo mês;Mês seguinte}|Participação nos lucros: forma de vencimento|Participação nos lucros: total de dias|Participação nos lucros: antecipar se cair no sábado~s'),
     S('13º adiantamento','13º adiantamento: mês do pagamento~{Mesmo mês;Mês seguinte}|13º adiantamento: forma de vencimento|13º adiantamento: total de dias|13º adiantamento: antecipar se cair no sábado~s'),
     S('13º integral fora de dezembro','13º integral fora de dezembro: mês do pagamento~{Mesmo mês;Mês seguinte}|13º integral fora de dezembro: forma de vencimento|13º integral fora de dezembro: total de dias|13º integral fora de dezembro: antecipar se cair no sábado~s'),
     S('13º integral','13º integral: mês do pagamento~{Mesmo mês;Mês seguinte}|13º integral: forma de vencimento|13º integral: total de dias|13º integral: antecipar se cair no sábado~s')]},
    {id:'dp-est',nome:'Estagiários',secoes:[S('Folha mensal','Folha mensal: mês do pagamento~{Mesmo mês;Mês seguinte}|Folha mensal: forma de vencimento|Folha mensal: total de dias|Folha mensal: antecipar se cair no sábado~s'),
     S('Adiantamento','Adiantamento: mês do pagamento~{Mesmo mês;Mês seguinte}|Adiantamento: forma de vencimento|Adiantamento: total de dias|Adiantamento: antecipar se cair no sábado~s'),
     S('Participação nos lucros','Participação nos lucros: mês do pagamento~{Mesmo mês;Mês seguinte}|Participação nos lucros: forma de vencimento|Participação nos lucros: total de dias|Participação nos lucros: antecipar se cair no sábado~s'),
     S('13º adiantamento','13º adiantamento: mês do pagamento~{Mesmo mês;Mês seguinte}|13º adiantamento: forma de vencimento|13º adiantamento: total de dias|13º adiantamento: antecipar se cair no sábado~s'),
     S('13º integral fora de dezembro','13º integral fora de dezembro: mês do pagamento~{Mesmo mês;Mês seguinte}|13º integral fora de dezembro: forma de vencimento|13º integral fora de dezembro: total de dias|13º integral fora de dezembro: antecipar se cair no sábado~s'),
     S('13º integral','13º integral: mês do pagamento~{Mesmo mês;Mês seguinte}|13º integral: forma de vencimento|13º integral: total de dias|13º integral: antecipar se cair no sábado~s')]},
    {id:'dp-con',nome:'Contribuintes',secoes:[S('Folha mensal','Folha mensal: mês do pagamento~{Mesmo mês;Mês seguinte}|Folha mensal: forma de vencimento|Folha mensal: total de dias|Folha mensal: antecipar se cair no sábado~s'),
     S('Adiantamento','Adiantamento: mês do pagamento~{Mesmo mês;Mês seguinte}|Adiantamento: forma de vencimento|Adiantamento: total de dias|Adiantamento: antecipar se cair no sábado~s'),
     S('PLR','PLR: mês do pagamento~{Mesmo mês;Mês seguinte}|PLR: forma de vencimento|PLR: total de dias|PLR: antecipar se cair no sábado~s')]},
    {id:'dp-res',nome:'Rescisão',secoes:[S('Data de pagamento da rescisão',sn('Sábado é dia útil|Antecipar no contrato antecipado pelo empregador|Motivo 43 no 10º dia útil|Prorrogar se cair em fim de semana ou feriado'))]}]}]},
  {id:'informacoes',nome:'Informações',secoes:[S('Informações',sn('Adquire produção rural|Comercializa produção rural')+'|Comercializa a partir de~d|'+sn('Importar nota com CPF para a SEFIP|Tomador de serviços|Prestador de serviços (retenção de 11%)|Recursos de clube de futebol')+'|Tipo do recurso de clube de futebol')]}]},
 {id:'regime',nome:'Regime',vigencia:true,subs:[
  {id:'rg-geral',nome:'Geral',secoes:[
  S('Enquadramento','Descrição da vigência|Regime~{Microempresa;EPP;Normal;Outro}|Simples Federal até 06/2007~s|Simples Nacional~{Optante, Anexos I a III e V;Optante, Anexo IV;Não optante}|INSS da empresa sobre a receita bruta (CPRB)~s|Contribui PIS sobre a folha~s|Percentual do PIS~p|PIS na competência do pagamento das férias~s'),
  S('INSS da empresa (para quem recolhe fora do DAS)','Recolhe INSS patronal sobre a folha~s|Percentual patronal~p|RAT ajustado (RAT vezes FAP)~p|Terceiros: salário-educação~p|Terceiros: INCRA~p|Terceiros: SENAC~p|Terceiros: SESC~p|Terceiros: SEBRAE~p|Terceiros: SENAI~p|Terceiros: SESI~p|Terceiros: outros~p')]},
  {id:'rg-receita',nome:'INSS Receita Bruta',inativa:true}]},
 {id:'arred',nome:'Arredondamento',secoes:[S('Calcula para',sn('Empregados|Estagiários|Contribuintes')),
  S('Mensal','Mensal: calcula~s|Mensal: valor|Mensal: forma de desconto'),
  S('Semanal','Semanal: calcula~s|Semanal: valor|Semanal: forma de desconto'),
  S('Complementar','Complementar: calcula~s|Complementar: valor|Complementar: forma de desconto'),
  S('Adiantamento','Adiantamento: calcula~s|Adiantamento: valor|Adiantamento: forma de desconto'),
  S('PLR','PLR: calcula~s|PLR: valor|PLR: forma de desconto'),
  S('Férias','Férias: calcula~s|Férias: valor|Férias: forma de desconto'),
  S('Rescisão','Rescisão: calcula~s|Rescisão: valor|Rescisão: forma de desconto'),
  S('Rescisão complementar','Rescisão complementar: calcula~s|Rescisão complementar: valor|Rescisão complementar: forma de desconto'),
  S('Resilição de professor','Resilição de professor: calcula~s|Resilição de professor: valor|Resilição de professor: forma de desconto'),
  S('13º adiantamento','13º adiantamento: calcula~s|13º adiantamento: valor|13º adiantamento: forma de desconto'),
  S('13º integral','13º integral: calcula~s|13º integral: valor|13º integral: forma de desconto')]},
 {id:'adiantamento',nome:'Adiantamento',secoes:[
  S('Hábito da empresa','Paga adiantamento todo mês~s'),
  S('Definições','Base do adiantamento~{Salário contratual;Salário mais adicionais}|Percentual do adiantamento~p|Percentual dos estagiários~p|Calcular para estagiários~s|Calcular para contribuintes~s|Calcular para aprendiz~s|Comissionado pela comissão do mês anterior~s|Garantia mínima do comissionado|Não calcular para quem já tem adiantamento lançado~s|Permite mais de um adiantamento~s|Limite dos adiantamentos~p'),
  S('Proporcionalidade','Na competência de férias~{Proporcional aos dias trabalhados;Se trabalhando na data do pagamento;Mínimo de dias}|Na licença-maternidade~{Proporcional aos dias trabalhados;Se trabalhando na data do pagamento;Mínimo de dias}|Em outros afastamentos~{Proporcional aos dias trabalhados;Se trabalhando na data do pagamento;Mínimo de dias}|Na admissão~{Proporcional aos dias trabalhados;Se trabalhando na data do pagamento;Mínimo de dias}|Mínimo de dias')]},
 {id:'decimo',nome:'13º Salário',secoes:[
  S('Geral',sn('Descontar faltas|Descontar faltas noturnas|Pagar adicionais|Pagar médias|Mês da admissão entra nas médias|Calcular para estagiários|Calcular na justa causa|Aprendiz dispensado por falta grave|Afastamentos contam nos dias de direito|Mês do afastamento nas médias|Comissionado que virou mensalista|INSS do 13º na rescisão com redução|Avo só por dias trabalhados|Diferença de 13º na rescisão|Divisor com redução|Doméstico com ausência justificada|Intermitente|Troca entre mensalista e horista')+'|Ajuste em dezembro a favor de~{Empregado;Empregador}'),
  S('Adiantamento do 13º','Percentual do adiantamento do 13º~p|Mais de um adiantamento do 13º~s|Limite do adiantamento do 13º~p|Admitidos no ano até~{Dezembro;Mês anterior}|Base no salário do mês anterior~s|Adiantamento com adicionais~s|Adiantamento com médias~s|Adiantamento na folha mensal~s|Descontar o já adiantado quando muda o salário~s')]},
 {id:'ferias',nome:'Férias',secoes:[
  S('Geral',sn('Descontar faltas nas férias|Descontar faltas noturnas nas férias|Descontar suspensões|Pedir data no lançamento de faltas|Faltas parciais|Afastamentos contam nos dias de direito das férias|Adicionais nas férias|Médias nas férias|Adiantar a 1ª parcela do 13º|Estagiários com 1/3|Dilatar o limite de gozo por afastamento|Limite de 12 meses|Incluir férias na folha mensal|Médias na licença remunerada|Salário-família nas férias|Contribuição sindical nas férias|Licença sem vencimento no período aquisitivo|Contagem em meses|Férias de aprendiz')),
  S('Opções',sn('1/3 na licença remunerada|Menor de 18 anos em férias coletivas|Gozo excedente como licença remunerada|Data do abono 15 dias antes|Salário médio com redução|Férias em dobro após o limite|Gozo mínimo de 10 dias|Avos por dias do mês|Mês de 30 dias|Salário proporcional por mês')+'|Regra do comissionado|Valor da licença remunerada'),
  S('Férias na rescisão',sn('Proporcionais na justa causa|Descontar faltas nos avos indenizados|Período aquisitivo incompleto já gozado|Aviso indenizado nas férias em dobro'))]},
 {id:'contabilidade',nome:'Contabilidade',secoes:[
  S('Geral','Gera lançamentos contábeis~s|Contabilidade por centro de custo~s|Faz rateio~s|Separa lançamentos por|Empresa onde lança|Exporta em arquivo texto~s|SCP~s|Integra folha por colaborador~s|Integra férias por colaborador~s|Integra rescisão por colaborador~s|Integra provisões por colaborador~s|Provisão de férias calculadas no mês~{Integral no início;Proporcional;Não considerar}'),
  S('Data do lançamento por tipo de cálculo','Mesma configuração para rescisão e férias~s|'+['Folha mensal','Complementar','RPA','Intermitente','Rescisão','Férias','Adiantamento','PLR','13º adiantamento','13º integral'].map(x=>'Data do lançamento: '+x+'~{Final do mês;Data do pagamento;Data da rescisão}').join('|')+'|Integrar IRRF de férias na data do pagamento~s')]},
 {id:'honorarios',nome:'Honorários',secoes:[S('Encargos na cobrança do escritório','Gerar variáveis do honorário com o valor dos encargos~s|Escritório|Rubrica, descrição, encargo e contrato~t')]},
 {id:'portal',nome:'Portal do Empregado',inativa:true}
]};
if(typeof module!=='undefined')module.exports=FICHA;else window.FICHA=FICHA;
})();
