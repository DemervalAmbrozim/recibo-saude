// Motor do WhatsApp (27/10/2026): entende o que a profissional escreve e responde; atendimento só pelo *lançar* guiado (30/10).
// Não fala com o banco direto: recebe os dados (link_dados) e um objeto api com as mesmas funções link_* do app.
// Assim a regra é uma só para app, painel e zap. Usa regras.js (apura, ultimoDiaUtil, contas).
// Roda no navegador, no node (testes) e na função zap do Supabase (supabase/functions/zap).

const ZAP_MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const zNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const zBrl=n=>(+n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const zDBR=iso=>iso.split('-').reverse().join('/').slice(0,5);
const zISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const zCpf=c=>{c=String(c||'').replace(/\D/g,'');if(c.length!==11||/^(\d)\1+$/.test(c))return false;
  for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true};

const FORMAS={pix:'Pix',dinheiro:'Dinheiro',especie:'Dinheiro',cartao:'Cartão',credito:'Cartão',debito:'Cartão',transferencia:'Transferência',ted:'Transferência',doc:'Transferência'};
const A_RECEBER=['receber','fiado','depois','pendente','deve'];
// Palavra da despesa → conta do Carnê-Leão (regras.js)
const DESP={aluguel:'P10.01.00002',condominio:'P10.01.00003',agua:'P10.01.00001',luz:'P10.01.00007',energia:'P10.01.00007',
  internet:'P10.01.00015',telefone:'P10.01.00014',gas:'P10.01.00008',iptu:'P10.01.00009',anuidade:'P10.01.00004',crefito:'P10.01.00004',
  conselho:'P10.01.00004',limpeza:'P10.01.00011',escritorio:'P10.01.00012',funcionario:'P10.01.00013',salario:'P10.01.00013',iss:'P10.01.00010',inss:INSS};

// Valor: 180 | 180,50 | 1.200 | R$ 1.200,00
const zValor=t=>{t=t.replace(/^r\$/,'');if(!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t))return null;const v=parseFloat(t.replace(/\./g,'').replace(',','.'));return v>0?v:null};
// Data: hoje | ontem | anteontem | 25/10 | 25/10/2026 | dia 25
function zData(t,hoje,ant){const h=new Date(hoje+'T12:00');
  if(t==='hoje')return hoje;if(t==='ontem'){h.setDate(h.getDate()-1);return zISO(h)}if(t==='anteontem'){h.setDate(h.getDate()-2);return zISO(h)}
  let m=t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if(m){let a=m[3]?+m[3]:h.getFullYear();if(a<100)a+=2000;const d=new Date(a,+m[2]-1,+m[1],12);
    if(d.getDate()!==+m[1])return null;if(!m[3]&&d>h)d.setFullYear(a-1);return zISO(d)}
  if(ant==='dia'&&/^\d{1,2}$/.test(t)){const d=new Date(h.getFullYear(),h.getMonth(),+t,12);if(d>h)d.setMonth(d.getMonth()-1);return d.getDate()===+t?zISO(d):null}
  return null}

// Separa a linha em: nome, valor, forma, data, a receber
function zPartes(linha,hoje){const ts=zNorm(linha).replace(/\s+r\$\s*/g,' r$').split(/\s+/).filter(Boolean);
  const r={nome:[],valor:null,forma:null,data:null,receber:false,dobro:false,resto:[]};
  ts.forEach((t,i)=>{const v=zValor(t),d=zData(t,hoje,ts[i-1]);
    if(t==='mil'&&r.valor!==null&&zValor(ts[i-1])===r.valor){r.valor*=1000;return}  // "aluguel 15 mil" (ensaio 29/10, obs. 3)
    if(r.valor===null&&v!==null&&r.nome.length)r.valor=v;
    else if(d)r.data=d;else if(FORMAS[t])r.forma=FORMAS[t];else if(A_RECEBER.includes(t))r.receber=true;
    else if(t==='outra'&&r.valor!==null)r.dobro=true;
    else if(['a','de','em','no','na','dia','reais','real','r$','pago','paga','pagou','com','pelo','pela'].includes(t)&&r.nome.length)r.resto.push(t);
    else if(r.valor===null)r.nome.push(t);else r.resto.push(t)});
  return r}

// Acha a paciente pelo começo do nome: "maria" acha "Maria Silva"; "maria s" separa duas Marias
function zAcha(pacs,nome){const q=nome.filter(Boolean);if(!q.length)return[];
  const exato=pacs.filter(p=>zNorm(p.nome)===q.join(' '));if(exato.length)return exato;
  const seq=p=>{const ns=zNorm(p.nome).split(/\s+/);let i=0;for(const n of ns)if(i<q.length&&n.startsWith(q[i]))i++;return i===q.length?ns:null};
  const ini=pacs.filter(p=>{const ns=seq(p);return ns&&ns[0].startsWith(q[0])});
  // Sem ninguém pelo 1º nome, vale o sobrenome ou o nome do meio: "silva" acha "Maria Silva"
  return ini.length?ini:pacs.filter(p=>seq(p))}

const AJUDA=`Tudo é passo a passo, tocando nas opções:
• *lançar* (passo a passo com opções: paciente, valor, forma e dia; nada é gravado sem você confirmar)
• *recebi* (paciente pagou o que estava a receber, tudo ou parte)
• *despesa* (conta do trabalho)
• *resumo* (o mês até agora)
• *cnpj* (pessoa física ou CNPJ: o que sai mais barato)
• *reforma* (os novos impostos de 2027 e o que muda para você)
• *plano* (como o ano deve fechar, pelo seu ritmo)
• *procuração* (passo a passo para a Lado a Lado Saúde emitir por você)
• *darf* (Carnê-Leão a pagar)
• *paguei* (marca o DARF do mês passado como pago)
• *posso deduzir o curso?* (o que abate no livro-caixa)
• *a receber* (quem está devendo)
• *pacote* e depois *sessão* a cada atendimento (pacotes)
• *paciente nova* (eu peço o nome e o CPF)
• *desfazer* (apaga o último lançamento)
• foto ou PDF de uma conta paga (guardo o comprovante e lanço a despesa)
• *comprovantes* (despesas que ainda não têm a foto guardada)
• *dias 20 22 27 29* (depois de lançar: os dias das sessões que esse pagamento cobre; o recibo sai com eles)
• *pedir recibo* (abre o pedido: você recebe o recibo, ou o motivo, em até 1 dia útil) e *status* (como está o pedido)
• *recibos* ou *recibo Maria* (o PDF de novo, para encaminhar)
• o código do boleto (confiro se não é adulterado)
• *conferir* (o que olhar no gov.br a cada trimestre)
• *indicar* (seu código para indicar uma colega)
• pergunte do seu jeito: *como baixo meus dados?*, *quando vence o DARF?*, *onde vejo o relatório do IR?*
• *suporte* e o que aconteceu (fala com uma pessoa)`;

// A receber há mais de 30 dias (ensaio 29/10, obs. 9): acumular pagamento atrasa o recibo e embola o Carnê-Leão do mês em que o dinheiro entra
function zAtrasados(D,hoje){const h=new Date(hoje+'T12:00');h.setDate(h.getDate()-30);const lim=zISO(h),v=D.atendimentos.filter(x=>x.pago===false&&x.data<lim);
  return v.length?`⚠️ ${v.length} atendimento${v.length===1?'':'s'} a receber há mais de 30 dias (${zBrl(soma(v))}). Cobre e, quando entrar, escreva *recebi*: o recibo sai na data do pagamento. Mande *a receber* para ver quem.`:''}
const zSemComprovante=D=>(D.despesas||[]).filter(x=>!/comprovante /.test(x.obs||'')&&x.codigo!==INSS).sort((a,b)=>a.data<b.data?-1:1);
// Por local de atendimento (obs. 17): só quando ela atende em mais de um lugar
function zPorLocal(D,mes){if((D.locais||[]).length<2)return '';
  const l=D.locais.map(lo=>{const r=soma(D.atendimentos.filter(x=>x.pago!==false&&x.data.startsWith(mes)&&x.local_id===lo.id)),d=soma(D.despesas.filter(x=>x.data.startsWith(mes)&&x.local_id===lo.id));
    return r||d?`• ${lo.nome}: ${zBrl(r)} recebidos`+(d?`, ${zBrl(d)} em despesas`:''):''}).filter(Boolean);
  const sem=soma(D.atendimentos.filter(x=>x.pago!==false&&x.data.startsWith(mes)&&!x.local_id));
  return l.length?'\n*Por local*\n'+l.join('\n')+(sem?`\n• Sem local: ${zBrl(sem)}`:''):''}
// Resumo do mês: recebido, atendimentos, a receber, despesas e Carnê-Leão estimado
function zResumo(D,hoje){const mes=hoje.slice(0,7),[a,m]=mes.split('-').map(Number);
  const pagos=D.atendimentos.filter(x=>x.pago!==false), noMes=pagos.filter(x=>x.data.startsWith(mes)),
    abertos=D.atendimentos.filter(x=>x.pago===false), ds=D.despesas.filter(x=>x.data.startsWith(mes));
  const r=apura(pagos,D.despesas,mes);
  return `*${ZAP_MESES[m-1]} até ${zDBR(hoje)}*\nRecebido: ${zBrl(soma(noMes))} em ${noMes.length} atendimento${noMes.length===1?'':'s'}`
    +(abertos.length?`\nA receber: ${zBrl(soma(abertos))} (${abertos.length})`:'')+((a=>a?'\n'+a:'')(zAtrasados(D,hoje)))
    +(ds.length?`\nDespesas lançadas: ${zBrl(soma(ds))}`:'')+((n=>n?` (${n} sem comprovante: *comprovantes*)`:'')(zSemComprovante({despesas:ds}).length))
    +zPorLocal(D,mes)
    +`\nCarnê-Leão estimado deste mês: ${r.darf.pagar?zBrl(r.darf.pagar)+`, vence ${ultimoDiaUtil(m===12?a+1:a,m%12).toLocaleDateString('pt-BR')}`:'nada a pagar até agora'}.`
    +((c=>c?.mostra?`\nPela sua média, um CNPJ pode sair ${zBrl(c.eco)} por mês mais barato. Mande *cnpj* para ver.`:'')(cnpjAviso(pagos,D.despesas,mes)))}

// Primeira semana da cliente (rotina 19h45): 1º, 3º e 7º dia desde o cadastro, com o que fazer e o que já ganhou.
// d = dias desde o cadastro (0 = o próprio dia). Outros dias: nada.
function zSemana1(D,d){const at=D.atendimentos||[],ds=D.despesas||[],q=n=>`${n} atendimento${n===1?'':'s'}`;
  if(d===0)return at.length
    ?`Bem-vinda! Você já lançou ${q(at.length)} (${zBrl(soma(at))}). É assim todo dia: mandou aqui, está guardado. Quando quiser o recibo, escreva *pedir recibo* e ele chega em até 1 dia útil.`
    :`Bem-vinda! Seu primeiro passo leva 10 segundos: escreva *lançar* e eu pergunto passo a passo: paciente, valor, forma e dia, é só tocar nas opções. O resto (recibo, Carnê-Leão, lembretes) é com a gente. Mande *ajuda* para ver tudo que dá para fazer.`;
  if(d===2)return (at.length?`Em 3 dias: ${q(at.length)}, ${zBrl(soma(at))} guardados, prontos para o recibo.`:`Ainda sem atendimentos lançados. Escreva *lançar* e eu pergunto passo a passo.`)
    +(ds.length?` Despesas: ${zBrl(soma(ds))}, que já abatem do Carnê-Leão.`:` Próximo passo: a despesa do trabalho (escreva *despesa*). Ela abate do Carnê-Leão e diminui o imposto.`);
  if(d===6)return `Sua primeira semana: ${q(at.length)} (${zBrl(soma(at))})`+(ds.length?` e ${zBrl(soma(ds))} em despesas`:'')
    +`. Mande *resumo* para ver o mês e *darf* para saber o Carnê-Leão. No último dia do mês eu aviso para conferir. Quando quiser o recibo, escreva *pedir recibo* e você recebe em até 1 dia útil, sem digitar nada de novo.`;
  return ''}

// "paguei" (8f ressalva 2): marca o DARF do mês passado como pago hoje, pelo valor calculado ou o que ela disser ("paguei 126,42")
async function zPaguei(t,D,api,hoje){const h=new Date(hoje+'T12:00'),p=new Date(h.getFullYear(),h.getMonth()-1,1),mes=zISO(p).slice(0,7),nome=`${ZAP_MESES[p.getMonth()]}/${p.getFullYear()}`;
  const v=t.match(/([\d.]+(,\d{1,2})?)$/),calc=apura(D.atendimentos.filter(x=>x.pago!==false),D.despesas,mes).darf.pagar,val=v?+v[1].replace(/\./g,'').replace(',','.'):calc;
  if(!(val>0))return `Não há DARF de ${nome} para pagar. Se você pagou outro valor, mande *paguei* e o valor, ex.: *paguei 126,42*.`;
  if(!api.darfPago)return 'Anotado.';try{await api.darfPago(mes,val,hoje)}catch(e){return zErro(String(e.message||e))}
  D.darfs=(D.darfs||[]).filter(x=>x.mes!==mes).concat({mes,valor:val,pago_em:hoje});
  return `Anotado ✅ DARF de ${nome}: ${zBrl(val)}, pago hoje. Entra como pago no relatório do IR. Guarde o comprovante do banco.`+(calc&&Math.abs(calc-val)>0.009?`\nObs.: o valor calculado era ${zBrl(calc)}. Se pagou com multa ou outro valor, está certo assim.`:'')}
// DARF do mês passado (vence no último dia útil deste mês)
function zDarf(D,hoje){const h=new Date(hoje+'T12:00'),p=new Date(h.getFullYear(),h.getMonth()-1,1),mes=zISO(p).slice(0,7);
  const r=apura(D.atendimentos.filter(x=>x.pago!==false),D.despesas,mes),venc=ultimoDiaUtil(h.getFullYear(),h.getMonth());
  const nome=`${ZAP_MESES[p.getMonth()]}/${p.getFullYear()}`;
  const pg=(D.darfs||[]).find(x=>x.mes===mes);if(pg)return `Carnê-Leão de ${nome}: ${zBrl(+pg.valor)}, pago em ${new Date(pg.pago_em+'T12:00').toLocaleDateString('pt-BR')} ✅`;
  return r.darf.pagar?`Carnê-Leão de ${nome} (estimado): *${zBrl(r.darf.pagar)}*, vence em ${venc.toLocaleDateString('pt-BR')}. A Lado a Lado Saúde gera o DARF e manda aqui.`
    :r.darf.adia?`Carnê-Leão de ${nome}: ${zBrl(r.darf.total)}. Abaixo de R$ 10 a Receita não gera DARF: soma ao mês seguinte.`
    :`Carnê-Leão de ${nome}: nada a pagar (recebido ${zBrl(r.rec)}).`}

function zReceber(D){const ab=D.atendimentos.filter(x=>x.pago===false);
  return ab.length?'*A receber*\n'+ab.map(x=>`• ${x.paciente}: ${zBrl(x.valor)} (${zDBR(x.data)})`).join('\n')+`\nTotal: ${zBrl(soma(ab))}\nQuando pagar: *nome recebi valor*`
    :'Ninguém devendo. 👏'}

const zErro=e=>/conta so para consulta/i.test(e)?'Sua conta está só para consulta e não aceita lançamentos nem pedidos. Para voltar a lançar, regularize o plano no app, em Ajuda > Seu plano.'
  :/somente leitura/.test(e)?'Sua conta está só para consulta e não aceita lançamentos. Fale com a Lado a Lado Saúde para continuar.'
  :/data invalida/.test(e)?'Essa data não dá: lance até um ano para trás e nunca no futuro.'
  // pedido de recibo com lista (supabase/113)
  :/ja esta no pedido (R-\d{4}-\d{6})/.test(e)?'Esse pagamento já está no pedido '+e.match(/R-\d{4}-\d{6}/)[0]+'. Mande *status* para acompanhar.'
  // supabase/165: recibo já emitido fora do sistema (gov.br). Texto vem do banco: "possivel duplicidade: o recibo N (R$ v, pago em d) ja foi emitido fora..."
  :/possivel duplicidade: o recibo ([^ ]+) \(R\$ ([\d.,]+), pago em (\d{2}\/\d{2}\/\d{4})\)/.test(e)?(m=>'Esse pagamento parece já ter recibo emitido por fora do sistema: nº '+m[1]+' (R$ '+m[2]+', pago em '+m[3]+'). Se for o mesmo pagamento, não emitimos de novo. Se for outro pagamento, ou se quiser ligar os dois, mande *suporte* que a equipe resolve.')(e.match(/possivel duplicidade: o recibo ([^ ]+) \(R\$ ([\d.,]+), pago em (\d{2}\/\d{2}\/\d{4})\)/))
  // 13/12/2026 (Lote 8): bloqueios das migrações 166 (pagamento antigo) e 167/169 (procuração ainda não homologada) agora têm resposta própria no bot, em vez de cair no "Não consegui gravar"
  :/retroativo \((ano_anterior)\)/.test(e)?'Esse pagamento é de ano anterior: só a equipe da Lado a Lado Saúde libera o recibo, por causa do imposto daquele ano. Mande *suporte* e a gente resolve com você.'
  :/retroativo \((anterior_ao_cadastro|mais_de_30_dias)\)/.test(e)?'Esse pagamento é antigo. Antes do recibo preciso saber se ele já teve recibo emitido por fora. Abra o app, em *Antes de pedir o recibo*, e responda "já tem recibo" ou "ainda não tem". Depois peça de novo.'
  :/procuracao (da empresa )?nao homologada/.test(e)?'O seu recibo está parado porque a procuração no e-CAC ainda não foi validada pela Lado a Lado Saúde. Se você já fez, mande *suporte* que a gente confere. Se ainda não fez, mande *procuração* que eu explico o passo a passo.'
  :/ja emitido fora/.test(e)?'Esse pagamento já tem recibo emitido por fora do sistema. Não emitimos de novo. Mande *suporte* se precisar de ajuda.'
  :/ja emitido/.test(e)?'Esse pagamento já tem recibo emitido. Para receber o PDF de novo, mande *recibos*.'
  :/atendimento nao pago/.test(e)?'Esse pagamento está como a receber: marque como recebido antes de pedir o recibo.'
  :/atendimento invalido/.test(e)?'Não achei esse pagamento na sua conta. Confira no app, na tela de lançar.'
  :/lista grande demais/.test(e)?'São pagamentos demais de uma vez: peça em partes, até 500 por pedido.'
  :'Não consegui gravar agora. Tente de novo em instantes.';

// Procuração no e-CAC (revisão item 5): o mesmo passo a passo do app (lancar.html, proc-passos). Ressalva 4 (29/10): o manual Receita Saúde 2.1,
// pergunta 10, pede o CPF do representante; procurador CNPJ exige e-CNPJ. O CPF não fica no código público: vem do segredo PROCURADOR_CPF (api.procurador).
const PROCURACAO=`Procuração no e-CAC (5 minutos). Faça no computador (no celular o assinador da Receita costuma falhar). Passo a passo com telas: ${SITE}/procuracao.html
1. Entre no e-CAC (cav.receita.fazenda.gov.br) com o seu gov.br (nível prata ou ouro).
2. Menu *Senhas e Procurações* → *Cadastro, Consulta e Cancelamento - Procuração para e-CAC* → *Cadastrar Procuração*.
3. Procurador: escolha *CPF* e digite {CPF} (responsável pela Assessoria Lado a Lado Ltda). É CPF, não CNPJ: assim o Receita Saúde abre o perfil Representante.
4. Validade: pode deixar a que o e-CAC sugere; você cancela quando quiser, no mesmo menu.
5. Marque só o serviço *IRPF - Carnê Leão Web* e confirme.
Pronto? Responda *fiz a procuração* que a Lado a Lado Saúde confere.`;

// Perguntas livres (revisão item 15, 28/10): "posso deduzir o curso?". Regra do livro-caixa: RIR/2018 (Decreto 9.580/2018) art. 68,
// conferido no Planalto em 28/10/2026: abate salário com carteira e encargos (I), emolumentos (II) e custeio necessário à atividade (III);
// não abate depreciação de equipamento e arrendamento (§ ún. I) nem locomoção e transporte (§ ún. II). O que é parecer vai ao contador.
const ART68='(Regulamento do IR, art. 68)',CONTADOR_Q=' Isso é parecer (contador habilitado no CRC, sob consulta; ou confirme com um contador de sua confiança): mande *suporte* que a Lado a Lado Saúde registra o seu pedido.';
const PERGUNTAS=[
  [/carro|combustivel|gasolina|estacionamento|uber|onibus|transporte|locomocao|pedagio|moto\b/,`Não abate. Carro, combustível, estacionamento e transporte ficam de fora para quem é da saúde ${ART68}.`],
  [/congresso|seminario|simposio|jornada|encontro cientifico|workshop|livro/,`Abate, se for da sua área e necessário ao trabalho: inscrição, livros e material, hospedagem e transporte da viagem, sem reembolso (Receita, Perguntas e Respostas IRPF 2026, nº 444 e 438). Guarde a nota e o certificado de presença. Lance em despesas.`],
  [/curso|especializacao|pos.graduacao|mestrado|formacao/,`Depende. Congresso e seminário da área abatem (Perguntas e Respostas IRPF 2026, nº 444); curso longo, pós ou especialização a Receita costuma tratar como despesa de instrução da declaração anual, não do livro-caixa. Guarde a nota.`+CONTADOR_Q],
  [/computador|notebook|celular|aparelho|equipamento|maca|maquina|movel|moveis|cadeira|ar.condicionado|impressora|leasing|arrendamento/,`Compra de equipamento ou móvel não abate, nem a depreciação ou o arrendamento ${ART68}. Material que se gasta no atendimento (luva, gel, papel, álcool) abate: lance em *material*.`],
  [/reforma|obra|pintura|conserto do (imovel|consultorio)/,`Reforma e obra do imóvel não abatem como despesa do mês ${ART68}. Manutenção pequena do local de atendimento é parecer.`+CONTADOR_Q],
  [/secretaria|funcionari|empregad|salario|recepcionista|faxineir|diarista/,`Abate o salário de quem tem carteira assinada e os encargos (INSS, FGTS) ${ART68}. Sem carteira (diarista, ajudante), abate se for custeio necessário ao atendimento, com recibo (Perguntas e Respostas IRPF 2026, nº 440).`+CONTADOR_Q],
  [/aluguel|condominio|luz|energia|agua|internet|telefone|iptu/,`Abate, se for do lugar onde você atende ${ART68}: consultório ou sala, 100%; casa que também é consultório, 1/5 das contas. Lance em *despesa*.`],
  [/anuidade|crefito|crp\b|conselho|crefono|cro\b|crm\b/,`A anuidade do conselho abate: é obrigatória para trabalhar (Perguntas e Respostas IRPF 2026, nº 439; ${ART68.slice(1,-1)}). Lance em despesas e guarde o boleto pago.`],
  [/plano de saude|escola|faculdade dos filhos|medico|dentista|remedio|farmacia|previdencia privada|pgbl/,`Isso não entra no livro-caixa do mês: é dedução da declaração anual do IR (saúde, educação, PGBL), com regras próprias.`+CONTADOR_Q]];
// Biblioteca de respostas (reunião o contador consultor 31/10, itens 18-21): antes de chamar uma pessoa, o zap procura aqui.
// Fixas (conferidas pelo Hexa, com a fonte) + as aprovadas no painel (tabela biblioteca, D.biblioteca), que entram sozinhas.
// Tema que não está aqui não se improvisa: vira pedido "Biblioteca nova"; uma pessoa aprova a resposta e ela passa a valer para todas.
const BIB=[
  [/baixar|exportar|backup|meus dados|levar (os |meus )?dados|portabilidade|se eu (sair|cancelar)/,'*Seus dados são seus.* No app: Ajuda > Seus dados > *Baixar todos os meus dados*. Vem um arquivo com as planilhas (pacientes, atendimentos, despesas, livro-caixa de cada mês) e os PDFs dos recibos. Se sair, você leva tudo, sem custo.'],
  [/relatorio|declaracao|imposto de renda|\birp?f?\b|informe|ajuste anual/,'*Relatório do ano para o IR:* no app, Ajuda > Seus dados > Relatório do ano para o IR. Escolha o ano e toque em *PDF* ou *Planilha*. A *Prévia para validar* compara cada número com o gov.br antes de você levar a quem faz a sua declaração.'],
  [/vence|vencimento|prazo do (darf|carne)|ate quando|dia de pagar|quando (eu )?pago/,'O Carnê-Leão de cada mês vence no *último dia útil do mês seguinte*. Mande *darf* para ver o valor e *paguei* depois de pagar.'],
  [/multa|atrasad|em atraso|esqueci de pagar|esqueci de emitir/,'DARF pago depois do vencimento: multa de 0,33% por dia, até 20%, mais juros Selic (Lei 9.430/1996, art. 61); gere o DARF atualizado no Carnê-Leão Web. Recibo do Receita Saúde: pode ser emitido até o último dia de fevereiro do ano seguinte; quem não emite fica sujeito a multa. Mande *suporte* se precisar de ajuda com um caso.'],
  [/split|pagamento dividido|imposto (separado|retido) no (pix|cartao|pagamento)/,'*Split payment* (o banco separa a parte da CBS e do IBS na hora do pagamento; LC 214/2025, arts. 31 a 36): a Receita disse em set/2026 que a obrigatoriedade fica para *2028*; em 2027 a adesão pode ser voluntária, começando por Pix e boleto, e o cartão depois. Só alcança quem é contribuinte da CBS/IBS: a pessoa física que passa da linha de receita do ano (mande *reforma*). Em 2026 nada muda. A regulamentação ainda não saiu: o seu contador confirma quando sair.'],
  [/celular ou computador|computador ou celular|no computador|no notebook|tem app|baixar o app|instalar/,'Os dois. O dia a dia é aqui pelo zap. O app abre no navegador do celular ou do computador; no celular, você pode adicionar o app à tela inicial pelo botão no alto da tela. Painel e relatórios ficam melhores no computador.'],
  [/recibo errado|emiti errado|errei o recibo|cancelar (o |um )?recibo|corrigir (o |um )?recibo/,'Recibo já emitido com erro: a Lado a Lado Saúde cancela e emite de novo pelo gov.br, sem custo, dentro do prazo de até 10 dias após a emissão, conforme a regra da Receita. A Lado a Lado Saúde te avisa quando o recibo novo sair. Ainda não emitido? Mande *desfazer* (o último) ou corrija na tela Lançar.'],
  [/esqueci (o |meu )?pin|nao (consigo )?entr|link (nao abre|parou|expirou)|perdi o celular|troquei de (celular|numero)/,`Sem acesso: se acha que outra pessoa usou, mande *bloquear*. Esqueceu o PIN, trocou de celular ou de número: entre em ${SITE}/entrar.html com o seu e-mail e toque em Ajuda > Segurança > *Gerar link e PIN novos*. Sem e-mail na conta? Mande *suporte acesso*.`]];
// Acha a resposta: primeiro as aprovadas (mais específicas, mais palavras-chave batendo), depois as fixas e as do "posso deduzir"
function zBib(t,D){let m=null,k=0;for(const b of (D&&D.biblioteca)||[]){const n=(b.chaves||[]).filter(c=>c&&t.includes(zNorm(c))).length;if(n>k){k=n;m=b}}
  if(m)return m.resposta+(m.fonte?`\n(${m.fonte})`:'');const r=BIB.find(([re])=>re.test(t));if(r)return r[1];
  const q=PERGUNTAS.find(([re])=>re.test(t));return q&&/deduz|abat|desconta|lanca|despesa/.test(t)?q[1]:null}
const zEhPergunta=(t,linha)=>/\?\s*$/.test(linha)||/^(como|onde|quando|qual|quais|quanto|o que|oque|posso|preciso|tenho que|tem como|da pra|da para|e se|por que|porque)\b/.test(t);
function zPergunta(t){if(!/(posso|pode|da pra|da para|consigo).{0,20}(deduz|abat|descont|lancar)|^(deduz|abate)|\b(e dedutivel|abate\?|deduz\?)/.test(t))return null;
  const r=PERGUNTAS.find(([re])=>re.test(t));
  return r?r[1]:`Pela lei, abate o que é necessário para receber e manter a sua atividade: aluguel e contas do local de atendimento, material, salário de quem tem carteira ${ART68}.`+CONTADOR_Q}

// Boleto conferido pelo código (ensaio 29/10, obs. 23): a conta de verificação pega erro de digitação e código adulterado.
// Boleto de banco = 47 números; conta de consumo (luz, água, telefone, tributo) = 48, começando por 8. Não substitui conferir o beneficiário.
const BANCOS={'001':'Banco do Brasil','021':'Banestes','033':'Santander','041':'Banrisul','070':'BRB','077':'Inter','104':'Caixa','197':'Stone','212':'Original','237':'Bradesco','260':'Nubank','290':'PagSeguro','323':'Mercado Pago','336':'C6','341':'Itaú','380':'PicPay','422':'Safra','748':'Sicredi','756':'Sicoob'};
const SEGMENTOS={1:'prefeitura',2:'água e esgoto',3:'energia e gás',4:'telefone e internet',5:'órgão do governo',6:'carnê ou empresa',7:'multa de trânsito',9:'uso do banco'};
function bMod10(s){let t=0,p=2;for(let i=s.length-1;i>=0;i--){let x=+s[i]*p;t+=x>9?x-9:x;p=p===2?1:2}return (10-t%10)%10}
function bMod11(s,conta){let t=0,p=2;for(let i=s.length-1;i>=0;i--){t+=+s[i]*p;p=p===9?2:p+1}const r=t%11;
  if(conta)return r===0||r===1?0:r===10?1:11-r;const d=11-r;return d===0||d>9?1:d}
function zBoleto(cod,hoje){const c=String(cod).replace(/\D/g,'');
  const fala=(ok,info)=>ok?`✅ Código válido: ${info}.\nAntes de pagar, confira no app do banco se o *beneficiário* é a empresa da conta e o CNPJ dela. Boleto falso costuma ter código certo com outro beneficiário. Na dúvida, pegue a 2ª via no site oficial da empresa.`
    :'⚠️ Esse código *não fecha* a conta de verificação: pode ser erro de digitação ou boleto adulterado. Não pague. Confira os números ou pegue a 2ª via no site oficial da empresa.';
  if(c.length===48&&c[0]==='8'){const mod=['6','7'].includes(c[2])?bMod10:['8','9'].includes(c[2])?s=>bMod11(s,true):null;if(!mod)return fala(false);
    const bl=[0,1,2,3].map(i=>c.slice(i*12,i*12+11)),dv=[0,1,2,3].map(i=>+c[i*12+11]);if(bl.some((b,i)=>mod(b)!==dv[i]))return fala(false);
    const bar=bl.join(''),geral=mod(bar.slice(0,3)+bar.slice(4));if(geral!==+bar[3])return fala(false);
    const val=['6','8'].includes(c[2])?+bar.slice(4,15)/100:0;
    return fala(true,`conta de ${SEGMENTOS[c[1]]||'consumo'}`+(val?`, valor ${zBrl(val)}`:''))}
  if(c.length===47){const f=[[0,9],[10,20],[21,31]];if(f.some(([a,b])=>bMod10(c.slice(a,b))!==+c[b]))return fala(false);
    const bar=c.slice(0,4)+c.slice(32,47)+c.slice(4,9)+c.slice(10,20)+c.slice(21,31);if(bMod11(bar.slice(0,4)+bar.slice(5))!==+bar[4])return fala(false);
    const fat=+c.slice(33,37),val=+c.slice(37,47)/100,banco=BANCOS[c.slice(0,3)]||'banco '+c.slice(0,3);let venc='';
    if(fat){const d=new Date('2025-02-22T12:00');d.setDate(d.getDate()+fat-1000);venc=zISO(d);
      if(hoje&&venc<zISO(new Date(new Date(hoje+'T12:00').getTime()-3*365*864e5))){const o=new Date('1997-10-07T12:00');o.setDate(o.getDate()+fat);venc=zISO(o)}}
    return fala(true,`${banco}`+(val?`, valor ${zBrl(val)}`:'')+(venc?`, vence em ${venc.split('-').reverse().join('/')}`:''))}
  return null}

// Conferência do trimestre no gov.br (obs. 21 e 22): os recibos que ela emitiu e os que estão no CPF dela como paciente
// o contador consultor (09/11/2026, pergunta 11): compara os últimos 12 meses fechados de cada conta fixa; mês sem lançamento vira pedido ao consultório.
// Só conta meses a partir do mês em que a conta fixa foi cadastrada.
// competência do INSS vem como 'mm/aaaa'; as demais despesas, a data: tudo vira 'aaaa-mm'
const zComp=d=>{const c=String(d.competencia||d.data||'');return /^\d{2}\/\d{4}$/.test(c)?c.slice(3)+'-'+c.slice(0,2):c.slice(0,7)};
function zFixas12(D,hoje){const h=new Date(hoje+'T12:00'),ms=[];for(let k=12;k>=1;k--){const d=new Date(h.getFullYear(),h.getMonth()-k,1);ms.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`)}
  // o link_dados não traz criado_em: sem ele, a conta só conta a partir do 1º lançamento dela (sem lançamento nenhum, não cobra mês antigo)
  const primeiro=f=>(D.despesas||[]).filter(d=>d.fixa_id===f.id||d.codigo===f.codigo&&d.local_id===f.local_id).map(zComp).sort()[0]||'9999';
  return (D.fixas||[]).filter(f=>f.ativo!==false).map(f=>{const ini=f.criado_em?String(f.criado_em).slice(0,7):primeiro(f);
    const falta=ms.filter(m=>m>=ini&&!(D.despesas||[]).some(d=>(d.fixa_id===f.id||d.codigo===f.codigo&&d.local_id===f.local_id)&&zComp(d)===m));
    return {f,falta,total:ms.filter(m=>m>=ini).length}}).filter(x=>x.falta.length)}
function zFixasTexto(D,hoje){const r=zFixas12(D,hoje);
  if(!(D.fixas||[]).length)return 'Você ainda não cadastrou contas fixas (aluguel, luz, internet...). Cadastre no app, em Despesas > Contas fixas, e eu confiro todo mês se alguma ficou sem lançamento.';
  if(!r.length)return 'Conferi os últimos 12 meses: todas as suas contas fixas têm lançamento em todos os meses. 👏';
  return '*Contas fixas sem lançamento nos últimos 12 meses:*\n'+r.map(x=>`• ${nomeCod(x.f.codigo)}: ${x.falta.map(m=>ZAP_MESES[+m.slice(5)-1]+'/'+m.slice(2,4)).join(', ')}`).join('\n')+'\nPagou? Mande a foto da conta ou o valor que eu lanço. Se a conta não existiu naquele mês, mande *suporte* que a Lado a Lado Saúde ajusta.'}
function zTrimestre(D,hoje){const h=new Date(hoje+'T12:00'),q=Math.floor(h.getMonth()/3),a=q?h.getFullYear():h.getFullYear()-1,qi=q?(q-1)*3:9;
  const de=`${a}-${String(qi+1).padStart(2,'0')}`,ate=`${a}-${String(qi+3).padStart(2,'0')}`;
  const pg=(D.atendimentos||[]).filter(x=>x.pago!==false&&x.data.slice(0,7)>=de&&x.data.slice(0,7)<=ate),n=new Set(pg.map(x=>x.paciente+'|'+x.data)).size;
  // Reunião o contador consultor 31/10 (item 33): gatilho para não acumular 12 meses; fecha os ralos (recibo de despesa que outros emitiram, conta que ficou para trás)
  const meses=[0,1,2].map(k=>`${a}-${String(qi+1+k).padStart(2,'0')}`),fx=(D.fixas||[]).map(f=>({f,falta:meses.filter(m=>!(D.despesas||[]).some(d=>(d.fixa_id===f.id||d.codigo===f.codigo&&d.local_id===f.local_id)&&zComp(d)===m))})).filter(x=>x.falta.length&&x.falta.length<3);
  return `*Conferência do trimestre* (${ZAP_MESES[qi]} a ${ZAP_MESES[qi+2]} de ${a}): 5 minutos agora para não acumular 12 meses na hora do IR. No gov.br > Receita Saúde:
1. *Recibos que você emitiu*: pelo que está lançado aqui, ${n} recibo${n===1?'':'s'}, ${zBrl(soma(pg))}. Se faltar ou sobrar algum, mande *suporte*.
2. *Recibos em que você é a paciente* (sua consulta, dentista, terapia), que outros profissionais já emitiram no seu CPF: você nem lembra de pegar, e eles abatem na declaração anual como despesa médica. Viu um que não reconhece? Mande *suporte* com o print.
3. *Contas que ficaram para trás*: `+(fx.length?fx.map(x=>`${nomeCod(x.f.codigo)} sem lançamento em ${x.falta.map(m=>ZAP_MESES[+m.slice(5)-1]).join(' e ')}`).join('; ')+'. Pagou? Mande a foto da conta.':'as contas fixas estão lançadas nos 3 meses. 👏')+`
${zFixas12(D,hoje).length?'Nos últimos 12 meses ainda há conta fixa sem lançamento: mande *fixas* para ver quais.\n':''}Este aviso fica registrado: é a sua conferência de ${qi/3+1}º trimestre.`}

// Dica na 1ª despesa de cada tipo (obs. 20): o que vale no IR e o que muda se um dia virar CNPJ
function zDicaDesp(cod){if(cod===INSS)return 'Dica: o INSS pago entra no Carnê-Leão como dedução (Previdência Oficial), não como despesa do trabalho.';
  if(cod==='P10.01.00004')return 'Dica: a anuidade abate 100%. Guarde o boleto pago por 5 anos.';
  if(cod==='P10.01.00013')return 'Dica: abate o salário com carteira assinada e os encargos (INSS, FGTS). Guarde a folha e as guias.';
  if(IMOVEL.includes(cod))return 'Dica: abate pelo local do atendimento. Guarde a conta paga por 5 anos. Se um dia abrir CNPJ, o ideal é a conta já sair no nome da empresa.';
  return 'Dica: guarde o comprovante por 5 anos. Se um dia abrir CNPJ, a despesa passa a ser da empresa, com nota no CNPJ dela.'}

// Lançamento guiado (pedido do ensaio de 29/10: "didático, com opções"): *lançar* → paciente → valor → forma → dia.
// est.guia guarda só ids e números (LGPD): {passo, ops:[ids], pac, valor, forma, pago}
// Ensaio 29/10 (obs. 1, 4, 49): paciente pelo nome em ordem alfabética, com "Incluir nova"; uma só parecida = confirma direto.
// est.lista = opções da última pergunta: a função zap manda como lista de toque do WhatsApp (o número segue valendo no texto).
const G_NOVA='novo',zLista=(est,itens)=>{est.lista=itens.map(x=>String(x).slice(0,100))};
const G_FORMAS=[['Pix',true],['Dinheiro',true],['Cartão',true],['Transferência',true],['a receber',false]];
const G_SAIR=/^(sair|cancela|cancelar|parar|desisto)$/,G_FORA=/^(oi|ola|ajuda|menu|resumo|plano|darf|a receber|desfazer)$/;
// Reunião o contador consultor 31/10 (item 16): o lançamento é preso ao CPF; na lista vai nome + CPF mascarado (LGPD), que separa as homônimas
const zCpfM=c=>(c=String(c||'').replace(/\D/g,'')).length===11?`***.${c.slice(3,6)}.${c.slice(6,9)}-**`:'';
const gNome=(D,id)=>{if(id===G_NOVA)return '+ Nova paciente';const p=D.pacientes.find(x=>x.id===id),m=zCpfM(p.cpf);return p.nome+(m?` · CPF ${m}`:'')};
// Atendimento da paciente: pelo id (CPF) quando o banco manda; nome só nos dados antigos
const zDaPac=(x,pac)=>x.paciente_id?x.paciente_id===pac.id:zNorm(x.paciente)===zNorm(pac.nome);
function gPergunta(g,D,hoje,est){const pac=D.pacientes.find(x=>x.id===g.pac),L=it=>{if(est)zLista(est,it)};
  if(g.passo==='pac'&&g.ops.length===2&&g.ops[1]===G_NOVA){L(['Sim',gNome(D,G_NOVA)]);
    return `*Lançar atendimento* (1 de 4)\nÉ *${gNome(D,g.ops[0])}*?\n1. Sim\n2. ${gNome(D,G_NOVA)}\nou escreva outro nome. Para sair: *sair*`}
  if(g.passo==='pac'){L(g.ops.map(id=>gNome(D,id)));return `*Lançar atendimento* (1 de 4)\nQual paciente?\n`+g.ops.map((id,i)=>`${i+1}. ${gNome(D,id)}`).join('\n')
    +(g.mais?'\nNão está na lista? Escreva o começo do nome.':'')+'\nToque na opção ou escreva o nome. Para sair: *sair*'}
  if(g.passo==='pagnome')return `*Quem paga*\nQual o nome completo de quem paga as sessões de ${g.novoNome||'a paciente'}? (como está no CPF dele). Ou escreva *pular*.`;
  if(g.passo==='novo')return '*Paciente nova*\nMande o nome completo e o CPF de quem é atendido, como vai no recibo. Ex.: *Maria Silva 123.456.789-09*\nSe outra pessoa paga (mãe, filho), acrescente: *paga 987.654.321-00*';
  if(g.passo==='valor'){const u=D.atendimentos.filter(x=>pac&&zDaPac(x,pac)).sort((a,b)=>a.data<b.data?1:-1)[0];g.ult=u?+u.valor:null;
    if(u)L([`${zBrl(u.valor)}`]);
    return `*${pac.nome}* (2 de 4)\nQual o valor?\n`+(u?`1. ${zBrl(u.valor)} (o último lançado)\nou escreva outro valor, ex.: *180*`:'Escreva o valor, ex.: *180*')}
  if(g.passo==='forma'){L(G_FORMAS.map(([f,pg])=>pg?f:'Ainda não pagou'));return `*${pac.nome} · ${zBrl(g.valor)}* (3 de 4)\nComo pagou?\n`+G_FORMAS.map(([f,pg],i)=>`${i+1}. ${pg?f:'Ainda não pagou (a receber)'}`).join('\n')}
  if(g.passo==='conf'){L(['Sim, gravar','Corrigir']);
    return `*Confere o lançamento?*\n${pac.nome} · ${zBrl(g.valor)} · ${g.pago?g.forma:'a receber'} · ${g.data===hoje?'hoje':zDBR(g.data)}\n1. Sim, gravar\n2. Corrigir (passo a passo)`}
  const o=new Date(hoje+'T12:00');o.setDate(o.getDate()-1);L([`Hoje (${zDBR(hoje)})`,`Ontem (${zDBR(zISO(o))})`]);
  return `*${pac.nome} · ${zBrl(g.valor)} · ${g.pago?g.forma:'a receber'}* (4 de 4)\nQuando foi o atendimento?\n1. Hoje (${zDBR(hoje)})\n2. Ontem (${zDBR(zISO(o))})\nou escreva a data, ex.: *25/10*`}
// Reunião 30/10 ("sem frase solta"): o que ela escreveu só preenche o passo a passo; nada grava sem o toque no fim
const gProx=g=>!g.pac?'pac':g.valor==null?'valor':g.pago==null?'forma':!g.data?'data':'conf';
function gFrase(p,cand,D,est,hoje){est.escolha=null;const g={valor:p.valor,data:p.data||hoje,dobro:p.dobro};
  if(p.receber){g.pago=false;g.forma='Pix'}else if(p.forma){g.pago=true;g.forma=p.forma}
  if(cand.length===1)g.pac=cand[0].id;else Object.assign(g,cand.length?gOps(D,cand.map(x=>x.id)):{ops:[G_NOVA],mais:false});
  g.passo=gProx(g);est.guia=g;
  if(!cand.length){zLista(est,[gNome(D,G_NOVA)]);return `Não achei "${p.nome.join(' ')}" entre seus pacientes. Escreva de novo, ou responda *1* para incluir como paciente nova.`}
  return gPergunta(g,D,hoje,est)}
// Lista do 1º passo: até 9 pacientes em ordem alfabética (as mais recentes, se houver mais) e "Incluir nova" por último
function gOps(D,ids){const ab=(a,b)=>zNorm(gNome(D,a)).localeCompare(zNorm(gNome(D,b)));
  return {ops:[...ids.slice(0,9)].sort(ab).concat(G_NOVA),mais:ids.length>9}}
function gVistos(D){const vistos=[];
  for(const a of [...D.atendimentos].sort((a,b)=>a.data<b.data?1:-1)){const p=D.pacientes.find(x=>zDaPac(a,x));if(p&&!vistos.includes(p.id))vistos.push(p.id)}
  for(const p of D.pacientes)if(!vistos.includes(p.id))vistos.push(p.id);return vistos}
function gInicio(D,est,hoje){const vistos=gVistos(D);
  est.escolha=null;est.fluxo=null;est.guia=Object.assign({passo:vistos.length?'pac':'novo'},gOps(D,vistos));return gPergunta(est.guia,D,hoje,est)}
async function gResponde(t,linha,D,api,est,hoje){const g=est.guia,n=/^\d{1,2}$/.test(t)?+t:0,de_novo=x=>`${x}\n\n`+gPergunta(g,D,hoje,est);
  if(G_SAIR.test(t)){est.guia=null;return 'Lançamento cancelado. Nada foi gravado.'}
  if(G_FORA.test(t)){est.guia=null;return undefined}
  if(g.passo==='pac'){const sim=/^(sim|s|isso|ela|e ela)$/.test(t)&&g.ops.length===2;
    if(n||sim){const id=sim?g.ops[0]:g.ops[n-1];if(!id)return de_novo(`Responda com um número de 1 a ${g.ops.length}.`);
      if(id===G_NOVA){g.passo='novo';return gPergunta(g,D,hoje,est)}g.pac=id}
    else if(/^(incluir|nova|novo|incluir nova|nova paciente|novo paciente)$/.test(t)){g.passo='novo';return gPergunta(g,D,hoje,est)}
    else{const q=zPartes(linha,hoje);if(q.valor){est.guia=null;return undefined}  // escreveu a frase inteira: segue o jeito rápido
      const c=zAcha(D.pacientes,q.nome);
      if(!c.length){Object.assign(g,{ops:[G_NOVA],mais:false});zLista(est,[gNome(D,G_NOVA)]);
        return `Não achei "${linha.trim()}" entre seus pacientes. Escreva de novo, ou responda *1* para incluir como paciente nova.`}
      // Uma só parecida: segue direto com ela, o nome completo aparece no passo seguinte (obs. 49)
      if(c.length>1){Object.assign(g,gOps(D,c.map(x=>x.id)));return gPergunta(g,D,hoje,est)}g.pac=c[0].id}
    g.passo=gProx(g);return gPergunta(g,D,hoje,est)}
  if(g.passo==='novo'){const m=linha.match(/^\s*(.+?)\s+(?:cpf\s*)?([\d.\-\s]{11,14}?)(?:\s+(?:paga|pagador|quem paga|pago por)\s*:?\s*(?:cpf\s*)?([\d.\-\s]{11,14}))?\s*$/i);
    if(!m)return de_novo('Faltou o CPF.');const cpf=m[2].replace(/\D/g,''),nome=m[1].replace(/\bcpf\b/i,'').trim(),pag=(m[3]||'').replace(/\D/g,'');
    if(!zCpf(cpf))return de_novo('Esse CPF não confere.');if(pag&&!zCpf(pag))return de_novo('O CPF de quem paga não confere.');if(nome.split(/\s+/).length<2)return de_novo('Mande o nome completo.');
    let id;try{id=await api.paciente(nome,cpf,pag&&pag!==cpf?pag:null)}catch(e){return zErro(String(e.message||e))}
    const ja=D.pacientes.find(x=>x.id===id);if(!ja)D.pacientes.push({id,nome});g.pac=id;g.passo=gProx(g);
    if(!ja&&pag&&pag!==cpf){g.passo='pagnome';g.novoNome=nome;return `Cadastrada: ${nome} ✅\n\n`+gPergunta(g,D,hoje,est)}  // A23: pagador diferente pede o NOME dele
    if(g.so){est.guia=null;return (ja?`Esse CPF já é de *${ja.nome}*: não cadastrei de novo.`:`Cadastrada: ${nome} ✅`)+(pag&&pag!==cpf?' O recibo sai no CPF dela, com quem paga no campo do pagador.':'')+' Para lançar um atendimento, escreva *lançar*.'}
    return (ja?`Esse CPF já é de *${ja.nome}*: segui com ela, sem cadastrar de novo.`:`Cadastrada: ${nome} ✅`)+'\n\n'+gPergunta(g,D,hoje,est)}
  if(g.passo==='pagnome'){const nm=linha.trim().replace(/\s+/g,' ');
    if(!/^(pular|nao sei|depois)$/.test(t)){if(nm.split(' ').length<2||/\d/.test(nm))return de_novo('Mande o nome completo de quem paga (ou escreva *pular*).');
      try{if(api.pagadorNome)await api.pagadorNome(g.pac,nm)}catch(e){return zErro(String(e.message||e))}}
    const ok=/^(pular|nao sei|depois)$/.test(t)?' Sem o nome do pagador a conferência do lote vai avisar.':' O recibo sai no CPF do paciente, com '+nm+' no campo do pagador.';
    if(g.so){est.guia=null;return 'Pagador anotado ✅'+ok+' Para lançar um atendimento, escreva *lançar*.'}
    g.passo=gProx(g);return 'Pagador anotado ✅'+ok+'\n\n'+gPergunta(g,D,hoje,est)}
  if(g.passo==='valor'){if(n&&n<10&&!(n===1&&g.ult))return de_novo('Escreva o valor em reais, ex.: *180*.');  // "2" no menu não vira R$ 2,00
    const v=n===1&&g.ult?g.ult:/^r?\$?\s*[\d.,]+\s+mil$/.test(t)?zValor(t.replace(/\s*mil$/,'').replace(/[r$\s]/g,''))*1000:zValor(t.replace(/\s/g,'').replace(/^r?\$/,''));if(!v)return de_novo('Não entendi o valor.');
    g.valor=v;g.passo=gProx(g);return gPergunta(g,D,hoje,est)}
  if(g.passo==='forma'){const f=n?G_FORMAS[n-1]||null:FORMAS[t]?[FORMAS[t],true]:A_RECEBER.some(x=>t.includes(x))?G_FORMAS[4]:null;
    if(!f)return de_novo(`Responda com um número de 1 a ${G_FORMAS.length}.`);g.forma=f[1]?f[0]:'Pix';g.pago=f[1];g.passo=gProx(g);return gPergunta(g,D,hoje,est)}
  if(g.passo==='conf'){const pac=D.pacientes.find(x=>x.id===g.pac);
    if(n===1||/^(sim|s|isso|pode|confirmo|gravar|sim, gravar|sim gravar)$/.test(t)){est.guia=null;return zLanca({pac,valor:g.valor,forma:g.forma,receber:!g.pago,data:g.data,dobro:g.dobro},D,api,est,hoje)}
    if(n===2||/^(nao|n|corrigir|errado)$/.test(t))return gInicio(D,est,hoje);
    if(n)return de_novo('Responda *1* para gravar ou *2* para corrigir.');est.guia=null;return undefined}
  const o=new Date(hoje+'T12:00');o.setDate(o.getDate()-1);
  const data=n===1?hoje:n===2?zISO(o):zData(t.replace(/^dia /,''),hoje,/^dia /.test(t)?'dia':'');
  if(!data)return de_novo('Não entendi a data.');
  const pac=D.pacientes.find(x=>x.id===g.pac);est.guia=null;
  return zLanca({pac,valor:g.valor,forma:g.forma,receber:!g.pago,data},D,api,est,hoje)}

// Recebimento, despesa, pacote e sessão no passo a passo (cobrança de 30/10 22h40: "isso sai também").
// A frase escrita só preenche; cada um termina em "Confere? 1. Sim, gravar". est.fluxo guarda só ids e números (LGPD).
const F_PASSOS={rec:['pac','item','valor','resto','data','conf'],desp:['cod','valor','data','conf'],pac:['pac','n','valor','forma','data','conf'],ses:['pac','data','conf']};
const F_CAT=[['Aluguel','aluguel'],['Condomínio','condominio'],['Água','agua'],['Luz','luz'],['Telefone','telefone'],['Internet','internet'],['Anuidade do conselho','anuidade'],['Limpeza','limpeza'],['Funcionário','funcionario'],['INSS','inss']];
const F_FORA=/^(oi|ola|ajuda|menu|resumo|plano|darf|a receber|desfazer|lancar|recebi|despesa|pacote|sessao|pacotes|posts?|cnpj|reforma|procuracao|comprovantes|recibos|conferir|indicar|status|quero cnpj|quero abrir( o)? cnpj)$|^dias\b/;
const F_TIT={rec:'Recebimento',desp:'Despesa',pac:'Pacote',ses:'Sessão do pacote'};
const fAbertos=(D,pac)=>D.atendimentos.filter(x=>x.pago===false&&!x.emitido&&(!pac||zDaPac(x,pac))).sort((a,b)=>a.data<b.data?-1:1);
const fItens=(D,f)=>(f.itens||[]).map(id=>D.atendimentos.find(x=>x.id===id)).filter(Boolean);
function fProx(f,D){for(const p of F_PASSOS[f.tipo]){
    if(p==='pac'&&!f.pac||p==='item'&&!f.itens||p==='valor'&&f.valor==null||p==='n'&&!f.n||p==='forma'&&!f.forma||p==='data'&&!f.data||p==='cod'&&!f.cod)return p;
    if(p==='resto'&&f.desc==null){const it=fItens(D,f);if(it.length===1&&f.valor<+it[0].valor-0.005)return p;f.desc=false}
    if(p==='conf')return p}}
function fPergunta(f,D,hoje,est){const L=it=>zLista(est,it),pac=D.pacientes.find(x=>x.id===f.pac),cab=`*${F_TIT[f.tipo]}*`+(pac?` · ${gNome(D,pac.id)}`:'')+(f.cod?` · ${nomeCod(f.cod)}`:''),sair='\nPara sair: *sair*';
  if(f.passo==='pac'){if(!f.ops.length)return null;L(f.ops.map(id=>gNome(D,id)));
    return `${cab}\n${f.tipo==='rec'?'Quem pagou?':f.tipo==='ses'?'Sessão de quem?':'Pacote de quem?'}\n`+f.ops.map((id,i)=>`${i+1}. ${gNome(D,id)}`).join('\n')+'\nToque na opção ou escreva o nome.'+sair}
  if(f.passo==='item'){const ab=fAbertos(D,pac).slice(0,8);f.ops=ab.map(x=>x.id);const ops=ab.map(x=>`${zDBR(x.data)} · ${zBrl(x.valor)}`).concat(`Todos · ${zBrl(soma(ab))}`);L(ops);
    return `${cab}\nTem ${ab.length} em aberto${f.valor!=null?` e ela pagou ${zBrl(f.valor)}`:''}. Quais ela pagou?\n`+ops.map((o,i)=>`${i+1}. ${o}`).join('\n')+'\nMais de um? Escreva os números, ex.: *1 3*'+sair}
  if(f.passo==='valor'){const tot=f.tipo==='rec'?soma(fItens(D,f)):0;if(tot)L([`Tudo · ${zBrl(tot)}`]);
    return `${cab}\n${f.tipo==='rec'?'Quanto ela pagou?':f.tipo==='pac'?`Valor do pacote de ${f.n} sessões?`:'Qual o valor?'}\n`+(tot?`1. Tudo (${zBrl(tot)})\nou escreva o valor, ex.: *90*`:'Escreva o valor, ex.: *'+(f.tipo==='pac'?'1500':'230,45')+'*')+sair}
  if(f.passo==='resto'){const a=fItens(D,f)[0];L(['Ainda vai pagar','Dei desconto']);
    return `${cab} · ${zBrl(f.valor)}\nFaltam ${zBrl(a.valor-f.valor)}.\n1. Ela ainda vai pagar o resto\n2. Dei desconto (o recibo sai de ${zBrl(f.valor)})`+sair}
  if(f.passo==='cod'){L(F_CAT.map(x=>x[0]));return `${cab}\nQue conta?\n`+F_CAT.map((x,i)=>`${i+1}. ${x[0]}`).join('\n')+'\nOutra? Escreva o nome: gás, IPTU, ISS, material de escritório.'+sair}
  if(f.passo==='n')return `${cab}\nQuantas sessões? Escreva de 2 a 60, ex.: *10*`+sair;
  if(f.passo==='forma'){L(G_FORMAS.slice(0,4).map(x=>x[0]));return `${cab} · ${zBrl(f.valor)}\nComo pagou?\n`+G_FORMAS.slice(0,4).map((x,i)=>`${i+1}. ${x[0]}`).join('\n')+sair}
  if(f.passo==='data'){const o=new Date(hoje+'T12:00');o.setDate(o.getDate()-1);L([`Hoje (${zDBR(hoje)})`,`Ontem (${zDBR(zISO(o))})`]);
    return `${cab}\n${f.tipo==='ses'?'Quando foi a sessão?':f.tipo==='desp'?'Quando pagou?':'Quando ela pagou?'}\n1. Hoje (${zDBR(hoje)})\n2. Ontem (${zDBR(zISO(o))})\nou escreva a data, ex.: *25/10*`+sair}
  L(['Sim, gravar','Corrigir']);const dt=f.data===hoje?'hoje':zDBR(f.data),it=fItens(D,f);
  const linha=f.tipo==='rec'?`${pac.nome} pagou ${zBrl(f.valor)} ${f.data===hoje?'hoje':'em '+dt}`+(it.length>1?` · ${it.length} atendimentos (${it.map(x=>zDBR(x.data)).join(', ')}), um recibo só`:` · atendimento de ${zDBR(it[0].data)}`)+(f.desc?` · o resto (${zBrl(it[0].valor-f.valor)}) com desconto`:'')
    :f.tipo==='desp'?`${nomeCod(f.cod)} · ${zBrl(f.valor)} · paga ${dt}`:f.tipo==='pac'?`${pac.nome} · ${f.n} sessões · ${zBrl(f.valor)} · ${f.forma} · ${dt} · um recibo só`:`${pac.nome} · sessão de ${dt}`;
  return `*Confere ${f.tipo==='desp'?'a despesa':f.tipo==='pac'?'o pacote':f.tipo==='ses'?'a sessão':'o recebimento'}?*\n${linha}\n1. Sim, gravar\n2. Corrigir (passo a passo)`}
function fSegue(f,D,hoje,est){f.passo=fProx(f,D);return fPergunta(f,D,hoje,est)}
async function fInicio(tipo,D,api,est,hoje,pre){est.guia=null;est.escolha=null;est.receber=null;const f=Object.assign({tipo},pre||{});est.fluxo=f;
  if(tipo==='rec'){const ab=fAbertos(D);f.ops=[...new Set(ab.map(x=>(D.pacientes.find(p=>zDaPac(x,p))||{}).id).filter(Boolean))].sort((a,b)=>zNorm(gNome(D,a)).localeCompare(zNorm(gNome(D,b)))).slice(0,9);
    if(!f.ops.length){est.fluxo=null;return 'Ninguém está devendo agora. 👏'}}
  if(tipo==='pac')f.ops=gOps(D,gVistos(D)).ops.filter(id=>id!==G_NOVA);
  if(tipo==='ses'){let l=[];if(api.pacotes)try{l=await api.pacotes()}catch(e){est.fluxo=null;return zErro(String(e.message||e))}
    f.ops=l.filter(k=>k.sessoes>k.usadas).map(k=>(D.pacientes.find(p=>zNorm(p.nome)===zNorm(k.paciente))||{}).id).filter(Boolean).slice(0,9);
    if(f.pac&&!f.ops.includes(f.pac)){est.fluxo=null;return `${gNome(D,f.pac)} não tem pacote com saldo. Se ela pagou a sessão, escreva *lançar*.`}
    if(!f.ops.length){est.fluxo=null;return 'Nenhum pacote com saldo. Para lançar um, escreva *pacote*.'}}
  return fPac(f,D,hoje,est)}
// Depois de escolher a paciente: no recebimento, um só em aberto já vem escolhido; o valor que fecha os mais antigos escolhe vários (obs. 7)
function fPac(f,D,hoje,est){if(f.tipo==='rec'&&f.pac&&!f.itens){const ab=fAbertos(D,D.pacientes.find(x=>x.id===f.pac));
    if(!ab.length){est.fluxo=null;return `Não há nada a receber de ${gNome(D,f.pac)}. Mande *a receber* para ver a lista.`}
    if(ab.length===1)f.itens=[ab[0].id]}  // reunião o contador consultor 31/10 (item 17): com mais de um em aberto ela escolhe; nada de baixar "o primeiro da fila"
  if(f.tipo==='rec'&&f.valor!=null&&f.itens){const tot=soma(fItens(D,f));if(f.itens.length>1&&Math.abs(tot-f.valor)>0.01)f.itens=f.itens.slice(0,1);if(f.valor>soma(fItens(D,f))+0.005)f.valor=soma(fItens(D,f))}
  return fSegue(f,D,hoje,est)}
async function fResponde(t,linha,D,api,est,hoje){const f=est.fluxo,n=/^\d{1,2}$/.test(t)?+t:0,de_novo=x=>`${x}\n\n`+fPergunta(f,D,hoje,est);
  if(G_SAIR.test(t)){est.fluxo=null;return 'Cancelado. Nada foi gravado.'}
  if(F_FORA.test(t)){est.fluxo=null;return undefined}
  const pData=()=>{const o=new Date(hoje+'T12:00');o.setDate(o.getDate()-1);return n===1?hoje:n===2?zISO(o):zData(t.replace(/^dia /,''),hoje,/^dia /.test(t)?'dia':'')},pValor=()=>/^r?\$?\s*[\d.,]+\s+mil$/.test(t)?zValor(t.replace(/\s*mil$/,'').replace(/[r$\s]/g,''))*1000:zValor(t.replace(/\s/g,'').replace(/^r?\$/,''));
  if(f.passo==='pac'){let id=n?f.ops[n-1]:null;if(n&&!id)return de_novo(`Responda com um número de 1 a ${f.ops.length}.`);
    if(!id){const c=zAcha(D.pacientes.filter(p=>f.ops.includes(p.id)),zPartes(linha,hoje).nome);if(c.length!==1){if(c.length)f.ops=c.map(x=>x.id);return de_novo(c.length?'Tem mais de uma com esse nome: toque na certa.':`Não achei "${linha.trim()}" nesta lista.`)}id=c[0].id}
    f.pac=id;return fPac(f,D,hoje,est)}
  if(f.passo==='item'){const ns=[...new Set((t.match(/\d+/g)||[]).map(Number))];if(!ns.length||ns.some(k=>k<1||k>f.ops.length+1)||ns.length>1&&ns.includes(f.ops.length+1))return de_novo(`Responda com um número de 1 a ${f.ops.length+1}.`);
    const its=ns[0]===f.ops.length+1?f.ops.slice():ns.sort((a,b)=>a-b).map(k=>f.ops[k-1]),tot=soma(its.map(id=>D.atendimentos.find(x=>x.id===id)));
    if(f.valor!=null&&f.valor>tot+0.005)return de_novo(`Esses somam ${zBrl(tot)}, menos do que ela pagou (${zBrl(f.valor)}).`);
    if(f.valor!=null&&its.length>1&&Math.abs(f.valor-tot)>0.01)return de_novo(`Esses somam ${zBrl(tot)}. Para pagar parte, escolha um atendimento só.`);
    f.itens=its;return fSegue(f,D,hoje,est)}
  if(f.passo==='valor'){const tot=f.tipo==='rec'?soma(fItens(D,f)):0;if(n===1&&tot){f.valor=tot;return fSegue(f,D,hoje,est)}
    if(n&&n<10)return de_novo('Escreva o valor em reais, ex.: *180*.');const v=pValor();if(!v)return de_novo('Não entendi o valor.');
    if(tot&&v>tot+0.005)return de_novo(`É mais do que está em aberto (${zBrl(tot)}).`);
    if(f.tipo==='rec'&&f.itens.length>1&&Math.abs(v-tot)>0.01){f.itens=f.itens.slice(0,1);if(v>soma(fItens(D,f))+0.005)return de_novo(`Para pagar parte, escolha um atendimento só.`)}
    f.valor=v;return fSegue(f,D,hoje,est)}
  if(f.passo==='resto'){if(n!==1&&n!==2)return de_novo('Responda *1* ou *2*.');f.desc=n===2;return fSegue(f,D,hoje,est)}
  if(f.passo==='cod'){const c=n?F_CAT[n-1]:null,k=c?c[1]:Object.keys(DESP).find(x=>zNorm(linha).split(/\s+/).includes(x))||(/escritorio|material/.test(t)?'escritorio':null);
    if(!k)return de_novo('Não achei essa conta.');f.cod=DESP[k];return fSegue(f,D,hoje,est)}
  if(f.passo==='n'){const q=+t;if(!(q>=2&&q<=60))return de_novo('O pacote vai de 2 a 60 sessões.');f.n=q;return fSegue(f,D,hoje,est)}
  if(f.passo==='forma'){const g=n?G_FORMAS[n-1]:FORMAS[t]?[FORMAS[t]]:null;if(!g||n>4)return de_novo('Responda com um número de 1 a 4.');f.forma=g[0];return fSegue(f,D,hoje,est)}
  if(f.passo==='data'){const d=pData();if(!d)return de_novo('Não entendi a data.');if(d>hoje)return de_novo('Essa data ainda não chegou.');f.data=d;return fSegue(f,D,hoje,est)}
  if(n===2||/^(nao|n|corrigir|errado)$/.test(t))return fInicio(f.tipo,D,api,est,hoje);
  if(!(n===1||/^(sim|s|isso|pode|confirmo|gravar|sim, gravar|sim gravar)$/.test(t))){if(n)return de_novo('Responda *1* para gravar ou *2* para corrigir.');est.fluxo=null;return undefined}  // outro assunto: sai sem gravar
  est.fluxo=null;return fGrava(f,D,api,est,hoje)}
async function fGrava(f,D,api,est,hoje){const pac=D.pacientes.find(x=>x.id===f.pac);
  if(f.tipo==='desp')return zDespesa(f.cod,f.valor,f.data,D,api,est,hoje);
  if(f.tipo==='rec'){const it=fItens(D,f);if(it.length>1)return zRecebeVarios(it,f.data,api,est);const a=it[0],v=Math.min(f.valor,a.valor);
    try{await api.receber(a.id,v,f.data)}catch(e){return zErro(String(e.message||e))}
    a.valor-=v;if(a.valor<=0)a.pago=true;est.ultimo={tipo:'rec',txt:`recebimento de ${a.paciente}`};  // "desfazer" não apaga o atendimento de antes
    // Desconto (obs. 12): o recibo sai pelo que entrou; a diferença deixa de ser cobrada
    if(f.desc&&a.valor>0){const dif=a.valor;try{await api.apaga(a.id)}catch(e){return zErro(String(e.message||e))}a.valor=0;a.pago=true;
      return `✅ Recebido de ${a.paciente}: ${zBrl(v)}, com desconto de ${zBrl(dif)}. O recibo sai de ${zBrl(v)}, que é o que entrou.`}
    return `✅ Recebido de ${a.paciente}: ${zBrl(v)} (atendimento de ${zDBR(a.data)})`+(a.valor>0?`. Ainda falta ${zBrl(a.valor)}.`:'.')}
  if(f.tipo==='pac'){let r;try{r=await api.pacote(pac.id,f.data,f.valor,f.forma,f.n)}catch(e){return zErro(String(e.message||e))}
    D.atendimentos.unshift({id:r.atendimento,data:f.data,valor:f.valor,forma:f.forma,paciente:pac.nome,pago:true,emitido:false});
    const txt=`pacote de ${f.n} sessões de ${pac.nome} · ${zBrl(f.valor)} · ${f.forma} · ${f.data===hoje?'hoje':zDBR(f.data)}`;est.ultimo={tipo:'at',id:r.atendimento,txt};
    return `✅ ${txt.replace(/^./,x=>x.toUpperCase())}\nUm recibo só, na data do pagamento. A cada sessão escreva *sessão*. Errou? *desfazer*`}
  let r;try{r=await api.sessao(pac.id,f.data)}catch(e){const s=String(e.message||e);return /sem pacote/.test(s)?`${pac.nome} não tem pacote com saldo.`:zErro(s)}
  est.ultimo={tipo:'sess',id:r.sessao,txt:`sessão de ${pac.nome} em ${zDBR(f.data)}`};
  return `✅ Sessão de ${pac.nome} (${zDBR(f.data)}): ${r.usadas} de ${r.sessoes}. `+(r.restam?`Restam ${r.restam}.`:'Pacote encerrado.')+' Errou? *desfazer*'}

// Uma linha da mensagem. est = memória da conversa (escolha entre homônimas, último lançamento).
async function zLinha(linha,D,api,est,hoje){const t=zNorm(linha);
  if(!t)return null;
  if(est.receber&&!/^\d{1,2}$/.test(t))est.receber=null;
  // Bloquear (obs. 32): aviso de aparelho novo que não foi ela; confirma antes porque desliga também o celular dela
  if(est.bloq){est.bloq=false;if(/^(1|sim|sim, bloquear|bloquear)$/.test(t)){if(!api.bloquear)return 'Anotado.';try{await api.bloquear()}catch(e){return zErro(String(e.message||e))}
      return `🔒 Bloqueado. Todos os aparelhos e o link foram desligados, e o PIN foi zerado.\nPara voltar sozinha, sem esperar ninguém: entre em ${SITE}/entrar.html com o seu e-mail (chega um código de 6 números) e toque em Ajuda > Segurança > *Gerar link e PIN novos*. Sem e-mail na conta? A Lado a Lado Saúde manda o link novo aqui. Não repasse o PIN a ninguém.`}
    if(/^(2|nao|não)$/.test(t))return 'Certo, nada foi bloqueado.'}
  if(/^(desbloquear|desbloqueio|novo link|link novo|esqueci (o )?pin|troquei de celular)$/.test(t))return `Para um link e PIN novos, sem esperar ninguém: entre em ${SITE}/entrar.html com o seu e-mail (chega um código de 6 números) e toque em Ajuda > Segurança > *Gerar link e PIN novos*. Trocou de número? Lá mesmo você salva o WhatsApp novo. Sem e-mail na conta? Mande *suporte acesso*.`;
  if(/^(bloquear|bloqueia|bloqueio|nao fui eu|não fui eu)$/.test(t)){est.bloq=true;zLista(est,['Sim, bloquear','Não']);
    return 'Bloquear desliga *todos* os aparelhos, inclusive o seu, e o link. Você recebe um link novo da Lado a Lado Saúde e cria outro PIN. Bloquear agora?\n1. Sim, bloquear\n2. Não'}
  if(est.confirma){const r=await zConfirma(t,D,api,est,hoje);if(r!==undefined)return r}
  if(est.guia){const r=await gResponde(t,linha,D,api,est,hoje);if(r!==undefined)return r}
  if(est.fluxo){const r=await fResponde(t,linha,D,api,est,hoje);if(r!==undefined)return r}
  if(G_SAIR.test(t))return 'Nada em andamento. Mande *ajuda* para ver as opções. Para não receber avisos comerciais, mande *parar mensagens*.';
  if(/^(lancar|lanca|lancamento|novo atendimento|atendimento)$/.test(t))return gInicio(D,est,hoje);
  if(/^(recebi|recebimento|recebeu|pagou|receber pagamento)$/.test(t))return fInicio('rec',D,api,est,hoje);
  if(/^(despesa|nova despesa|conta|lancar despesa)$/.test(t))return fInicio('desp',D,api,est,hoje);
  if(/^(pacote|novo pacote)$/.test(t))return fInicio('pac',D,api,est,hoje);
  if(/^(sessao|sessao do pacote|abater sessao)$/.test(t))return fInicio('ses',D,api,est,hoje);
  if(/^(novo|nova|paciente nova|novo paciente|nova paciente|cadastrar|cadastrar paciente)$/.test(t)){est.fluxo=null;est.guia={passo:'novo',so:true,ops:[]};return gPergunta(est.guia,D,hoje,est)}
  // 21/12/2026 (Prontidão 05:20): o botão "Mandar oi" do cadastro da EMPRESA (empresa/entrar.js) manda "Acabei de cadastrar minha empresa"; isso não pode cair no parser de paciente. PJ é sob consulta (mesma frase do funil de visitante).
  if(/acabei de cadastrar (a |o )?(minha |nossa )?(empresa|clinica)/.test(t))return `Olá, ${(D.nome||'').split(' ')[0]}! 💚 Recebemos o cadastro da sua empresa na Lado a Lado Saúde.\n\nProfissionais da saúde com CNPJ: gestão fiscal e organização *sob consulta pelo WhatsApp*. Sem cobrança agora; a equipe combina o escopo antes de começar (serviços privativos de contador dependem de contador habilitado no CRC). Se precisar de algo enquanto isso, mande *suporte* e a sua dúvida.`;
  // 13/12/2026 (Lote 15, adendo do robô): saudação simples ou "acabei de criar minha conta" (cliente recém-cadastrada, sem fluxo ativo) recebe BOAS-VINDAS com 3 atalhos, sem cair no parser de paciente; "ajuda"/"menu" seguem com o menu completo
  if((/^(oi|ola|bom dia|boa tarde|boa noite)\b/.test(t)&&t.split(' ').length<=3)||/acabei de (criar|fazer) (a |o )?(minha |meu )?(conta|cadastro)/.test(t))return `Olá, ${(D.nome||'').split(' ')[0]}! 💚 Que bom ter você aqui na Lado a Lado Saúde. Para começar, mande:\n• *lançar*: registrar um atendimento\n• *procuração*: o passo a passo do e-CAC\n• *ajuda*: tudo o que eu faço`;
  if(/^(ajuda|menu|\?)\b/.test(t)&&t.split(' ').length<=3)return `Olá, ${(D.nome||'').split(' ')[0]}! `+AJUDA;
  {const q=zPergunta(t);if(q)return q}
  if(zEhPergunta(t,linha)&&!zAcha(D.pacientes,t.split(/\s+/).slice(0,2)).length){const b=zBib(t,D);if(b)return b+'\nNão era isso? Mande *suporte* e a sua dúvida.'}
  if(/^(resumo|mes|extrato|quanto)$/.test(t))return zResumo(D,hoje);
  if(/^(plano|plano do ano|meu ano|projecao do ano)$/.test(t)){   // 20/11: interligado ao cartão "Plano do ano" do app (app/plano.js)
    const P=planoAno(D.atendimentos.filter(x=>x.pago!==false),D.despesas,hoje.slice(0,4),hoje);
    return `*Plano do ano ${P.ano}*\n`+planoTexto(P).map(x=>'• '+x).join('\n')+`\n\nPara definir o seu orçado e ver mês a mês, abra o app: Início > Plano do ano.`}
  if(/^(reforma|reforma tributaria|cbs|ibs|2027)$/.test(t)){const ano=hoje.slice(0,4),rec=soma(D.atendimentos.filter(x=>x.pago!==false&&x.data.startsWith(ano))),r=reforma(rec,ano);
    return `*Reforma tributária*: PIS, Cofins e ISS viram CBS (federal) e IBS. O Carnê-Leão não muda.
• *2026*: só teste, você não paga nada.
• *2027*: quem recebe mais de ${zBrl(r.lim)} no ano como pessoa física passa a emitir nota fiscal e pagar CBS. Saúde tem 60% de desconto: perto de 3,5% do recebido (estimativa, a alíquota ainda não saiu).
• *2029 a 2032*: o ISS da prefeitura cai aos poucos e o IBS sobe. *2033*: ISS acaba; perto de 10,6% no total (estimativa).
• Abaixo da linha: nada muda, segue o recibo do Receita Saúde.
Você em ${ano}: ${zBrl(rec)} recebidos (${Math.round(r.p*100)}% da linha). ${r.p<0.8?'Folgada.':'Perto ou acima: mande *cnpj* para comparar com empresa.'}`}
  if(/^(fixas|contas fixas|contas atrasadas|conferir contas)$/.test(t))return zFixasTexto(D,hoje);
  if(/^(cnpj|empresa|pj)( 20| inss 20)?$/.test(t)){const p20=/20$/.test(t),c=cnpjAviso(D.atendimentos.filter(x=>x.pago!==false),D.despesas,hoje.slice(0,7),p20);
    const r=!c?'Para comparar pessoa física e CNPJ preciso de 3 meses completos com atendimentos lançados.':c.mostra?c.txt:`Pela média de ${zBrl(c.R)} por mês, o CNPJ ainda não compensa: ${c.eco>0?`a economia seria de só ${zBrl(c.eco)} por mês`:`ele custaria ${zBrl(-c.eco)} a mais por mês`}. Eu aviso se isso mudar.`;
    return c?r+(p20?'\nConta com o INSS do plano de 20%.':'\nConta com o INSS do plano simplificado (11% do salário mínimo). Mande *cnpj 20* para ver com o plano de 20%.'):r}
  // Pacote Vire CNPJ: "quero" (resposta ao aviso) ou "quero conversar" vira pedido no Admin
  if(/^(quero cnpj|quero abrir( o)? cnpj)$/.test(t)){if(!api.pedido)return 'Anotado. A Lado a Lado Saúde vai chamar você aqui.';
    const c=cnpjAviso(D.atendimentos.filter(x=>x.pago!==false),D.despesas,hoje.slice(0,7));
    try{await api.pedido('cnpj',c?Math.round(c.R):null,c?c.eco:null)}catch(e){return zErro(String(e.message||e))}
    return 'Anotado ✅ Seu pedido sobre CNPJ está *sob consulta*: a equipe combina o escopo com você aqui antes de começar (serviços privativos de contador dependem de contador habilitado no CRC). Sem cobrança agora e sem compromisso.'}
  if(/^(procuracao|como faco a procuracao|procuracao e-?cac)$/.test(t))return PROCURACAO.replace('{CPF}',/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(api.procurador||'')&&!/^0+$/.test(String(api.procurador).replace(/\D/g,''))?'*'+api.procurador+'*':'o CPF que a Lado a Lado Saúde te manda aqui em seguida');
  if(/^(fiz|feita|pronto|ja fiz)( a)? procuracao$|^procuracao (feita|pronta|ok)$|^(a )?procuracao (autorizada|concluida|criada|gerada|cadastrada|enviada|assinada)$|^(ja )?(fiz|criei|autorizei|cadastrei|gerei)( a| minha)? (procuracao|autorizacao)( autorizada)?$|^autorizacao (feita|concluida|autorizada)$|^autorizada$/.test(t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,''))){if(!api.pedido)return 'Recebido! A Lado a Lado Saúde confere no e-CAC.';
    try{await api.pedido('procuracao',null,null)}catch(e){return zErro(String(e.message||e))}
    return 'Recebido ✅ A Lado a Lado Saúde confere no e-CAC em até 1 dia útil e avisa aqui.'}
  if(/^(posts?|meus posts|bonus)$/.test(t)){if(!api.posts)return 'Não há posts prontos para você aqui. Presença nas redes é um serviço à parte.';
    let l;try{l=await api.posts()}catch(e){return zErro(String(e.message||e))}
    return l&&l.length?`Seus posts de ${l.mes}:\n`+l.map((x,i)=>`${i+1}. ${x.nome}: ${x.url}`).join('\n')+'\nOs links valem 7 dias. Cada post vem com a legenda pronta; confira antes de publicar.'
      :'Não há posts prontos para você aqui. Presença nas redes é um serviço à parte.'}
  if(/^(darf|imposto|carne[ -]?leao)$/.test(t))return zDarf(D,hoje);
  if(/^(ja )?paguei( o)?( darf| carne[ -]?leao| imposto)?( r?\$? ?[\d.,]+)?$|^darf pago$/.test(t))return zPaguei(t,D,api,hoje);
  if(/^(a receber|receber|pendentes?|devendo)$/.test(t))return zReceber(D);
  // Perguntas do jeito que se fala, sem número: "quanto já recebi esse mês?", "quanto pago de imposto?", "quem me deve?"
  if(!/\d/.test(t)){if(/\b(imposto|carne|darf|leao)\b/.test(t)&&/\b(quanto|qual|tenho|vou|devo|pagar|pago)\b/.test(t))return zDarf(D,hoje);
    if(/\bquem\b.*\b(deve|devendo|falta|pagou)\b|\b(falta|ainda) receber\b/.test(t))return zReceber(D);
    if(/\bquanto\b.*\b(recebi|ganhei|faturei|entrou|fiz|tirei)\b|\bcomo (esta|ta) (o|meu) mes\b/.test(t))return zResumo(D,hoje)}
  // Dias das sessões pelo zap (supabase/042): vale para o último lançamento. "dias 20 22 27 29" ou "dias 20, 22, 27 e 29 de outubro"
  {const m=t.match(/^dias(?: das sessoes)?[: ]+(.+)$/);if(m){
    const u=est.ultimo;if(!u||u.tipo!=='at'||!u.id)return 'Primeiro lance o atendimento (escreva *lançar*). Depois mande *dias* com os dias das sessões, por exemplo: *dias 20 22 27 29*.';
    if(!api.definirDias)return 'Para informar os dias das sessões, use o app, no campo "Dias das sessões" do lançamento.';
    const mesNome=(m[1].match(/janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro/)||[])[0];
    const nums=[...new Set((m[1].replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g,x=>x.split('/')[0]).match(/\d{1,2}/g)||[]).map(Number))].filter(n=>n>=1&&n<=31);
    if(!nums.length)return 'Não entendi os dias. Exemplo: *dias 20 22 27 29*.';
    const at=D.atendimentos.find(x=>x.id===u.id),base=(at&&at.data)||hoje,ano=+base.slice(0,4),mp=+base.slice(5,7),dp=+base.slice(8,10);
    const MN=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
    const iso=n=>{let y=ano,mo=mesNome?MN.indexOf(mesNome)+1:(n>dp?mp-1:mp);if(mo<1){mo=12;y--}if(mesNome&&mo>mp)y--;return `${y}-${String(mo).padStart(2,'0')}-${String(n).padStart(2,'0')}`};
    const dias=nums.map(iso).sort();
    try{await api.definirDias(u.id,dias)}catch(e){return zErro(String(e.message||e))}
    return `✅ Dias das sessões guardados: ${dias.map(zDBR).join(', ')}. O recibo sai com esses dias na descrição. Algum dia é de outro mês? Mande de novo com o mês, por exemplo: *dias 20 22 27 29 de outubro*.`}}
  // Pedido de NOTA FISCAL pelo zap (supabase/060, mesmo molde do recibo; só empresa com CNPJ): abre o pedido com relógio de 24 h
  if(/^(pedir|quero|preciso( d[oe])?|solicito|solicitar|emitir|emite|gerar|manda|mandar)( o| um| meu| os| uma| a)? ?(nota fiscal|notas fiscais|nota|notas|nfse|nfs-e)\b/.test(t)){
    if(!api.pedirNota)return 'Para pedir a nota fiscal, abra o app e toque em *Pedir a nota fiscal* na área da sua empresa. Se preferir, mande *suporte*.';
    let r;try{r=await api.pedirNota('Pedido pelo zap: '+String(linha||'').slice(0,200))}catch(e){return /sem cnpj/.test(String(e.message||e))?'A nota fiscal é para empresa com CNPJ. Informe o CNPJ no app (Ajuda > Tenho CNPJ) e peça de novo.':zErro(String(e.message||e))}
    const quando=r&&r.prazo_ate?new Date(r.prazo_ate).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
    return `Pedido de nota fiscal recebido ✅ Você recebe a nota, ou o motivo de não termos conseguido, em até 1 dia útil${quando?' (até '+quando+')':''}. Para acompanhar, mande *status nota*.`}
  if(/^(status nota( fiscal)?|cade( a)? (minha )?nota( fiscal)?|como esta( a)?( minha)? nota( fiscal)?)$/.test(t)){
    if(!api.statusNota)return 'Veja o andamento no app, na área da sua empresa.';
    let r;try{r=await api.statusNota()}catch(e){return zErro(String(e.message||e))}
    if(!r)return 'Você ainda não tem pedido de nota fiscal. Mande *pedir nota* quando quiser.';
    const f=d=>new Date(d).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    if(r.situacao==='nao_consegui')return 'Ainda não conseguimos emitir a nota. Motivo: '+(r.motivo||'em análise')+'.';
    if(r.situacao==='desistiu')return 'O último pedido de nota foi cancelado. Mande *pedir nota* para abrir outro.';
    if(r.situacao&&r.situacao!=='feito')return 'Seu pedido de nota está em andamento. Entrega em até 1 dia útil'+(r.prazo_ate?' (até '+f(r.prazo_ate)+')':'')+'.';
    const L=r.ultimo_lote;return 'Sua última nota foi entregue'+(r.entregue_em?' em '+f(r.entregue_em):'')+'. ✅'+(L?` Confirmadas ${L.linhas} nota(s) de ${L.mes.split('-').reverse().join('/')}.`:'')}
  // Pedido de recibo pelo zap (SLA de no máximo 24 h, supabase/039): abre o pedido com relógio e responde com o prazo
  if(/^(pedir|quero|preciso( d[oe])?|solicito|solicitar|emitir|emite|gerar|manda|mandar)( o| um| meu| os| uma)? ?recibos?\b/.test(t)||/^recibo (agora|pra hoje|urgente)$/.test(t)){
    if(!api.pedirRecibo)return 'Para pedir o recibo, abra o app e toque em *Pedir o recibo agora*. Se preferir, mande *suporte*.';
    let r;try{r=await api.pedirRecibo('Pedido pelo zap: '+String(linha||'').slice(0,200))}catch(e){return zErro(String(e.message||e))}
    const quando=r&&r.prazo_ate?new Date(r.prazo_ate).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
    // supabase/113: o pedido tem número de referência e cobre os pagamentos ainda sem recibo (sem a função nova, os campos não vêm e a frase é a de antes)
    const cob=r&&r.referencia?` Ref. ${r.referencia}`+(r.totais&&r.totais.qtd_solicitado?`: ${r.totais.qtd_solicitado} pagamento${r.totais.qtd_solicitado>1?'s':''}, ${zBrl(+r.totais.valor_solicitado)}.`:'.'):'';
    return `Pedido recebido ✅${cob} Você recebe o recibo, ou o motivo de não termos conseguido, em até 1 dia útil${quando?' (até '+quando+')':''}. Para acompanhar, mande *status*.`}
  if(/^(status|cade( o)? (meu )?recibo|como esta( o)?( meu)? (pedido|recibo))$/.test(t)){
    if(!api.statusRecibo)return 'Veja o andamento no app, na tela de lançar.';
    let r;try{r=await api.statusRecibo()}catch(e){return zErro(String(e.message||e))}
    if(!r)return 'Você ainda não tem pedido de recibo. Mande *pedir recibo* quando quiser.';
    const f=d=>new Date(d).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    if(r.legenda&&r.situacao!=='desistiu')return r.legenda+'.'+(r.situacao==='feito'?' ✅':r.situacao==='nao_consegui'?' Motivo: '+(r.motivo||'em análise')+'.':' Entrega em até 1 dia útil'+(r.prazo_ate?' (até '+f(r.prazo_ate)+')':'')+'.'); // supabase/113
    if(r.situacao==='feito')return 'Seu último recibo foi entregue em '+f(r.entregue_em||r.criado_em)+'. ✅';
    if(r.situacao==='nao_consegui')return 'Ainda não conseguimos emitir. Motivo: '+(r.motivo||'em análise')+'.';
    if(r.situacao==='desistiu')return 'O último pedido foi cancelado. Mande *pedir recibo* para abrir outro.';
    return 'Seu pedido está em andamento. Entrega em até 1 dia útil'+(r.prazo_ate?' (até '+f(r.prazo_ate)+')':'')+'.'}
  // Entrega do recibo (obs. 14 e 15): ela pede de novo a qualquer hora e encaminha à paciente ou a quem a paciente pedir (filha, plano)
  {const m=t.match(/^(?:recibos?|pdfs?)(?: (?:da|do|de))?(?: (.+))?$/);if(m){const nome=m[1]&&!/^(do mes|deste mes|mes)$/.test(m[1])?m[1]:'';
    const ps=nome?zAcha(D.pacientes,nome.split(' ')):[];if(nome&&!ps.length)return `Não achei paciente com o nome "${nome}". Mande *recibos* para receber todos do mês.`;
    if(!api.recibos)return 'Os PDFs dos recibos chegam aqui assim que a Lado a Lado Saúde emitir no Receita Saúde, em até 1 dia útil do seu pedido (escreva *pedir recibo*).';
    let r;try{r=await api.recibos(ps.length===1?ps[0]:null)}catch(e){return zErro(String(e.message||e))}
    if(!r||!r.enviados)return r&&r.mes?`Não achei o PDF ${ps.length===1?'de '+ps[0].nome+' ':''}em ${r.mes}. Se ele já foi emitido, mande *suporte* que a Lado a Lado Saúde reenvia.`
      :'Ainda não há recibo emitido para mandar. Eles chegam aqui assim que a Lado a Lado Saúde emitir no Receita Saúde, em até 1 dia útil do seu pedido.';
    return `Mandei ${r.enviados} PDF${r.enviados>1?'s':''} de ${r.mes}. Para entregar: toque e segure no PDF > *Encaminhar* > escolha a paciente, ou quem ela pediu (filha, plano de saúde). O recibo também fica no app Receita Saúde da paciente (gov.br).`+(r.restam>0?(r.pedido?` Faltam ${r.restam} PDF${r.restam>1?'s':''} deste pedido: responda *recibos* de novo que eu mando os próximos.`:` Há mais ${r.restam} PDF${r.restam>1?'s':''} neste mês: peça pelo nome (ex.: *recibo Maria*).`):'')}}
  if(/^(conferir|conferencia|trimestre|conferir gov|conferir recibos)$/.test(t))return zTrimestre(D,hoje);
  {const so=linha.replace(/[\s.\-]/g,'');if(/^(boleto\s*)?\d{44,48}$/i.test(so)){const r=zBoleto(so.replace(/\D/g,''),hoje);if(r)return r}}
  if(/^(desfazer|desfaz|apagar|apaga|cancela|cancelar)$/.test(t)){const u=est.ultimo;
    if(!u)return 'Não tenho lançamento recente seu para desfazer. Para apagar outro, use o app (aba Lançar).';
    if(u.tipo==='rec')return `O último foi um ${u.txt}: esse se corrige no app (aba Lançar). Nada foi apagado.`;
    try{await api[{desp:'apagaDespesa',sess:'apagaSessao'}[u.tipo]||'apaga'](u.id)}catch(e){return zErro(String(e.message||e))}
    est.ultimo=null;return `Desfeito: ${u.txt}.`}
  // Comprovantes pendentes (obs. 24): toda despesa sem foto fica na lista até chegar a cópia; foto + número prende à despesa
  if(/^(comprovantes?|comprovantes? pendentes?|pendencias?)$/.test(t)){const l=zSemComprovante(D);
    if(!l.length)return 'Todas as despesas lançadas têm comprovante guardado. 👏';est.comprov=l.slice(0,10).map(x=>x.id);
    return `*Despesas sem comprovante* (${l.length})\n`+l.slice(0,10).map((x,i)=>`${i+1}. ${nomeCod(x.codigo)} · ${zBrl(x.valor_pago||x.valor)} · ${zDBR(x.data)}`).join('\n')
      +'\nMande a foto ou o PDF de cada uma com o número na legenda, ex.: foto com *1*. Guarde por 5 anos.'}
  if(/^\d{1,2}$/.test(t)&&est.comprov&&est.foto){const id=est.comprov[+t-1];if(!id)return `Responda com um número de 1 a ${est.comprov.length}.`;
    if(!api.comprovante)return 'Anotado.';try{await api.comprovante(id,est.foto.caminho)}catch(e){return zErro(String(e.message||e))}
    const d=D.despesas.find(x=>x.id===id);if(d)d.obs=(d.obs?d.obs+' · ':'')+'comprovante '+est.foto.caminho;est.foto=null;
    const r=zSemComprovante(D).length;return `📎 Comprovante preso à despesa ${d?nomeCod(d.codigo)+' de '+zBrl(d.valor_pago||d.valor):''}. `+(r?`Faltam ${r}: mande *comprovantes* para ver.`:'Nenhuma pendente agora. 👏')}
  // Escolha do que ela recebeu: "2" ou o último número = todos
  if(/^\d{1,2}$/.test(t)&&est.receber){const r=est.receber,ab=r.ids.map(id=>D.atendimentos.find(x=>x.id===id&&x.pago===false)).filter(Boolean);est.receber=null;
    if(!ab.length)return 'Esses já foram recebidos.';const i=+t;if(i<1||i>r.ids.length+1)return `Responda com um número de 1 a ${r.ids.length+1}.`;
    return zRecebeVarios(i===r.ids.length+1?ab:[ab.find(x=>x.id===r.ids[i-1])].filter(Boolean),r.data,api,est)}
  // Escolha entre homônimas: "2"
  if(/^\d$/.test(t)&&est.escolha){const e=est.escolha,p=e.opcoes[+t-1];if(!p)return `Responda com um número de 1 a ${e.opcoes.length}.`;
    est.escolha=null;return zLanca(Object.assign(e.pedido,{pac:p}),D,api,est,hoje)}
  // Paciente nova: novo Maria Silva 12345678909 [paga 98765432100] (quem paga diferente do paciente, ensaio 29/10 obs. 16: a mãe, o filho)
  let m=linha.match(/^\s*(novo|nova|cadastrar|cadastra)\s+(.+?)\s+(?:cpf\s*)?([\d.\-\s]{11,14}?)(?:\s+(?:paga|pagador|quem paga|pago por)\s*:?\s*(?:cpf\s*)?([\d.\-\s]{11,14}))?\s*$/i);
  if(m){const cpf=m[3].replace(/\D/g,''),nome=m[2].replace(/\bcpf\b/i,'').trim(),pag=(m[4]||'').replace(/\D/g,'');
    if(!zCpf(cpf))return 'Esse CPF não confere. Mande de novo: *novo Nome Sobrenome 123.456.789-09*';
    if(pag&&!zCpf(pag))return 'O CPF de quem paga não confere. Mande de novo: *novo Nome Sobrenome CPF paga CPF de quem paga*';
    if(nome.split(/\s+/).length<2)return 'Mande o nome completo, como vai no recibo: *novo Nome Sobrenome CPF*';
    try{const id=await api.paciente(nome,cpf,pag&&pag!==cpf?pag:null),ja=D.pacientes.find(x=>x.id===id);  // o banco devolve a que já tem o CPF (obs. 5)
      if(ja)return `Esse CPF já é de *${ja.nome}*: não cadastrei de novo. Para lançar: escreva *lançar*`;
      D.pacientes.push({id,nome});return `Cadastrada: ${nome}`+(pag&&pag!==cpf?'. O recibo sai no CPF dela, com quem paga no campo do pagador':'')+`. Agora é só escrever *lançar*`}
    catch(e){return zErro(String(e.message||e))}}
  if(/^(novo|nova|cadastrar|cadastra)\b/.test(t))return 'Para cadastrar, escreva *paciente nova* e eu peço o nome e o CPF.';
  // Indicação (revisão item 19): código e link para mandar à colega
  if(/^(indicar|indicacao|indique|codigo)$/.test(t)){if(!api.indicacao)return 'Em breve.';let x;try{x=await api.indicacao()}catch(e){return zErro(String(e.message||e))}
    return `Seu código: *${x.codigo}*. A colega ganha mais 30 dias de teste, além dos 7 grátis, e você ganha 1 mês quando ela assinar.\nEncaminhe este link para ela: ${SITE}/venda.html?ind=${x.codigo}`
      +(x.indicadas?`\n${x.indicadas} já usaram seu código, ${x.pagaram} assinaram.`:'')}
  // Foto do comprovante lida (revisão item 14): "sim" lança o que foi lido
  if(/^(sim|s|ok|isso|pode|confirmo)$/.test(t)&&est.foto&&est.foto.lido){const l=est.foto.lido;
    return zDespesa(DESP[l.tipo],l.valor,l.data,D,api,est,hoje)}
  // Pacotes (revisão item 9): "Maria pacote 10 1500 pix" (1 recibo, na data do pagamento), "Maria sessão" (abate 1), "pacotes" (saldos)
  if(/^pacotes$/.test(t)){if(!api.pacotes)return 'Pacotes ainda não disponíveis.';let l;try{l=await api.pacotes()}catch(e){return zErro(String(e.message||e))}
    return l.length?'*Pacotes com saldo*\n'+l.map(k=>`• ${k.paciente}: ${k.sessoes-k.usadas} de ${k.sessoes} (pago ${zDBR(k.data)})`).join('\n'):'Nenhum pacote com saldo. Para lançar um, escreva *pacote*.'}
  m=t.match(/^(.+?) pacote (?:de )?(\d{1,2})(?: sessoes| sessao)?(?: (.*))?$/);
  if(m){const q=zPartes(m[1]+' '+(m[3]||''),hoje),c=zAcha(D.pacientes,q.nome),n=+m[2];
    return fInicio('pac',D,api,est,hoje,Object.assign({data:q.data||hoje},n>=2&&n<=60?{n}:{},q.valor?{valor:q.valor}:{},q.forma?{forma:q.forma}:{},c.length===1?{pac:c[0].id}:{}))}
  m=t.match(/^(.+?) sessao(?: (.*))?$/);
  if(m&&api.sessao){const c=zAcha(D.pacientes,m[1].split(' ')),data=m[2]?zData(m[2].replace(/^dia /,''),hoje,m[2].startsWith('dia ')?'dia':''):hoje;
    return fInicio('ses',D,api,est,hoje,Object.assign(data?{data}:{},c.length===1?{pac:c[0].id}:{}))}
  const p=zPartes(linha,hoje);
  // Recebeu: "Maria recebi 90" ou "recebi Maria" só preenche o passo a passo do recebimento
  const iR=p.nome.findIndex(x=>/^(recebi|recebido|pagou|quitou)$/.test(x));
  if(iR>=0||p.resto.some(x=>/^(recebi|recebido|pagou|quitou)$/.test(x))){const nome=p.nome.filter((x,i)=>i!==iR&&!/^(desconto|descontei|abati)$/.test(x)),cand=zAcha(D.pacientes,nome);
    const desc=p.resto.concat(p.nome).some(x=>/^(desconto|descontei|abati)$/.test(x));
    if(nome.length&&!cand.length)return `Não achei "${nome.join(' ')}". Escreva *recebi* e escolha na lista.`;
    return fInicio('rec',D,api,est,hoje,Object.assign({data:p.data||hoje},p.valor?{valor:p.valor}:{},desc?{desc:true}:{},cand.length===1?{pac:cand[0].id}:{}))}
  // Despesa: "aluguel 1200" (ou "despesa aluguel 1200")
  const n0=p.nome[0]==='despesa'||p.nome[0]==='paguei'?p.nome.slice(1):p.nome;
  if(DESP[n0[0]]&&(n0!==p.nome||!zAcha(D.pacientes,p.nome).length))return fInicio('desp',D,api,est,hoje,Object.assign({cod:DESP[n0[0]],data:p.data||hoje},p.valor?{valor:p.valor}:{}));
  if(!p.nome.length){if(!p.valor)return 'Não entendi. '+AJUDA;const r=gInicio(D,est,hoje);est.guia.valor=p.valor;return r}
  return gFrase(p,zAcha(D.pacientes,p.nome).slice(0,9),D,est,hoje)}

// Travas do ensaio 29/10 antes de gravar: valor fora do padrão (obs. 3) e lançamento em dobro (obs. 6).
// est.confirma guarda só ids e números (LGPD); "sim" grava, "não" descarta, um valor novo corrige.
// A conta do "fora do padrão" fica em regras.js (foraAt, foraDesp), a mesma do app.
const zFora=f=>!f?null:f.media?`está bem ${f.acima?'acima':'abaixo'} do que você costuma lançar${f.dela?' para ela':''} (${zBrl(f.media)})`
  :f.baixo?'parece baixo para essa conta':f.alto==='at'?'é um valor alto para um atendimento':'é um valor alto para essa conta';
const zForaAt=(D,pac,valor)=>zFora(foraAt(D.atendimentos,pac.nome,valor,zNorm)),zForaDesp=(D,cod,valor)=>zFora(foraDesp(D.despesas,D.fixas,cod,valor));
function zPedeConfirma(est,c,txt,porque){est.confirma=c;zLista(est,['Sim, gravar','Não, corrigir']);
  return `⚠️ ${txt}: ${porque}. Está certo?\n1. Sim, gravar assim\n2. Não, corrigir\nou escreva o valor certo, ex.: *1500*`}
async function zConfirma(t,D,api,est,hoje){const c=est.confirma;est.confirma=null;
  const v=/^r?\$?\s*[\d.,]+(\s+mil)?$/.test(t)&&!/^[12]$/.test(t)?(x=>/mil$/.test(t)?x*1000:x)(zValor(t.replace(/\s*mil$/,'').replace(/[r$\s]/g,''))):null;
  if(/^(1|sim|s|isso|pode|confirmo|sim, gravar|sim gravar)$/.test(t)||v){if(v)c.valor=v;c.ok=true;
    if(c.tipo==='desp')return zDespesa(c.cod,c.valor,c.data,D,api,est,hoje,c.ok&&!v);
    const pac=D.pacientes.find(x=>x.id===c.pac);return zLanca({pac,valor:c.valor,forma:c.forma,receber:c.receber,data:c.data,ok:!v,dobro:c.dobro},D,api,est,hoje)}
  if(/^(2|nao|n|corrigir|nao, corrigir|cancela|cancelar)$/.test(t))return 'Não gravei. Para lançar de outro jeito, escreva *lançar*.';
  return undefined}
async function zLanca(p,D,api,est,hoje){const data=p.data||hoje,forma=p.forma||'Pix',pago=!p.receber;
  if(data>hoje)return 'Essa data ainda não chegou. Lance no dia do atendimento.';
  const c={tipo:'at',pac:p.pac.id,valor:p.valor,forma,receber:!pago,data},qual=`${p.pac.nome} · ${zBrl(p.valor)} · ${zDBR(data)}`,
    mesmo=D.atendimentos.filter(x=>zDaPac(x,p.pac)&&x.data===data);
  if(!p.dobro&&mesmo.some(x=>Math.abs(x.valor-p.valor)<0.01))
    {est.confirma=Object.assign(c,{dobro:true});zLista(est,['Sim, outra sessão','Não']);
    return `Já está lançado: ${qual}. Não gravei de novo.\nFoi outra sessão no mesmo dia?\n1. Sim, gravar mais uma\n2. Não`}
  if(!p.dobro&&!p.ok&&mesmo.length){c.dobro=true;return zPedeConfirma(est,c,qual,`ela já tem ${mesmo.length===1?'um atendimento':mesmo.length+' atendimentos'} neste dia (${mesmo.map(x=>zBrl(x.valor)).join(', ')}). É mais um`)}
  const fora=!p.ok&&zForaAt(D,p.pac,p.valor);if(fora){c.dobro=p.dobro;return zPedeConfirma(est,c,qual,fora)}
  // Local (obs. 17): o mesmo do último atendimento dela; com um local só, ele
  const ult=D.atendimentos.find(x=>zDaPac(x,p.pac)&&x.local_id),lo=(D.locais||[]).length===1?D.locais[0]:ult&&(D.locais||[]).find(l=>l.id===ult.local_id)||null;
  let id;try{id=await api.lanca(p.pac.id,data,p.valor,forma,pago,lo&&lo.id)}catch(e){return zErro(String(e.message||e))}
  D.atendimentos.unshift({id,data,valor:p.valor,forma,paciente:p.pac.nome,pago,emitido:false,local_id:lo&&lo.id});
  const txt=`${p.pac.nome} · ${zBrl(p.valor)} · ${pago?forma:'a receber'} · ${data===hoje?'hoje':zDBR(data)}`+(lo&&D.locais.length>1?` · ${lo.nome}`:'');est.ultimo={tipo:'at',id,txt};
  const mes=hoje.slice(0,7),noMes=D.atendimentos.filter(x=>x.pago!==false&&x.data.startsWith(mes));
  return `✅ ${txt}\nNo mês: ${zBrl(soma(noMes))} em ${noMes.length}. Errou? *desfazer*`}

// Recebeu vários de uma vez: cada um pago na data do dinheiro; o fechamento junta num recibo só, com os dias na descrição (obs. 7 e 8)
async function zRecebeVarios(itens,data,api,est){
  try{for(const a of itens){await api.receber(a.id,+a.valor,data);a.pago=true}}catch(e){return zErro(String(e.message||e))}
  est.ultimo={tipo:'rec',txt:`recebimento de ${itens[0].paciente}`};
  return `✅ Recebido de ${itens[0].paciente}: ${zBrl(soma(itens))} `+(itens.length>1?` por ${itens.length} atendimentos (${itens.map(x=>zDBR(x.data)).join(', ')}). Sai um recibo só, na data do pagamento, com os dias na descrição.`:` (atendimento de ${zDBR(itens[0].data)}).`)}
async function zDespesa(cod,valor,data,D,api,est,hoje,ok){
  // Contas amarradas aos locais (obs. 19): 2 locais com 3 contas de energia no mês está errado; pergunta antes
  const locs0=D.locais.filter(l=>TIPOS[l.tipo]&&TIPOS[l.tipo][1]>0),ja=D.despesas.filter(x=>x.codigo===cod&&x.data.slice(0,7)===data.slice(0,7));
  if(!ok&&IMOVEL.includes(cod)&&ja.length>=Math.max(1,locs0.length))
    return zPedeConfirma(est,{tipo:'desp',cod,valor,data},`${nomeCod(cod)} ${zBrl(valor)}`,`você já lançou ${ja.length===1?'uma conta':ja.length+' contas'} disso em ${ZAP_MESES[+data.slice(5,7)-1]} (${ja.map(x=>zBrl(x.valor_pago||x.valor)).join(', ')}) para ${Math.max(1,locs0.length)===1?'1 local':locs0.length+' locais'}. É de outro local ou foi lançada duas vezes`);
  const fora=!ok&&zForaDesp(D,cod,valor);if(fora)return zPedeConfirma(est,{tipo:'desp',cod,valor,data},`${nomeCod(cod)} ${zBrl(valor)}`,fora);
  const locs=D.locais.filter(l=>TIPOS[l.tipo]&&TIPOS[l.tipo][1]>0),loc=IMOVEL.includes(cod)&&locs[0]||null;
  const primeira=!D.despesas.some(x=>x.codigo===cod),fo=est.foto;try{const id=await api.despesa(cod,data,valor,loc&&loc.id,fo?'pelo WhatsApp · comprovante '+fo.caminho:undefined);est.foto=null;
    D.despesas.unshift({id,data,codigo:cod,valor});
    const txt=`${nomeCod(cod)}: ${zBrl(valor)} em ${zDBR(data)}`;est.ultimo={tipo:'desp',id,txt};
    return `✅ Despesa lançada. ${txt}`+(loc&&TIPOS[loc.tipo][1]<1?` (abate ${Math.round(TIPOS[loc.tipo][1]*100)}% por ser ${TIPOS[loc.tipo][0].toLowerCase()}).`:'.')+' Errou? *desfazer*'+(primeira?'\n'+zDicaDesp(cod):'')}
  catch(e){return zErro(String(e.message||e))}}

// Resposta à foto do comprovante: o que foi lido (confirmar com "sim") ou o pedido do tipo e do valor
function zFotoPergunta(l){return l?`📎 Comprovante guardado. Li: *${nomeCod(DESP[l.tipo])}*, ${zBrl(l.valor)}, ${l.data.split('-').reverse().join('/')}.\nEstá certo? Responda *sim*. Se não, escreva *despesa* e eu pergunto passo a passo.`
  :'📎 Comprovante guardado. Agora escreva *despesa* e eu pergunto a conta, o valor e o dia; a foto vai junto.'}

// Suporte (revisão item 26, projeto/manual-suporte.md): "suporte ..." vira pedido no Admin, com o texto inteiro
const SUPORTE=/^(suporte|conversar|quero conversar|atendente|atendimento|falar com (alguem|uma pessoa|a assessoria|voces)|ajuda humana|reclamacao|problema)\b/;
const SUPORTE_OK='Recebido. Uma pessoa da Lado a Lado Saúde responde aqui em até 1 dia útil (segunda a sexta, 8h às 18h). Se for erro num recibo já emitido, a correção é sem custo.';
// Mensagem inteira (pode ter várias linhas). Devolve o texto da resposta; est é alterado no lugar.
// Triagem antes da pessoa (ensaio 29/10, obs. 42): o assunto vem primeiro; emissão e imposto são prioridade (prazo e multa)
const S_TEMAS=[['Recibo ou emissão',true],['Imposto, DARF ou apuração',true],['Lançar ou usar o app',false],['Plano ou pagamento',false],['Outra dúvida',false]];
const S_AJUDA={2:'Antes, veja se resolve: *lançar* faz passo a passo, *desfazer* apaga o último, *ajuda* mostra tudo.',3:'Antes, veja se resolve: no app, Ajuda > Seu plano mostra o plano e a cobrança em aberto.'};
const zTema=t=>/recibo|emiss|emitir|receita saude|pdf/.test(t)?0:/darf|imposto|carne|leao|apura|multa|declara/.test(t)?1:/plano|pagamento|cobranca|boleto|cartao|assinatura/.test(t)?3:/lanc|app|senha|pin|link|entrar/.test(t)?2:4;
// Reunião o contador consultor 31/10 (item 20): o simples o sistema resolve; só vai a uma pessoa o que precisa. Achou na biblioteca: responde e pergunta se resolveu.
function zTriagem(tema,texto,D,est){const b=zBib(zNorm(texto),D);if(!b)return null;est.suporte={passo:'resolveu',tema,texto};zLista(est,['Sim, resolveu','Falar com a equipe']);
  return `${b}\n\nResolveu?\n1. Sim\n2. Não, quero falar com uma pessoa`}
async function zSuporte(tema,texto,api,D,novo){const [nome,pri]=S_TEMAS[tema];if(!api.suporte)return SUPORTE_OK;
  try{await api.suporte(`[${nome}${pri?' · PRIORIDADE':''}${novo?' · Biblioteca nova':''}] ${texto}`)}catch(e){return zErro(String(e.message||e))}
  return pri?'Recebido, com prioridade: emissão e imposto têm prazo. Uma pessoa da Lado a Lado Saúde responde aqui hoje, até as 18h (segunda a sexta; no fim de semana, segunda cedo). Se for erro num recibo já emitido, a correção é sem custo.':SUPORTE_OK}
async function zapResponde(texto,D,api,est,hoje){const out=[];delete est.lista;const t0=zNorm(String(texto||'').split(/\n/)[0]);
  if(est.suporte){const sp=est.suporte;est.suporte=null;
    if(sp.passo==='resolveu'){if(/^(1|sim|s|resolveu|sim, resolveu|obrigad[ao])\b/.test(t0))return 'Que bom! Qualquer coisa, é só chamar.';
      if(/^(2|nao|n)\b/.test(t0))return zSuporte(sp.tema,sp.texto,api,D,false)}
    else if(sp.passo==='tema'){const n=/^\d$/.test(t0)?+t0:0;if(n>=1&&n<=S_TEMAS.length){est.suporte={passo:'texto',tema:n-1};
        return `*${S_TEMAS[n-1][0]}*\n`+(S_AJUDA[n-1]?S_AJUDA[n-1]+'\nSe não resolver, ':'')+'Escreva numa mensagem só o que aconteceu. Não escreva diagnóstico nem dado de saúde do paciente. Para sair: *sair*'}
      if(!G_SAIR.test(t0))est.suporte=sp}
    else if(!G_SAIR.test(t0)){const tx=String(texto).trim();return zTriagem(sp.tema,tx,D,est)||zSuporte(sp.tema,tx,api,D,zEhPergunta(zNorm(tx),tx))}
    if(G_SAIR.test(t0))return 'Certo, não abri o pedido.'}
  if(SUPORTE.test(t0)){const resto=String(texto).replace(/^\s*(falar com (alguem|uma pessoa|a assessoria|voces)|ajuda humana|\S+)\s*/i,'').trim();
    if(!resto){est.suporte={passo:'tema'};zLista(est,S_TEMAS.map(x=>x[0]));
      return '*Falar com a Lado a Lado Saúde*\nQual o assunto?\n'+S_TEMAS.map(([n,p],i)=>`${i+1}. ${n}${p?' (prioridade)':''}`).join('\n')}
    const tx=String(texto).trim(),tm=zTema(zNorm(resto));return zTriagem(tm,resto,D,est)||zSuporte(tm,tx,api,D,zEhPergunta(zNorm(resto),resto))}
  const linhas=String(texto||'').split(/\n+/).filter(l=>l.trim()).slice(0,20);
  for(const [i,l] of linhas.entries()){const r=await zLinha(l,D,api,est,hoje);if(r)out.push(r);
    if(est.guia&&i<linhas.length-1){out.push('Um lançamento por vez: depois deste, mande o próximo.');break}}
  return out.join('\n\n')||AJUDA}

if(typeof module!=='undefined')module.exports={zAtrasados,zBoleto,zTrimestre,zapResponde,zFotoPergunta,zSemana1,zPartes,zAcha,zData,zValor,AJUDA,PROCURACAO};
