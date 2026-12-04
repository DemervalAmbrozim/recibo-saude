// Prévia do evento S-1010 (tabela de rubricas, INCLUSÃO) conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtTabRubrica, lidos em 02/12/2026
// (referencias/esocial/arvores-xsd/evtTabRubrica.txt, Anexo I tabelas 03 e 21 e o texto do leiaute para os códigos de incidência).
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração).
// Monta uma rubrica por evento, na forma do XSD (inclusão). Não cobre alteração, exclusão nem os grupos de processo judicial (ideProcessoCP, IRRF, FGTS, PIS/PASEP): quem tiver decisão judicial precisa do contador.
// O CATÁLOGO abaixo liga cada rubrica que a Folha emite à natureza (Tabela 03) e às incidências. "lido" = decorre direto da definição escrita no leiaute (ex.: "11 - Mensal" para o salário);
// "conferir" = a fonte lida não diz qual código a empresa deve usar: é decisão do contador. Nada aqui é inventado: o que não tem fonte vem marcado.
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tag=(n,v)=>'<'+n+'>'+esc(v)+'</'+n+'>';
  const CP=['00','01','11','12','13','14','15','16','21','22','25','26','31','32','34','35','51','91','92','93','94','95','96','97','98'];
  const FGTS=['00','11','12','21','31','91','92','93'];
  // Tabela 21 (IRRF): só os códigos que o catálogo usa e os que a tabela ainda aceita (os 0, 1, 15, 35, 44, 55, 78, 81-83 e 91-95 de 1 a 2 dígitos terminaram em 30/06/2021).
  const IRRF_OK=[9,11,12,13,14,31,32,33,34,41,42,43,46,47,48,51,52,53,54,61,62,63,64,65,66,67,68,70,71,72,73,74,75,76,77,79,700,701,702,703,704];
  // natRubr (Tabela 03) × tpRubr (1 provento, 2 desconto, 3 informativa, 4 informativa dedutora) × incidências CP / IRRF / FGTS, com a confiança de cada linha.
  const CATALOGO={
    '001':{nat:1000,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Salário: incidências mensais (CP 11 "Mensal", IRRF 11 "Remuneração mensal", FGTS 11 "mensal").'},
    '010':{nat:1003,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Horas extraordinárias: incidências mensais.'},
    '011':{nat:1003,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Horas extras 100%: mesma natureza das extras, incidências mensais.'},
    '020':{nat:1205,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Adicional noturno: incidências mensais.'},
    '030':{nat:1207,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Comissões: incidências mensais.'},
    '040':{nat:1012,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'DSR e feriado (a natureza 1002 terminou em 30/04/2024; vale a 1012): incidências mensais.'},
    '050':{nat:1409,tp:1,cp:'51',irrf:79,fgts:'00',conf:'conferir',obs:'Salário-família: CP 51 consta do leiaute; o código de IRRF da isenção (aqui 79, "Outras isenções") e o FGTS 00 são do contador.'},
    'R08':{nat:1004,tp:1,cp:'11',irrf:11,fgts:'11',conf:'lido',obs:'Banco de horas pago (não compensado): incidências mensais.'},
    'R01':{nat:6000,tp:1,cp:'11',irrf:11,fgts:'11',conf:'conferir',obs:'Saldo de salário na rescisão (dias do mês): parece seguir as incidências mensais do salário, mas a fonte lida não confirma; o contador decide.'},
    'R02':{nat:6003,tp:1,cp:'00',irrf:74,fgts:'21',conf:'conferir',obs:'Aviso prévio indenizado: FGTS 21 (aviso prévio indenizado) e IRRF 74 (indenização e rescisão) constam das tabelas; o contador confirma a CP 00.'},
    'R03':{nat:6002,tp:1,cp:'12',irrf:12,fgts:'12',conf:'lido',obs:'13º proporcional na rescisão: os códigos 12 são os de 13º salário.'},
    'R04':{nat:6007,tp:1,cp:'00',irrf:74,fgts:'00',conf:'conferir',obs:'Férias vencidas na rescisão: o contador confirma as incidências.'},
    'R05':{nat:6007,tp:1,cp:'00',irrf:74,fgts:'00',conf:'conferir',obs:'1/3 sobre férias vencidas na rescisão: o contador confirma as incidências.'},
    'R06':{nat:6006,tp:1,cp:'00',irrf:74,fgts:'00',conf:'conferir',obs:'Férias proporcionais na rescisão: o contador confirma as incidências.'},
    'R07':{nat:6006,tp:1,cp:'00',irrf:74,fgts:'00',conf:'conferir',obs:'1/3 sobre férias proporcionais na rescisão: o contador confirma as incidências.'},
    '110':{nat:9201,tp:2,cp:'31',irrf:41,fgts:'00',conf:'lido',obs:'INSS do empregado: CP 31 ("descontada do segurado, mensal") e IRRF 41 ("Previdência Social Oficial, remuneração mensal").'},
    'D01':{nat:9201,tp:2,cp:'31',irrf:41,fgts:'00',conf:'lido',obs:'INSS sobre saldo de salário: mesma incidência do INSS mensal.'},
    'D03':{nat:9201,tp:2,cp:'32',irrf:42,fgts:'00',conf:'lido',obs:'INSS sobre 13º: CP 32 ("descontada do segurado, 13º") e IRRF 42 ("PSO, 13º salário").'},
    '120':{nat:9203,tp:2,cp:'00',irrf:31,fgts:'00',conf:'lido',obs:'IRRF: IRRF 31 ("Retenção do IRRF sobre remuneração mensal").'},
    'D02':{nat:9203,tp:2,cp:'00',irrf:31,fgts:'00',conf:'lido',obs:'IRRF sobre saldo de salário: retenção mensal.'},
    'D04':{nat:9203,tp:2,cp:'00',irrf:32,fgts:'00',conf:'lido',obs:'IRRF sobre 13º: IRRF 32 ("Retenção do IRRF sobre 13º salário").'},
    '130':{nat:9216,tp:2,cp:'00',irrf:9,fgts:'00',conf:'lido',obs:'Desconto do vale-transporte: IRRF 9 ("verba transitada pela folha de natureza diversa").'},
    '101':{nat:9207,tp:2,cp:'11',irrf:11,fgts:'11',conf:'conferir',obs:'Faltas: desconto que reduz a base; a fonte lida não diz quais códigos usar. Costuma seguir o salário (11), mas o contador decide.'},
    '102':{nat:9210,tp:2,cp:'11',irrf:11,fgts:'11',conf:'conferir',obs:'DSR perdido por falta: mesmo cuidado das faltas.'},
    '103':{nat:9208,tp:2,cp:'11',irrf:11,fgts:'11',conf:'conferir',obs:'Atrasos: mesmo cuidado das faltas.'},
    '104':{nat:9221,tp:2,cp:'00',irrf:9,fgts:'00',conf:'conferir',obs:'Dias de férias pagos no recibo de férias: o contador confirma as incidências.'},
    '105':{nat:9207,tp:2,cp:'11',irrf:11,fgts:'11',conf:'conferir',obs:'Dias fora do contrato: o contador confirma a natureza e as incidências.'},
    'D05':{nat:6901,tp:2,cp:'00',irrf:9,fgts:'00',conf:'conferir',obs:'Aviso prévio não cumprido (desconto): o contador confirma as incidências.'},
    'D06':{nat:9214,tp:2,cp:'00',irrf:9,fgts:'00',conf:'conferir',obs:'Desconto do adiantamento de 13º já pago: o contador confirma as incidências.'}
  };
  const dataMes=x=>/^\d{4}-(0[1-9]|1[0-2])$/.test(String(x||''));
  // catalogoDaFolha: lista as rubricas emitidas pela Folha com a natureza e a confiança, para o contador conferir antes de montar o evento.
  const catalogoDaFolha=()=>Object.entries(CATALOGO).map(([cod,x])=>({codRubr:cod,natRubr:x.nat,tpRubr:x.tp,codIncCP:x.cp,codIncIRRF:x.irrf,codIncFGTS:x.fgts,confianca:x.conf,obs:x.obs}));
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, codRubr, ideTabRubr, iniValid:'aaaa-mm', fimValid?, dscRubr, natRubr?, tpRubr?, codIncCP?, codIncIRRF?, codIncFGTS?, observacao?, retif?:(não existe no S-1010)}
  // Se a rubrica está no catálogo, os campos de natureza e incidência vêm de lá; o que o usuário informar tem prioridade.
  function montaS1010(d={}){
    const erros=[],e=d.empregador||{},cat=CATALOGO[String(d.codRubr||'')]||null;
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=dig(e.nrInsc);if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):ni.length===11))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    const cr=String(d.codRubr||'');if(!cr.trim()||cr.length>30)erros.push('codRubr: de 1 a 30 caracteres (o código da rubrica na folha)');
    const tb=String(d.ideTabRubr||'');if(!tb.trim()||tb.length>8)erros.push('ideTabRubr: de 1 a 8 caracteres (identifica a tabela de rubricas da empresa)');
    if(/^esocial/i.test(cr))erros.push('codRubr começando por "eSocial" é da tabela padrão do eSocial e não se cadastra no S-1010');
    if(!dataMes(d.iniValid))erros.push('iniValid: mês de início da validade (aaaa-mm)');
    if(d.fimValid&&(!dataMes(d.fimValid)||(dataMes(d.iniValid)&&d.fimValid<d.iniValid)))erros.push('fimValid: mês (aaaa-mm) igual ou posterior ao início');
    const ds=String(d.dscRubr||(cat?'':'')).trim();if(!ds||ds.length>100)erros.push('dscRubr: descrição de 1 a 100 caracteres');
    const nat=d.natRubr!=null&&d.natRubr!==''?+d.natRubr:cat&&cat.nat,tp=d.tpRubr!=null&&d.tpRubr!==''?+d.tpRubr:cat&&cat.tp;
    const cp=d.codIncCP!=null&&d.codIncCP!==''?String(d.codIncCP):cat&&cat.cp,ir=d.codIncIRRF!=null&&d.codIncIRRF!==''?+d.codIncIRRF:cat&&cat.irrf,fg=d.codIncFGTS!=null&&d.codIncFGTS!==''?String(d.codIncFGTS):cat&&cat.fgts;
    if(!(Number.isInteger(nat)&&nat>=1000&&nat<=9999))erros.push('natRubr: código de 4 dígitos da Tabela 03 (rubrica fora do catálogo exige informar)');
    if(![1,2,3,4].includes(tp))erros.push('tpRubr: 1 (provento), 2 (desconto), 3 (informativa) ou 4 (informativa dedutora)');
    if(nat===9253&&tp!==2)erros.push('natRubr 9253 (consignado) exige tpRubr 2');
    if(!CP.includes(cp))erros.push('codIncCP: um dos códigos da lista do leiaute (00, 01, 11 a 16, 21 a 28, 31, 32, 34, 35, 51, 91 a 98)');
    else if(/^9[1-8]$/.test(cp))erros.push('codIncCP '+cp+' (incidência suspensa por decisão judicial) exige o grupo de processo, que esta prévia não monta');
    if(!IRRF_OK.includes(ir))erros.push('codIncIRRF: código vigente da Tabela 21 (os códigos 0, 1, 15, 35, 44, 55, 78 e os de depósito ou exigibilidade suspensa não são montados aqui)');
    if(!FGTS.includes(fg))erros.push('codIncFGTS: 00, 11, 12, 21 ou 31');
    else if(/^9[1-3]$/.test(fg))erros.push('codIncFGTS '+fg+' (incidência suspensa por decisão judicial) exige o grupo de processo, que esta prévia não monta');
    if(nat===9253&&fg!=='31')erros.push('com natRubr 9253 o codIncFGTS é obrigatório e exclusivamente 31');
    if(fg==='31'&&nat!==9253)erros.push('codIncFGTS 31 (eConsignado) só vale com natRubr 9253');
    if(d.observacao&&String(d.observacao).length>255)erros.push('observacao: até 255 caracteres');
    if(tp===4&&!String(d.observacao||'').trim())erros.push('observacao: obrigatória quando tpRubr = 4 (informativa dedutora), conforme o XSD de 23/11/2026 (evtTabRubrica)');
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni},
      infoRubrica:{inclusao:{ideRubrica:{codRubr:cr,ideTabRubr:tb,iniValid:d.iniValid,...(d.fimValid?{fimValid:d.fimValid}:{})},
        dadosRubrica:{dscRubr:ds,natRubr:nat,tpRubr:tp,codIncCP:cp,codIncIRRF:ir,codIncFGTS:fg,...(d.observacao?{observacao:String(d.observacao)}:{})}}}};
    const I=ev.infoRubrica.inclusao,R=I.ideRubrica,D=I.dadosRubrica;
    const xml='<eSocial><evtTabRubrica><ideEvento>'+Object.entries(ev.ideEvento).map(([k,v])=>tag(k,v)).join('')+'</ideEvento>'
      +'<ideEmpregador>'+tag('tpInsc',ev.ideEmpregador.tpInsc)+tag('nrInsc',ev.ideEmpregador.nrInsc)+'</ideEmpregador>'
      +'<infoRubrica><inclusao><ideRubrica>'+tag('codRubr',R.codRubr)+tag('ideTabRubr',R.ideTabRubr)+tag('iniValid',R.iniValid)+(R.fimValid?tag('fimValid',R.fimValid):'')+'</ideRubrica>'
      +'<dadosRubrica>'+tag('dscRubr',D.dscRubr)+tag('natRubr',D.natRubr)+tag('tpRubr',D.tpRubr)+tag('codIncCP',D.codIncCP)+tag('codIncIRRF',D.codIncIRRF)+tag('codIncFGTS',D.codIncFGTS)+(D.observacao?tag('observacao',D.observacao):'')
      +'</dadosRubrica></inclusao></infoRubrica></evtTabRubrica></eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'Este evento cadastra UMA rubrica (inclusão). O S-1010 precisa ser aceito antes do S-1200 e do S-2299 que usam o codRubr e o ideTabRubr. Alternativa: usar rubricas da tabela padrão do eSocial (código começando por "esocial"), sem cadastrar. [CONFERIR COM O CONTADOR]'];
    if(cat&&cat.conf==='conferir')alertas.push('Incidências desta rubrica NÃO constam da fonte lida: '+cat.obs+' [CONFERIR COM O CONTADOR]');
    else if(cat)alertas.push('Incidências deste catálogo: '+cat.obs);
    else alertas.push('Rubrica fora do catálogo da Folha: natureza e incidências informadas por você. [CONFERIR COM O CONTADOR]');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS1010,catalogoDaFolha};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
