// Prévia do evento S-2299 (desligamento) de empregado CLT, conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtDeslig, lidos em 02/12/2026 (referencias/esocial/arvores-xsd/evtDeslig.txt e o texto do leiaute).
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre a rescisão comum: motivo (Tabela 19), datas, aviso prévio indenizado, pensão alimentícia (indicador),
// um demonstrativo (dmDev) com as verbas do mês do desligamento (infoPerApur). NÃO cobre: RRA, períodos anteriores (infoPerAnt), processo trabalhista (procJudTrab, nrProcTrab), trabalho intermitente, sucessão, transferência de titularidade,
// mudança de CPF, quarentena (remunAposDeslig), consignado com garantia de FGTS, multiplos vínculos (infoMV) e empréstimo em folha (descFolha). Quem tiver esses casos precisa do contador.
// O código de cada rubrica (codRubr) e o ideTabRubr têm de existir na tabela S-1010 da empresa, e a matrícula tem de ser a do S-2200: este arquivo não cria nada disso. [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tag=(n,v)=>'<'+n+'>'+esc(v)+'</'+n+'>';
  const dataOk=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x||'')))return false;const [a,m,d]=String(x).split('-').map(Number),u=new Date(Date.UTC(a,m-1,d));return u.getUTCFullYear()===a&&u.getUTCMonth()===m-1&&u.getUTCDate()===d};
  const dec=(v,casas)=>(Math.round((+v+Number.EPSILON)*100)/100).toFixed(casas);
  const maisDias=(iso,n)=>{const [a,m,d]=iso.split('-').map(Number),u=new Date(Date.UTC(a,m-1,d+n));return u.toISOString().slice(0,10)};
  // Tabela 19 do Anexo I (motivos de desligamento): os 5 tipos que a rescisão da Folha calcula. 02 = sem justa causa; 07 = por iniciativa do empregado; 33 = acordo (art. 484-A da CLT, desde 11/11/2017).
  const MOTIVO={justa_causa:'01',sem_justa_causa:'02',termino_contrato:'06',pedido_demissao:'07',acordo:'33'};
  // códigos da Tabela 19 que NÃO implicam rescisão e por isso o leiaute proíbe no S-2299
  const NAO_RESCISAO=['11','12','13','25','28','29','30','34','36','43','44'];
  const motivoDeTipo=t=>MOTIVO[t]||null;
  // r: resultado de calculaRescisao (proventos e descontos com cod/desc/valor). Devolve as rubricas na forma do evento e a lista de códigos que precisam estar no S-1010.
  function rubricasDaRescisao(r,o={}){
    if(!r||!r.ok)return{ok:false,erros:['informe uma rescisão calculada']};
    const tab=String(o.ideTabRubr||'1'),it=[];
    [...(r.proventos||[]),...(r.descontos||[])].forEach(x=>{if(+x.valor>0)it.push({codRubr:String(x.cod),ideTabRubr:tab,vrRubr:+x.valor,indApurIR:0,descricao:x.desc})});
    return{ok:true,rubricas:it,codigosNoS1010:it.map(x=>x.codRubr+' - '+x.descricao)};
  }
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, cpfTrab, matricula, tipo|mtvDeslig, admissao, dtDeslig, hoje, dtAvPrv?, avisoIndenizado:true|false, dtProjFimAPI?, pensAlim:0|1|2|3, percAliment?, vrAlim?,
  //     estab:{tpInsc:1|4, nrInsc, codLotacao}, ideDmDev, indSimples?:1|2|3, grauExp?:1..4, rubricas:[{codRubr,ideTabRubr,vrRubr,indApurIR}], retif?:{nrRecibo}, observacoes?:[texto]}
  function montaS2299(d={}){
    const erros=[],e=d.empregador||{},es=d.estab||{},R=d.rubricas;
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=dig(e.nrInsc);if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):ni.length===11))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(dig(d.cpfTrab).length!==11)erros.push('cpfTrab deve ter 11 dígitos');
    const mat=String(d.matricula||'');if(!mat||mat.length>30)erros.push('matricula: de 1 a 30 caracteres (a mesma do S-2200)');
    const mtv=String(d.mtvDeslig||motivoDeTipo(d.tipo)||'');
    if(!/^\d{2}$/.test(mtv))erros.push('mtvDeslig: código de 2 dígitos da Tabela 19 (informe "tipo" da rescisão ou o código)');
    else if(NAO_RESCISAO.includes(mtv))erros.push('mtvDeslig '+mtv+' não implica rescisão do contrato e não pode ir no S-2299 (Tabela 19)');
    const dt=String(d.dtDeslig||'');
    if(!dataOk(dt))erros.push('dtDeslig: data do último dia trabalhado (aaaa-mm-dd)');
    else{if(dt<'2019-09-24')erros.push('dtDeslig deve ser igual ou posterior a 24/09/2019');
      if(dataOk(d.admissao)&&dt<d.admissao)erros.push('dtDeslig deve ser igual ou posterior à data de admissão');
      if(dataOk(d.hoje)&&dt>maisDias(d.hoje,10))erros.push('dtDeslig deve ser igual ou anterior à data de hoje acrescida de 10 dias')}
    if(d.dtAvPrv){if(!dataOk(d.dtAvPrv))erros.push('dtAvPrv: data de concessão do aviso prévio (aaaa-mm-dd)');
      else{if(dataOk(d.admissao)&&d.dtAvPrv<d.admissao)erros.push('dtAvPrv deve ser igual ou posterior à admissão');if(dataOk(dt)&&d.dtAvPrv>dt)erros.push('dtAvPrv deve ser igual ou anterior a dtDeslig')}}
    const api=d.avisoIndenizado===true?'S':d.avisoIndenizado===false?'N':'';
    if(!api)erros.push('avisoIndenizado: informe true (aviso prévio indenizado pago pelo empregador) ou false');
    if(api==='S'){if(!dataOk(d.dtProjFimAPI))erros.push('dtProjFimAPI: obrigatória quando há aviso indenizado (data projetada do fim do aviso, aaaa-mm-dd)');
      else if(dataOk(dt)&&d.dtProjFimAPI<dt)erros.push('dtProjFimAPI deve ser igual ou posterior a dtDeslig')}
    else if(d.dtProjFimAPI)erros.push('dtProjFimAPI só se informa com aviso indenizado');
    if(![0,1,2,3].includes(+d.pensAlim)||d.pensAlim==null||d.pensAlim==='')erros.push('pensAlim é obrigatório para empregado CLT: 0 (não há pensão), 1 (percentual), 2 (valor) ou 3 (os dois)');
    else{const p=+d.pensAlim;
      if([1,3].includes(p)&&!(+d.percAliment>0&&+d.percAliment<=100))erros.push('percAliment: percentual maior que 0 e até 100 quando há pensão em percentual');
      if([2,3].includes(p)&&!(+d.vrAlim>0))erros.push('vrAlim: valor maior que zero quando há pensão em valor');
      if(p===0&&(d.percAliment||d.vrAlim))erros.push('sem pensão (pensAlim 0), não informe percentual nem valor')}
    const id=String(d.ideDmDev||'');if(!id||id.length>30)erros.push('ideDmDev: de 1 a 30 caracteres, único no mês do desligamento para cada demonstrativo do trabalhador');
    if(![1,4].includes(+es.tpInsc))erros.push('estabelecimento: tpInsc 1 (CNPJ) ou 4 (CNO)');
    const en=dig(es.nrInsc);if(!(en.length===14||(+es.tpInsc===4&&en.length===12)))erros.push('estabelecimento: nrInsc deve ter 14 dígitos (CNPJ) ou 12 (CNO)');
    const lot=String(es.codLotacao||'');if(!lot||lot.length>30)erros.push('codLotacao: de 1 a 30 caracteres (a lotação tributária da empresa)');
    if(d.indSimples!=null&&d.indSimples!==''&&![1,2,3].includes(+d.indSimples))erros.push('indSimples: 1, 2 ou 3');
    if(d.grauExp!=null&&d.grauExp!==''&&![1,2,3,4].includes(+d.grauExp))erros.push('grauExp: 1 a 4');
    if(!Array.isArray(R)||!R.length)erros.push('informe ao menos 1 rubrica de folha (mesmo que o líquido seja zero por causa de descontos)');
    else{if(R.length>200)erros.push('no máximo 200 rubricas por demonstrativo e lotação');
      R.forEach((x,i)=>{const p='rubrica '+(i+1)+': ';
        if(!x.codRubr||String(x.codRubr).length>30)erros.push(p+'codRubr de 1 a 30 caracteres');
        if(!x.ideTabRubr||String(x.ideTabRubr).length>8)erros.push(p+'ideTabRubr de 1 a 8 caracteres');
        if(!(+x.vrRubr>0))erros.push(p+'vrRubr deve ser maior que zero');else if(dec(x.vrRubr,2).replace('.','').length>14)erros.push(p+'vrRubr com mais de 14 posições');
        if(x.qtdRubr!=null&&x.qtdRubr!==''&&!(+x.qtdRubr>0))erros.push(p+'qtdRubr, se informada, deve ser maior que zero');
        if(x.fatorRubr!=null&&x.fatorRubr!==''&&!(+x.fatorRubr>0))erros.push(p+'fatorRubr, se informado, deve ser maior que zero');
        if(dataOk(dt)&&dt>='2021-07-01'&&![0,1].includes(+x.indApurIR))erros.push(p+'indApurIR é obrigatório desde 2021-07: 0 (normal) ou 1 (situação especial)')})}
    if(d.retif&&d.retif.nrRecibo&&String(d.retif.nrRecibo).length!==23)erros.push('nrRecibo da retificação deve ter 23 caracteres');
    const obs=(d.observacoes||[]).map(String);if(obs.length>99||obs.some(x=>!x.trim()||x.length>255))erros.push('observacoes: até 99, cada uma de 1 a 255 caracteres');
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{indRetif:d.retif&&d.retif.nrRecibo?2:1,...(d.retif&&d.retif.nrRecibo?{nrRecibo:String(d.retif.nrRecibo)}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},
      ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},ideVinculo:{cpfTrab:dig(d.cpfTrab),matricula:mat},
      infoDeslig:{mtvDeslig:mtv,dtDeslig:dt,...(d.dtAvPrv?{dtAvPrv:d.dtAvPrv}:{}),indPagtoAPI:api,...(api==='S'?{dtProjFimAPI:d.dtProjFimAPI}:{}),pensAlim:+d.pensAlim,
        ...([1,3].includes(+d.pensAlim)?{percAliment:+d.percAliment}:{}),...([2,3].includes(+d.pensAlim)?{vrAlim:+d.vrAlim}:{}),...(obs.length?{observacoes:obs}:{}),
        verbasResc:{dmDev:{ideDmDev:id,infoPerApur:{ideEstabLot:{tpInsc:+es.tpInsc,nrInsc:en,codLotacao:lot,
          detVerbas:R.map(x=>({codRubr:String(x.codRubr),ideTabRubr:String(x.ideTabRubr),...(x.qtdRubr?{qtdRubr:+x.qtdRubr}:{}),...(x.fatorRubr?{fatorRubr:+x.fatorRubr}:{}),vrRubr:+(+x.vrRubr).toFixed(2),...(dt>='2021-07-01'?{indApurIR:+x.indApurIR}:{})})),
          ...(d.grauExp?{infoAgNocivo:{grauExp:+d.grauExp}}:{}),...(d.indSimples?{infoSimples:{indSimples:+d.indSimples}}:{})}}}}}};
    const I=ev.infoDeslig,L=I.verbasResc.dmDev.infoPerApur.ideEstabLot;
    const xml='<eSocial><evtDeslig><ideEvento>'+Object.entries(ev.ideEvento).map(([k,v])=>tag(k,v)).join('')+'</ideEvento>'
      +'<ideEmpregador>'+tag('tpInsc',ev.ideEmpregador.tpInsc)+tag('nrInsc',ev.ideEmpregador.nrInsc)+'</ideEmpregador>'
      +'<ideVinculo>'+tag('cpfTrab',ev.ideVinculo.cpfTrab)+tag('matricula',ev.ideVinculo.matricula)+'</ideVinculo>'
      +'<infoDeslig>'+tag('mtvDeslig',I.mtvDeslig)+tag('dtDeslig',I.dtDeslig)+(I.dtAvPrv?tag('dtAvPrv',I.dtAvPrv):'')+tag('indPagtoAPI',I.indPagtoAPI)+(I.dtProjFimAPI?tag('dtProjFimAPI',I.dtProjFimAPI):'')
      +tag('pensAlim',I.pensAlim)+(I.percAliment!=null?tag('percAliment',dec(I.percAliment,2)):'')+(I.vrAlim!=null?tag('vrAlim',dec(I.vrAlim,2)):'')
      +(I.observacoes?I.observacoes.map(x=>'<observacoes>'+tag('observacao',x)+'</observacoes>').join(''):'')
      +'<verbasResc><dmDev>'+tag('ideDmDev',I.verbasResc.dmDev.ideDmDev)+'<infoPerApur><ideEstabLot>'+tag('tpInsc',L.tpInsc)+tag('nrInsc',L.nrInsc)+tag('codLotacao',L.codLotacao)
      +L.detVerbas.map(x=>'<detVerbas>'+tag('codRubr',x.codRubr)+tag('ideTabRubr',x.ideTabRubr)+(x.qtdRubr?tag('qtdRubr',dec(x.qtdRubr,2)):'')+(x.fatorRubr?tag('fatorRubr',dec(x.fatorRubr,2)):'')+tag('vrRubr',dec(x.vrRubr,2))+(x.indApurIR!=null?tag('indApurIR',x.indApurIR):'')+'</detVerbas>').join('')
      +(L.infoAgNocivo?'<infoAgNocivo>'+tag('grauExp',L.infoAgNocivo.grauExp)+'</infoAgNocivo>':'')+(L.infoSimples?'<infoSimples>'+tag('indSimples',L.infoSimples.indSimples)+'</infoSimples>':'')
      +'</ideEstabLot></infoPerApur></dmDev></verbasResc></infoDeslig></evtDeslig></eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).','Os códigos de rubrica (codRubr/ideTabRubr) precisam existir na tabela S-1010 da empresa; sem isso o eSocial recusa. [CONFERIR COM O CONTADOR]',
      'O S-2299 só é aceito depois do S-2200 do mesmo vínculo (a matrícula tem de ser a mesma) e dos eventos de tabela S-1005, S-1010 e S-1020.',
      'O 13º proporcional da rescisão vai neste evento, como rubrica do demonstrativo: o contador confere se a empresa separa em outro demonstrativo. [CONFERIR COM O CONTADOR]'];
    if(/^esocial/i.test(id))alertas.push('ideDmDev começa com "eSocial": para empregador pessoa física (classTrib 21 ou 22) o leiaute proíbe isso nas 7 primeiras posições. [CONFERIR COM O CONTADOR]');
        if(mtv==='07'&&api==='S')alertas.push('Pedido de demissão com aviso indenizado pelo empregador é incomum: confira o motivo e o indicativo de aviso.');
    if(mtv==='02'&&api==='N')alertas.push('Rescisão sem justa causa sem aviso indenizado: confirme que o aviso foi trabalhado (informe dtAvPrv).');
    if(!d.grauExp)alertas.push('grauExp não informado: o grupo infoAgNocivo foi omitido. Se a empresa informa exposição a agente nocivo no S-1200, informe o mesmo grau aqui. [CONFERIR COM O CONTADOR]');
    const tot=R.reduce((s,x)=>s+ +x.vrRubr,0);alertas.push('Soma das rubricas informadas: '+dec(tot,2).replace('.',',')+' (proventos e descontos juntos: o tipo vem da S-1010; confira o líquido na rescisão).');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2299,rubricasDaRescisao,motivoDeTipo};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
