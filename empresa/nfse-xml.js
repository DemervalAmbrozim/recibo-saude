// Leitura do XML da NFS-e Nacional (28/11/2026). Leiaute oficial: Anexo I SEFIN/ADN DPS e NFS-e, v1.01 de 09/02/2026 (portal gov.br/nfse, documentação atual), aba "LEIAUTE DPS_NFS-e".
// Caminhos lidos: NFSe/infNFSe (Id, nNFSe, cStat, dhProc, IBSCBS/totCIBS) e NFSe/infNFSe/DPS/infDPS (serie, nDPS, dhEmi, dCompet, cLocEmi, prest/regTrib/opSimpNac, toma/CNPJ|CPF,
// serv/cServ/cTribNac, valores/vServPrest/vServ, valores/trib/tribMun/tpRetISSQN e pAliq).
// SEGURANÇA: o XML vem de fora. O leitor recusa DOCTYPE e ENTITY, não executa nada e não acessa a rede. Só os campos acima são usados; o nome do tomador NÃO é lido (LGPD).
// O anexo do Simples (III ou V pelo Fator R) NÃO vem no XML: quem importa informa. Cancelamento não vem na NFS-e: é um evento à parte [CONFERIR COM O CONTADOR].
(function(g){
  'use strict';
  function parse(xml){
    var s=String(xml==null?'':xml);
    if(s.length>2000000)return {erro:'arquivo grande demais'};
    if(/<!DOCTYPE|<!ENTITY/i.test(s))return {erro:'XML recusado: contém DOCTYPE ou ENTITY'};
    s=s.replace(/^\uFEFF/,'').replace(/<\?xml[^>]*\?>/i,'').replace(/<!--[\s\S]*?-->/g,'');
    var raiz={nome:'#raiz',filhos:[],texto:''},pilha=[raiz],re=/<(\/)?([A-Za-z_][\w.\-:]*)([^>]*?)(\/)?>|([^<]+)/g,m;
    while((m=re.exec(s))){
      if(m[5]!==undefined){pilha[pilha.length-1].texto+=m[5];continue}
      var nome=m[2].replace(/^.*:/,'');
      if(m[1]){if(pilha.length<2||pilha[pilha.length-1].nome!==nome)return {erro:'XML mal formado perto de </'+nome+'>'};pilha.pop();continue}
      var no={nome:nome,filhos:[],texto:'',atr:{}},ar=/([\w:\-]+)\s*=\s*("([^"]*)"|'([^']*)')/g,a;
      while((a=ar.exec(m[3]||'')))no.atr[a[1].replace(/^.*:/,'')]=a[3]!==undefined?a[3]:a[4];
      pilha[pilha.length-1].filhos.push(no);
      if(!m[4])pilha.push(no);
      if(pilha.length>60)return {erro:'XML fundo demais'};
    }
    if(pilha.length!==1)return {erro:'XML mal formado: tag sem fechamento'};
    return {raiz:raiz.filhos[0]||null};
  }
  function f(no,caminho){var p=String(caminho).split('/'),x=no;for(var i=0;i<p.length&&x;i++){x=x.filhos.filter(function(c){return c.nome===p[i]})[0]}return x||null}
  function t(no,caminho){var x=f(no,caminho);return x?x.texto.trim():''}
  var num=function(v){var n=+v;return v===''||isNaN(n)?null:n};
  var r2=function(n){return Math.round(n*100)/100};
  function lerNFSe(xml){
    var p=parse(xml);if(p.erro)return {ok:false,erros:[p.erro]};
    var nf=p.raiz;if(!nf||nf.nome!=='NFSe')return {ok:false,erros:['não é uma NFS-e (raiz NFSe não encontrada)']};
    var inf=f(nf,'infNFSe');if(!inf)return {ok:false,erros:['infNFSe ausente']};
    var d=f(inf,'DPS/infDPS');if(!d)return {ok:false,erros:['DPS/infDPS ausente']};
    var erros=[],alertas=[];
    var id=(inf.atr&&(inf.atr.Id||inf.atr.id))||'',chave=id.replace(/^\D+/,'');
    var serie=t(d,'serie'),nNFSe=t(inf,'nNFSe'),vServ=num(t(d,'valores/vServPrest/vServ')),emi=t(d,'dhEmi').slice(0,10),comp=t(d,'dCompet').slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(emi))erros.push('data de emissão (dhEmi) ilegível');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(comp))erros.push('data de competência (dCompet) ilegível');
    if(!(vServ>0))erros.push('valor do serviço (vServ) ilegível');
    if(!nNFSe)erros.push('número da NFS-e (nNFSe) ausente');
    if(!/^\d{44,50}$/.test(chave))alertas.push('identificador da NFS-e fora do padrão de 50 dígitos: a nota entra sem chave de acesso');
    var cnpjT=t(d,'toma/CNPJ'),cpfT=t(d,'toma/CPF');
    var op=t(d,'prest/regTrib/opSimpNac'),ret=t(d,'valores/trib/tribMun/tpRetISSQN'),cstat=t(inf,'cStat');
    if(op==='1')alertas.push('o prestador consta como NÃO optante pelo Simples Nacional nesta nota');
    if(cstat&&['100','102','103','107'].indexOf(cstat)<0)alertas.push('situação da NFS-e '+cstat+': confira se a nota vale');
    var vIR=num(t(d,'valores/trib/tribFed/vRetIRRF')),vCS=num(t(d,'valores/trib/tribFed/vRetCSLL')),vCP=num(t(d,'valores/trib/tribFed/vRetCP')),tpPC=t(d,'valores/trib/tribFed/piscofins/tpRetPisCofins');
    if(op!=='1'&&((vIR||0)>0||(vCS||0)>0||(tpPC&&tpPC!=='0')))alertas.push('a nota destaca retenção federal (IRRF, CSLL, PIS ou COFINS) e o prestador é optante pelo Simples: confira, pois a retenção não se aplica e o DAS seria pago por inteiro');
    if((vCP||0)>0)alertas.push('a nota destaca retenção de INSS (CP): confira se é cessão de mão de obra (Anexo IV)');
    if(erros.length)return {ok:false,erros:erros};
    var nota={tipo_operacao:'servico',incide_simples:op!=='1',serie:serie||'1',numero:nNFSe.replace(/^0+(?=\d)/,''),chave_acesso:/^\d{44,50}$/.test(chave)?chave:null,data_emissao:emi,data_competencia:comp,valor_total:r2(vServ),
      tomador_tipo:cnpjT?'pj':'pf',tomador_cnpj:/^\d{14}$/.test(cnpjT)?cnpjT:null,municipio_ibge:/^\d{7}$/.test(t(d,'cLocEmi'))?t(d,'cLocEmi'):null};
    void cpfT;
    return {ok:true,nota:nota,issRetido:ret==='2'||ret==='3',aliquotaISS:num(t(d,'valores/trib/tribMun/pAliq')),codigoServico:t(d,'serv/cServ/cTribNac'),
      ibs:num(t(inf,'IBSCBS/totCIBS/gIBS/vIBSTot')),cbs:num(t(inf,'IBSCBS/totCIBS/gCBS/vCBS')),situacao:cstat||null,alertas:alertas};
  }
  // monta os argumentos de pj_registrar_nota: o anexo e o Fator R são decisão do contador, não vêm no XML
  function paraRegistro(lida,opcoes){
    if(!lida||!lida.ok)return {ok:false,erros:['nota ilegível']};
    var o=opcoes||{};if(['I','II','III','IV','V'].indexOf(o.anexo)<0)return {ok:false,erros:['informe o anexo do Simples desta nota (III ou V para saúde, conforme o Fator R)']};
    return {ok:true,nota:lida.nota,itens:[{anexo:o.anexo,sujeito_fator_r:!!o.sujeitoFatorR,iss_retido:!!lida.issRetido,iss_fixo:!!o.issFixo,valor:lida.nota.valor_total}]};
  }
  // Evento de cancelamento da NFS-e (leiaute oficial Anexo II SEFIN/ADN PEDREGEVT/EVT v1.01 de 22/01/2026). Procura os campos pelo nome, porque a planilha oficial mostra o grupo
  // pedRegEvento ora dentro, ora ao lado de infEvento. Cancelam: e101101 (cancelamento), e105102 (por substituição), e105104 (deferido por análise fiscal), e305101 (por ofício).
  // NÃO cancelam: e101103 (só solicita a análise) e e105105 (análise indeferida).
  var CANCELA={e101101:'Cancelamento de NFS-e',e105102:'Cancelamento de NFS-e por substituição',e105104:'Cancelamento deferido por análise fiscal',e305101:'Cancelamento por ofício'},NAO={e101103:'Solicitação de análise fiscal para cancelamento',e105105:'Cancelamento indeferido por análise fiscal'};
  var MOTIVO={'1':'Erro na emissão','2':'Serviço não prestado','9':'Outros'};
  function acha(no,nome){if(!no)return null;if(no.nome===nome)return no;for(var i=0;i<no.filhos.length;i++){var r=acha(no.filhos[i],nome);if(r)return r}return null}
  function lerEventoCancelamento(xml){
    var p=parse(xml);if(p.erro)return {ok:false,erros:[p.erro]};
    var ev=p.raiz;if(!ev||ev.nome!=='evento')return {ok:false,erros:['não é um evento da NFS-e (raiz evento não encontrada)']};
    var ch=(acha(ev,'chNFSe')||{texto:''}).texto.trim();if(!/^\d{50}$/.test(ch))return {ok:false,erros:['chave da NFS-e (chNFSe) ausente ou fora do padrão de 50 dígitos']};
    var cod=Object.keys(CANCELA).concat(Object.keys(NAO)).filter(function(k){return acha(ev,k)})[0];
    if(!cod)return {ok:false,erros:['tipo de evento não reconhecido (esperado um evento de cancelamento da NFS-e)']};
    var g=acha(ev,cod),tx=function(n){var x=acha(g,n);return x?x.texto.trim():''},dh=(acha(ev,'dhEvento')||acha(ev,'dhProc')||{texto:''}).texto.trim().slice(0,10);
    var cancela=!!CANCELA[cod],cm=tx('cMotivo'),xm=tx('xMotivo');
    var motivo=(CANCELA[cod]||NAO[cod])+(cm&&MOTIVO[cm]?' (motivo '+cm+': '+MOTIVO[cm]+')':'')+(xm?': '+xm:'')+(tx('nProcAdm')?' (processo '+tx('nProcAdm')+')':'');
    return {ok:true,cancela:cancela,tipoEvento:cod.slice(1),chave:ch,data:/^\d{4}-\d{2}-\d{2}$/.test(dh)?dh:null,motivo:motivo.length<10?motivo+' (evento da NFS-e)':motivo,alerta:cancela?null:'este evento não cancela a nota'};
  }

  // Nota TOMADA: serviço contratado pela empresa (ela é o tomador). Devolve o fornecedor (CNPJ e razão social), os valores e as retenções federais destacadas.
  function lerNotaTomada(xml){
    var r=lerNFSe(xml);if(!r.ok)return r;
    var p=parse(xml),inf=f(p.raiz,'infNFSe'),d=f(inf,'DPS/infDPS'),cnpjP=t(d,'prest/CNPJ'),cpfP=t(d,'prest/CPF'),cnpjT=t(d,'toma/CNPJ'),erros=[];
    if(!/^\d{14}$/.test(cnpjT))erros.push('o tomador da nota não é uma empresa (CNPJ ausente)');
    if(!/^\d{14}$/.test(cnpjP))erros.push(cpfP?'nota de fornecedor pessoa física não entra como nota tomada':'CNPJ do fornecedor ausente');
    if(erros.length)return {ok:false,erros:erros};
    var tpPC=t(d,'valores/trib/tribFed/piscofins/tpRetPisCofins'),ret=function(c){return num(t(d,'valores/trib/tribFed/'+c))||0},pc=tpPC&&tpPC!=='0';
    return {ok:true,nota:{tomador_cnpj:cnpjT,fornecedor_cnpj:cnpjP,fornecedor_nome:t(d,'prest/xNome')||('Fornecedor '+cnpjP),serie:r.nota.serie,numero:r.nota.numero,chave_acesso:r.nota.chave_acesso,data_emissao:r.nota.data_emissao,data_competencia:r.nota.data_competencia,valor:r.nota.valor_total,
      iss_retido:r.issRetido,ret_irrf:ret('vRetIRRF'),ret_csll:ret('vRetCSLL'),ret_inss:ret('vRetCP'),ret_pis:pc?(num(t(d,'valores/trib/tribFed/piscofins/vPis'))||0):0,ret_cofins:pc?(num(t(d,'valores/trib/tribFed/piscofins/vCofins'))||0):0},alertas:r.alertas};
  }
  var api={lerNotaTomada:lerNotaTomada,lerNFSe:lerNFSe,paraRegistro:paraRegistro,lerEventoCancelamento:lerEventoCancelamento,parse:parse};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.NfseXml=api;
})(typeof window!=='undefined'?window:globalThis);
