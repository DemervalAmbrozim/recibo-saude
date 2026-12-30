/* Simulador de impacto da Reforma Tributária, v1 (30/12/2026). Função PURA: sem tela, sem rede, sem gravar nada. Dinheiro em CENTAVOS INTEIROS
   (nunca float; ver app/shared/dinheiro.js). Estimativa: não substitui o contador responsável.
   Entrada: {ano, regime:'pf'|'mei'|'simples'|'presumido', profissao, receitaMensalCentavos | receitaAnualCentavos}.
   Devolve {status, emiteNota, avisos[], rodape, ...números quando existe norma lida}. Onde falta norma lida, status 'perguntar-contador'. */
(function(raiz){
  'use strict';
  const P=(typeof module!=='undefined'&&module.exports)?require('./reforma-parametros.js'):raiz.ReformaParametros;
  const RODAPE='Estimativa; não substitui o contador responsável.';
  const REGIMES=['pf','mei','simples','presumido'];
  function inteiro(v,nome){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0)throw new TypeError(nome+' deve ser inteiro de centavos, zero ou positivo');return v}
  // x * a * b / 10^8 arredondado meio-para-longe-do-zero, só com BigInt (x em centavos; a e b em pontos-base)
  function parte(centavos,aBp,bBp){const n=BigInt(centavos)*BigInt(aBp)*BigInt(bBp),d=100000000n;return Number((n*2n+d)/(d*2n))}
  // Alíquotas efetivas em pontos-base: CBS = (referência − 0,1 p.p.) × (1 − redução); IBS = ibs × (1 − redução). redBp: 0 a 10000.
  // Os pontos-base devolvidos são só informativos (podem ser fracionários com outra redução); o dinheiro passa por parte(), com BigInt.
  function aliquotasEfetivas(ano,reducaoBp){
    const ref=P.cbsReferenciaBp[ano];if(ref===undefined||P.cbsAbatimentoBp[ano]===undefined||P.ibsBp[ano]===undefined)return null;
    if(!Number.isInteger(reducaoBp)||reducaoBp<0||reducaoBp>10000)throw new RangeError('redução inválida');
    const fator=10000-reducaoBp;
    return {cbsBp:(ref-P.cbsAbatimentoBp[ano])*fator/10000,ibsBp:P.ibsBp[ano]*fator/10000,fatorBp:fator};
  }
  function simulaReforma(e){
    if(!e||typeof e!=='object')throw new TypeError('entrada ausente');
    if(!REGIMES.includes(e.regime))throw new RangeError('regime desconhecido: '+e.regime);
    const semProf=e.profissao===undefined,prof=semProf?'outra':e.profissao;
    if(!P.profissoesAnexoIII.includes(prof)&&!P.profissoesFora.includes(prof))throw new RangeError('profissão desconhecida: '+prof);
    if(!Number.isInteger(e.ano)||e.ano<2026||e.ano>2100)throw new RangeError('ano inválido');
    const mensal=e.receitaMensalCentavos===undefined?null:inteiro(e.receitaMensalCentavos,'receitaMensalCentavos');
    const anualInf=e.receitaAnualCentavos===undefined?null:inteiro(e.receitaAnualCentavos,'receitaAnualCentavos');
    if(mensal===null&&anualInf===null)throw new TypeError('informe receitaMensalCentavos ou receitaAnualCentavos');
    const anual=anualInf!==null?anualInf:Number(BigInt(mensal)*12n);
    if(!Number.isSafeInteger(anual))throw new RangeError('receita anual fora do limite seguro');
    if(mensal!==null&&anualInf!==null&&BigInt(mensal)*12n!==BigInt(anualInf))throw new RangeError('receita mensal x 12 diferente da receita anual informada');
    const base={ano:e.ano,regime:e.regime,receitaAnualCentavos:anual,rodape:RODAPE,avisos:[]};
    if(semProf)base.avisos.push('Profissão não informada: tratada como "outra" (o contador confirma a alíquota).');
    // 2026: sem recolhimento de CBS (Decreto 12.955, art. 464, caput; LC 214, art. 348, §1º; a apuração é meramente informativa, art. 464, §1º); Simples fora das alíquotas de teste (LC 214, art. 348, III, c)
    if(e.ano===P.anoDispensado){
      base.avisos.push(e.regime==='simples'?'Em 2026 as alíquotas de teste não se aplicam a quem é do Simples Nacional (LC 214, art. 348).':'Em 2026 não há recolhimento de CBS para quem cumprir as obrigações acessórias (Decreto 12.955, art. 464; LC 214, art. 348, §1º); a apuração é só informativa.');
      return {...base,status:'dispensado-2026',emiteNota:null};
    }
    if(e.ano>2028){base.avisos.push('Para '+e.ano+' em diante a norma ainda não foi lida neste simulador: pergunte ao contador.');return {...base,status:'perguntar-contador',emiteNota:null}}
    if(e.regime==='mei'||e.regime==='simples'){base.avisos.push('Para MEI e Simples Nacional a partilha do IBS/CBS em '+e.ano+' (LC 123) ainda não foi lida neste simulador: pergunte ao contador.');return {...base,status:'perguntar-contador',emiteNota:null}}
    // nanoempreendedor: só pessoa física, receita INFERIOR a 50% do limite do MEI do ano (LC 238 + Decreto 12.955, art. 25, IV)
    if(e.regime==='pf'){
      const limite=Math.floor(P.limiteMeiCentavos[e.ano]*P.nanoPercentual/100);
      base.limiteCentavos=limite;
      if(anual<limite){base.avisos.push('Receita anual abaixo do limite de nanoempreendedor: não é contribuinte do IBS/CBS neste cenário. Confirme com o contador qual ano de receita conta.');return {...base,status:'nao-contribuinte',emiteNota:false}}
      base.avisos.push('Receita anual a partir do limite de nanoempreendedor: passa a ser contribuinte, com nota fiscal e cadastro pelo CPF. Confirme com o contador qual ano de receita conta.');
    }
    if(P.profissoesFora.includes(prof)){base.avisos.push('Esta atividade não aparece no Anexo III lido (redução de 60%): o contador confirma a alíquota.');return {...base,status:'perguntar-contador',emiteNota:true}}
    const al=aliquotasEfetivas(e.ano,P.reducaoSaudeBp);
    if(!al){base.avisos.push('A alíquota de referência da CBS de '+e.ano+' ainda não foi lida neste simulador: pergunte ao contador.');return {...base,status:'perguntar-contador',emiteNota:true}}
    const mes=mensal!==null?mensal:Number((BigInt(anual)*2n+12n)/24n);   // meia-unidade para cima, só com BigInt
    base.avisos.push('Vale só para serviço de saúde listado no Anexo III (classificação NBS do serviço, LC 214, art. 130). CBS e IBS foram arredondados cada um em separado: é premissa deste simulador, não texto de norma.');
    return {...base,status:'contribuinte',emiteNota:true,reducaoBp:P.reducaoSaudeBp,cbsBp:al.cbsBp,ibsBp:al.ibsBp,
      cbsMensalCentavos:parte(mes,P.cbsReferenciaBp[e.ano]-P.cbsAbatimentoBp[e.ano],al.fatorBp),ibsMensalCentavos:parte(mes,P.ibsBp[e.ano],al.fatorBp)};
  }
  const api={simulaReforma,aliquotasEfetivas,parte};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else raiz.ReformaSimulador=api;
})(typeof self!=='undefined'?self:this);
