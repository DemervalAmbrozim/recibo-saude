// Prévia do evento S-2210 (Comunicação de Acidente de Trabalho, evtCAT) conforme o LEIAUTE S-1.3 (NT 07/2026, rev. 20/10/2026), registros do evento S-2210 lidos em 03/12/2026
// em referencias/esocial/leiaute-nt-07-2026-rev-20-10-2026-pdf e conferido com o XSD oficial evtCAT.xsd. Só MONTA e CONFERE campos: o XML sai SEM assinatura e NÃO é enviado (assinar e transmitir exige certificado: é do contador).
// Tabelas conferidas (Anexo I do mesmo pacote): 13 (parte atingida), 14 (agente causador), 15 (situação geradora), 17 (natureza da lesão), 20 (tipo de logradouro), 06 (países).
// NÃO conferido aqui: tabela CID (código só no formato 3-4 alfanuméricos), tabela IBGE de municípios (só 7 dígitos), vínculo (S-2200), datas de obrigatoriedade do evento, tabela S-1005, regras entre CATs (mesma data de acidente na reabertura, último dia trabalhado posterior ao da CAT anterior, recibo válido). Tudo isso: [CONFERIR COM O CONTADOR]. Dados do acidente e do atestado são os reais: nunca inventar.
(function(){
  const T13=new Set('753030000 753050000 753070100 753070300 753070500 753070700 753070800 753080000 753090000 753510000 753510200 754000000 755010400 755010600 755030000 755050000 755070000 755080000 755090000 756020000 756030000 756040000 756050000 756060000 756070000 756090000 757010000 757010200 757010400 757010600 757030000 757050000 757070000 757080000 757090000 758000000 758500000 758520000 758530000 758540000 758550000 758560000 758570000 758590000 759000000'.split(' ')),T14=new Set('302010200 302010250 302010300 302010350 302010400 302010450 302010500 302010550 302010600 302010650 302010700 302010900 302030900 302050100 302050200 302050300 302050400 302050500 302050600 302050700 302050800 302050900 302070100 302070300 302070500 302070700 302070900 302090000 303010040 303010080 303010120 303010160 303010200 303010240 303010280 303010320 303010360 303010400 303010440 303010480 303010520 303010560 303010600 303010640 303010680 303010720 303010760 303010800 303010900 303015050 303015100 303015150 303015200 303015250 303015300 303015350 303015400 303015450 303015500 303015550 303015600 303015650 303015700 303015750 303015900 303020040 303020080 303020120 303020160 303020200 303020240 303020280 303020320 303020360 303020400 303020440 303020480 303020520 303020560 303020600 303020640 303020680 303020720 303020760 303020900 303025300 303025600 303025900 303030050 303030100 303030150 303030200 303030250 303030300 303030350 303030400 303030450 303030500 303030900 303035300 303035400 303035500 303035600 303035700 303035900 303040100 303040200 303040300 303040400 303040500 303040600 303040700 303040750 303040800 303040900 303045200 303045400 303045600 303045900 303050200 303050400 303050600 303050900 303055200 303055400 303055600 303055900 303060000 303065000 303065300 303065600 303065900 303066300 303066600 303070200 303070400 303070600 303070900 303075100 303075150 303075200 303075250 303075300 303075350 303075400 303075450 303075500 303075550 303075600 303075650 303075700 303075750 303075800 303075900 303090000 305004100 305004150 305004200 305004250 305004300 305004350 305004400 305004450 305004500 305004550 305004600 305004650 305004700 305004750 305004900 305008500 305008900 305020000 305024100 305024300 305024500 305024700 305024900 305028000 305032000 305032500 305036000 305040100 305040150 305040200 305040250 305040300 305040350 305040400 305040450 305040500 305040600 305040650 305040700 305040900 305044000 305048000 305048300 305048400 305048500 305048600 305048700 305048900 305052000 305056000 305060000 305064000 305064300 305064400 305064500 305064600 305064700 305064900 305068300 305068600 305072000 305076000 305090000 306020000 306040000 306060000 306090000 307030100 307030200 307030250 307030300 307030400 307030500 307030600 307030900 307040100 307040300 307040500 307040700 307040900 307050900 307070000 309000000 309500000 354000000 354010300 354010600 354020000 354040000 354050300 355016000 355016600 355016800'.split(' ')),T15=new Set('200004300 200004600 200008300 200008600 200008900 200012200 200012300 200012400 200012500 200012600 200012700 200012900 200016300 200016600 200016900 200020100 200020300 200020500 200020700 200020900 200024300 200024400 200024500 200024600 200024700 200024900 200028300 200028600 200032200 200032400 200032600 200032900 200036000 200040300 200040600 200044300 200044600 200048200 200048400 200048600 200048900 200052000 200056000 200060000 200064000 200068000 200072000 200072300 200072600 200076200 200076400 200076600 200076900 200080200 200080400 200080600 200080900 200080901 209000000 209500000'.split(' ')),T17=new Set('702000000 702005000 702010000 702015000 702020000 702025000 702030000 702035000 702040000 702042000 702045000 702048000 702050000 702055000 702060000 702065000 702070000 702075000 702080000 702090000 704020000 704030000 704040000 704050000 704060000 704070000 704090000 706050000 706090000'.split(' '));
  const T20=new Set('A AC ACA ACL AD AE AER AL ALD AMD AME AN ANT ART AT ATL AV AVC AVM AVV BAL BC BCO BEL BL BLO BLS BLV BSQ BVD BX C CAL CAM CAN CH CHA CIC CIR CJ CJM CMP COL COM CON COND COR CPO CRG CTN DSC DSV DT EB EIM ENS ENT EQ ESC ESD ESE ESI ESL ESM ESP ESS EST ESV ETA ETC ETD ETN ETP ETT EVA EVD EX FAV FAZ FER FNT FRA FTE GAL GJA HAB IA IGP IND IOA JD JDE LD LGA LGO LOT LRG LT MER MNA MOD MRG MRO MTE NUC NUR O OUT PAR PAS PAT PC PCE PDA PDO PNT PR PRL PRM PRQ PRR PSA PSG PSP PSS PTE PTO Q QTA QTS R RAM RCR REC RER RES RET RLA RMP ROA ROD ROT RPE RPR RTN RTT SEG SIT SRV ST SUB TCH TER TR TRV TUN TV TVP TVV UNI V VAC VAL VCO VD VER VEV VL VLA VLE VLT VPE VRT ZIG'.split(' ')),T06=new Set('008 009 013 015 017 020 023 025 031 037 040 041 042 043 047 053 059 063 064 065 069 072 073 077 080 081 083 085 087 088 090 093 097 098 099 100 101 102 105 106 108 111 115 119 127 131 137 141 145 149 150 151 152 153 154 158 160 161 163 165 169 173 177 183 187 190 193 195 196 198 199 200 229 232 235 237 239 240 243 244 245 246 247 249 251 253 255 259 263 267 271 275 281 285 289 291 292 293 297 301 305 309 313 317 321 325 329 331 334 337 341 343 345 351 355 357 358 359 361 365 367 369 372 375 379 383 386 388 391 393 395 396 399 403 411 420 423 426 427 431 434 438 440 442 445 447 449 450 452 455 458 461 464 467 472 474 476 477 485 488 489 490 493 494 495 497 498 499 501 505 507 508 511 517 521 525 528 531 535 538 542 545 548 551 556 563 566 569 573 575 576 578 580 583 586 589 593 599 603 607 611 623 625 628 640 647 660 665 670 675 676 677 678 685 687 690 691 693 695 697 698 699 700 705 710 715 720 728 731 735 737 738 741 744 748 750 754 755 756 759 760 764 767 770 772 776 780 781 782 783 785 788 790 791 795 800 805 810 815 820 823 824 827 828 831 833 840 845 847 848 850 855 858 863 866 870 873 875 888 890 895 995 997'.split(' '));
  const UF=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const parse=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const [a,m,d]=s.split('-').map(Number),x=new Date(Date.UTC(a,m-1,d));return(x.getUTCFullYear()===a&&x.getUTCMonth()===m-1&&x.getUTCDate()===d)?x:null};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tag=(n,v)=>'<'+n+'>'+esc(v)+'</'+n+'>';
  const has=v=>v!=null&&v!=='';
  const sn=v=>v==='S'||v==='N';
  const hora=(v,max)=>typeof v==='string'&&/^\d{4}$/.test(v)&&+v.slice(2)<=59&&(max?true:+v.slice(0,2)<=23);
  const txt=(v,n)=>typeof v==='string'&&v.length>=1&&v.length<=n&&/\S/.test(v);
  const cpfOk=s=>{s=dig(s);if(s.length!==11||/^(\d)\1+$/.test(s))return false;for(const t of[9,10]){let a=0;for(let i=0;i<t;i++)a+=+s[i]*(t+1-i);if((a*10%11)%10!==+s[t])return false}return true};
  const REC=/^1\.\d\.\d{19}$/;
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, cpfTrab, matricula? | codCateg?, categoriaRET?:'2XX' (opcional, p/ regra do avulso), hoje, admissao?,
  //     cat:{dtAcid, tpAcid:1|2|3, hrAcid?, hrsTrabAntesAcid?, tpCat:1|2|3, indCatObito:'S'|'N', dtObito?, indComunPolicia:'S'|'N', codSitGeradora, iniciatCAT:1|2|3, obsCAT?, ultDiaTrab?, houveAfast?,
  //       localAcidente:{tpLocal, dscLocal?, tpLograd?, dscLograd, nrLograd, complemento?, bairro?, cep?, codMunic?, uf?, pais?, codPostal?, ideLocalAcid?:{tpInsc,nrInsc}},
  //       parteAtingida:{codParteAting, lateralidade}, agenteCausador:{codAgntCausador},
  //       atestado:{dtAtendimento, hrAtendimento, indInternacao, durTrat, indAfast, dscLesao, dscCompLesao?, diagProvavel?, codCID, observacao?, emitente:{nmEmit, ideOC, nrOC, ufOC?}},
  //       catOrigem?:{nrRecCatOrig}}, retif?:{nrRecibo}}
  function montaS2210(d={}){
    const erros=[],e=d.empregador||{},ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''),mat=d.matricula?String(d.matricula):'',c=d.cat||{},L=c.localAcidente||{},P=c.parteAtingida||{},A=c.agenteCausador||{},T=c.atestado||{},E=T.emitente||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    else if(!(+e.tpInsc===1?(ni.length===8||/^[A-Z0-9]{12}\d{2}$/.test(ni)):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(dig(d.cpfTrab).length!==11)erros.push('cpfTrab deve ter 11 dígitos');
    if(mat&&mat.length>30)erros.push('matricula: de 1 a 30 caracteres');
    if(!mat&&!/^\d{3}$/.test(String(d.codCateg||'')))erros.push('sem matrícula, informe codCateg (3 dígitos); matrícula e codCateg são exclusivos (leiaute)');
    if(mat&&d.codCateg)erros.push('codCateg só deve ser informado quando NÃO há matrícula');
    const hoje=parse(d.hoje)?d.hoje:null;if(!hoje)erros.push('informe a data de hoje (aaaa-mm-dd) para conferir as datas');
    const adm=parse(d.admissao)?d.admissao:null;
    const A2=String(d.categoriaRET||d.codCateg||'').charAt(0)==='2';
    const dtA=parse(c.dtAcid)?c.dtAcid:null,tpA=+c.tpAcid,tpC=+c.tpCat,tpL=+L.tpLocal;
    // cat
    if(!dtA)erros.push('cat.dtAcid inválida (aaaa-mm-dd)');
    else{if(hoje&&dtA>hoje)erros.push('dtAcid deve ser igual ou anterior à data atual (leiaute)');if(adm&&dtA<adm)erros.push('dtAcid deve ser igual ou posterior à data de admissão (leiaute)')}
    if(![1,2,3].includes(tpA))erros.push('tpAcid: 1 típico, 2 doença, 3 trajeto');
    const hrObrig=tpA===1||(tpA===3&&dtA&&dtA>='2022-01-26'),hsObrig=tpA===1||(tpA===3&&dtA&&dtA>='2022-07-20');
    if(hrObrig&&!has(c.hrAcid))erros.push('hrAcid é obrigatória se tpAcid=1 ou (tpAcid=3 e dtAcid >= 2022-01-26) (leiaute)');
    if(has(c.hrAcid)){if(tpA===2)erros.push('hrAcid não deve ser informada se tpAcid=2 (leiaute)');else if(!hora(c.hrAcid,false))erros.push('hrAcid: HHMM entre 0000 e 2359')}
    if(hsObrig&&!has(c.hrsTrabAntesAcid))erros.push('hrsTrabAntesAcid é obrigatória se tpAcid=1 ou (tpAcid=3 e dtAcid >= 2022-07-20) (leiaute)');
    if(has(c.hrsTrabAntesAcid)){if(tpA===2)erros.push('hrsTrabAntesAcid não deve ser informada se tpAcid=2 (leiaute)');else if(!hora(c.hrsTrabAntesAcid,true))erros.push('hrsTrabAntesAcid: HHMM entre 0000 e 9959, minutos até 59')}
    if(![1,2,3].includes(tpC))erros.push('tpCat: 1 inicial, 2 reabertura, 3 comunicação de óbito');
    if(!sn(c.indCatObito))erros.push('indCatObito: S ou N');
    else{if(tpC===3&&c.indCatObito!=='S')erros.push('indCatObito deve ser S quando tpCat=3 (leiaute)');if(tpC===2&&c.indCatObito!=='N')erros.push('indCatObito deve ser N quando tpCat=2 (leiaute)')}
    if(c.indCatObito==='S'){if(!parse(c.dtObito))erros.push('dtObito é obrigatória (aaaa-mm-dd) se indCatObito=S');
      else{if(dtA&&c.dtObito<dtA)erros.push('dtObito deve ser igual ou posterior a dtAcid (leiaute)');if(hoje&&c.dtObito>hoje)erros.push('dtObito deve ser igual ou anterior à data atual (leiaute)')}}
    else if(has(c.dtObito))erros.push('dtObito só deve ser informada se indCatObito=S (leiaute)');
    if(!sn(c.indComunPolicia))erros.push('indComunPolicia: S ou N');
    const cs=String(c.codSitGeradora==null?'':c.codSitGeradora);
    if(!/^\d{9}$/.test(cs))erros.push('codSitGeradora: código de 9 dígitos da Tabela 15');else if(!T15.has(cs))erros.push('codSitGeradora '+cs+' não existe na Tabela 15 do pacote lido');
    if(![1,2,3].includes(+c.iniciatCAT))erros.push('iniciatCAT: 1 empregador, 2 ordem judicial, 3 órgão fiscalizador');
    if(has(c.obsCAT)&&!txt(c.obsCAT,999))erros.push('obsCAT: de 1 a 999 caracteres');
    const pos2023=dtA&&dtA>='2023-01-16';
    if(pos2023&&!has(c.ultDiaTrab))erros.push('ultDiaTrab é obrigatório se dtAcid >= 2023-01-16 (leiaute)');
    if(has(c.ultDiaTrab)){if(!parse(c.ultDiaTrab))erros.push('ultDiaTrab inválida (aaaa-mm-dd)');else{if(hoje&&c.ultDiaTrab>hoje)erros.push('ultDiaTrab deve ser igual ou anterior à data atual (leiaute)');if(adm&&c.ultDiaTrab<adm)erros.push('ultDiaTrab deve ser igual ou posterior à data de admissão (leiaute)')}}
    if(pos2023&&!has(c.houveAfast))erros.push('houveAfast é obrigatório se dtAcid >= 2023-01-16 (leiaute)');
    if(has(c.houveAfast)&&!sn(c.houveAfast))erros.push('houveAfast: S ou N');
    // local
    if(![1,2,3,4,5,6,9].includes(tpL))erros.push('localAcidente.tpLocal: 1, 2, 3, 4, 5, 6 ou 9');
    if(has(L.dscLocal)&&!txt(L.dscLocal,255))erros.push('dscLocal: de 1 a 255 caracteres');
    if(has(L.tpLograd)&&!T20.has(String(L.tpLograd)))erros.push('tpLograd '+L.tpLograd+' não existe na Tabela 20 do pacote lido');
    if(!txt(L.dscLograd,100))erros.push('dscLograd é obrigatório, de 1 a 100 caracteres');
    if(!txt(L.nrLograd,10))erros.push('nrLograd é obrigatório, de 1 a 10 caracteres (sem número: S/N)');
    if(has(L.complemento)&&!txt(L.complemento,30))erros.push('complemento: de 1 a 30 caracteres');
    if(has(L.bairro)&&!txt(L.bairro,90))erros.push('bairro: de 1 a 90 caracteres');
    const exterior=tpL===2,nac=[1,3,4,5].includes(tpL);
    if([1,3,5].includes(tpL)&&!has(L.cep))erros.push('cep é obrigatório se tpLocal = 1, 3 ou 5 (leiaute)');
    if(has(L.cep)){if(exterior)erros.push('cep não deve ser informado se tpLocal=2 (leiaute)');else if(!/^\d{8}$/.test(String(L.cep)))erros.push('cep: 8 dígitos')}
    if(nac&&!has(L.codMunic))erros.push('codMunic é obrigatório se tpLocal = 1, 3, 4 ou 5 (leiaute)');
    if(has(L.codMunic)){if(exterior)erros.push('codMunic não deve ser informado se tpLocal=2 (leiaute)');else if(!/^\d{7}$/.test(String(L.codMunic)))erros.push('codMunic: 7 dígitos (código IBGE; existência NÃO conferida)')}
    if(nac&&!has(L.uf))erros.push('uf é obrigatória se tpLocal = 1, 3, 4 ou 5 (leiaute)');
    if(has(L.uf)){if(exterior)erros.push('uf não deve ser informada se tpLocal=2 (leiaute)');else if(!UF.includes(L.uf))erros.push('uf: sigla de UF válida')}
    if(exterior){if(!has(L.pais))erros.push('pais é obrigatório se tpLocal=2 (leiaute)');else if(!T06.has(String(L.pais)))erros.push('pais '+L.pais+' não existe na Tabela 06 do pacote lido');
      if(!has(L.codPostal))erros.push('codPostal é obrigatório se tpLocal=2 (leiaute)');else if(!/\S/.test(String(L.codPostal))||String(L.codPostal).length<4||String(L.codPostal).length>12)erros.push('codPostal: de 4 a 12 caracteres')}
    else{if(has(L.pais))erros.push('pais só deve ser informado se tpLocal=2 (leiaute)');if(has(L.codPostal))erros.push('codPostal só deve ser informado se tpLocal=2 (leiaute)')}
    const I=L.ideLocalAcid,ideObrig=(+e.tpInsc===1&&[1,3].includes(tpL))||(A2&&dtA&&dtA>='2023-01-16');
    if(ideObrig&&!I)erros.push('ideLocalAcid é obrigatório se (empregador CNPJ e tpLocal = 1 ou 3) ou (categoria 2XX e dtAcid >= 2023-01-16) (leiaute)');
    if(I){const ii=String(I.nrInsc==null?'':I.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(![1,3,4].includes(+I.tpInsc))erros.push('ideLocalAcid.tpInsc: 1 CNPJ, 3 CAEPF ou 4 CNO');
      else if(!(/^\d{12}$/.test(ii)||/^[A-Z0-9]{12}\d{2}$/.test(ii)))erros.push('ideLocalAcid.nrInsc: 12 ou 14 posições');
      else if(+I.tpInsc===1&&ii.length!==14)erros.push('ideLocalAcid.nrInsc: CNPJ tem 14 posições')}
    // parte, agente
    const pa=String(P.codParteAting==null?'':P.codParteAting);
    if(!/^\d{9}$/.test(pa))erros.push('codParteAting: código de 9 dígitos da Tabela 13');else if(!T13.has(pa))erros.push('codParteAting '+pa+' não existe na Tabela 13 do pacote lido');
    if(![0,1,2,3].includes(+P.lateralidade)||P.lateralidade===''||P.lateralidade==null)erros.push('lateralidade: 0 não aplicável, 1 esquerda, 2 direita, 3 ambas');
    const ag=String(A.codAgntCausador==null?'':A.codAgntCausador);
    if(!/^\d{9}$/.test(ag))erros.push('codAgntCausador: código de 9 dígitos (Tabela 14, ou 15 conforme a data e o tipo)');
    else{const novo=dtA&&dtA>='2024-01-22'&&(tpA===1||tpA===3);
      if(novo&&!T14.has(ag))erros.push('codAgntCausador '+ag+' não existe na Tabela 14 (obrigatória se dtAcid >= 2024-01-22 e tpAcid = 1 ou 3)');
      else if(!novo&&dtA&&!T14.has(ag)&&!T15.has(ag))erros.push('codAgntCausador '+ag+' não existe nas Tabelas 14 e 15 do pacote lido')}
    // atestado
    if(!parse(T.dtAtendimento))erros.push('atestado.dtAtendimento inválida (aaaa-mm-dd)');
    else{if(dtA&&T.dtAtendimento<dtA)erros.push('dtAtendimento deve ser igual ou posterior a dtAcid (leiaute)');if(hoje&&T.dtAtendimento>hoje)erros.push('dtAtendimento deve ser igual ou anterior à data atual (leiaute)')}
    if(!hora(T.hrAtendimento,false))erros.push('hrAtendimento: HHMM entre 0000 e 2359');
    if(!sn(T.indInternacao))erros.push('indInternacao: S ou N');
    if(!/^\d{1,4}$/.test(String(T.durTrat==null?'':T.durTrat)))erros.push('durTrat: dias de tratamento, 1 a 4 dígitos');
    if(!sn(T.indAfast))erros.push('indAfast: S ou N');else if(c.indCatObito==='S'&&T.indAfast!=='N')erros.push('indAfast deve ser N se indCatObito=S (leiaute)');
    const dl=String(T.dscLesao==null?'':T.dscLesao);
    if(!/^\d{9}$/.test(dl))erros.push('dscLesao: código de 9 dígitos da Tabela 17');else if(!T17.has(dl))erros.push('dscLesao '+dl+' não existe na Tabela 17 do pacote lido');
    if(has(T.dscCompLesao)&&!txt(T.dscCompLesao,200))erros.push('dscCompLesao: de 1 a 200 caracteres');
    if(has(T.diagProvavel)&&!txt(T.diagProvavel,100))erros.push('diagProvavel: de 1 a 100 caracteres');
    if(!/^[A-Za-z0-9]{3,4}$/.test(String(T.codCID||'')))erros.push('codCID: 3 ou 4 caracteres alfanuméricos (existência na tabela CID NÃO conferida)');
    if(has(T.observacao)&&!txt(T.observacao,255))erros.push('atestado.observacao: de 1 a 255 caracteres');
    const nm=String(E.nmEmit||'').trim();if(nm.length<2||nm.length>70)erros.push('emitente.nmEmit: de 2 a 70 caracteres');
    if(![1,2,3].includes(+E.ideOC))erros.push('emitente.ideOC: 1 CRM, 2 CRO, 3 RMS');
    if(!txt(String(E.nrOC==null?'':E.nrOC),14))erros.push('emitente.nrOC: de 1 a 14 caracteres (número real do registro, nunca inventar)');
    if([1,2].includes(+E.ideOC)&&!has(E.ufOC))erros.push('emitente.ufOC é obrigatória se ideOC = 1 ou 2 (leiaute)');
    if(has(E.ufOC)&&!UF.includes(E.ufOC))erros.push('emitente.ufOC: sigla de UF válida');
    // origem
    const O=c.catOrigem;
    if([2,3].includes(tpC)&&!O)erros.push('catOrigem é obrigatório se tpCat = 2 ou 3 (leiaute); no óbito sem CAT anterior, ver NÃO CONFIRMADO');
    if(![2,3].includes(tpC)&&O)erros.push('catOrigem só deve ser informado se tpCat = 2 ou 3 (leiaute)');
    if(O&&!REC.test(String(O.nrRecCatOrig||'')))erros.push('catOrigem.nrRecCatOrig: recibo de 23 caracteres (1.n.19 dígitos)');
    const nrR=d.retif&&d.retif.nrRecibo;if(d.retif&&!REC.test(String(nrR||'')))erros.push('nrRecibo da retificação: 23 caracteres no formato 1.n.19 dígitos');
    if(erros.length)return{ok:false,erros};
    const ide=[['indRetif',nrR?2:1]];if(nrR)ide.push(['nrRecibo',String(nrR)]);ide.push(['tpAmb',+d.tpAmb],['procEmi',1],['verProc','lado-a-lado-previa']);
    const ev=['<ideEvento>'+ide.map(([k,v])=>tag(k,v)).join('')+'</ideEvento>','<ideEmpregador>'+tag('tpInsc',+e.tpInsc)+tag('nrInsc',ni)+'</ideEmpregador>',
      '<ideVinculo>'+tag('cpfTrab',dig(d.cpfTrab))+(mat?tag('matricula',mat):tag('codCateg',String(d.codCateg)))+'</ideVinculo>'];
    const o=(n,v)=>has(v)?tag(n,v):'';
    const loc='<localAcidente>'+tag('tpLocal',tpL)+o('dscLocal',L.dscLocal)+o('tpLograd',L.tpLograd)+tag('dscLograd',L.dscLograd)+tag('nrLograd',L.nrLograd)+o('complemento',L.complemento)+o('bairro',L.bairro)+o('cep',L.cep)+o('codMunic',L.codMunic)+o('uf',L.uf)+o('pais',L.pais)+o('codPostal',L.codPostal)
      +(I?'<ideLocalAcid>'+tag('tpInsc',+I.tpInsc)+tag('nrInsc',String(I.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''))+'</ideLocalAcid>':'')+'</localAcidente>';
    const at='<atestado>'+tag('dtAtendimento',T.dtAtendimento)+tag('hrAtendimento',T.hrAtendimento)+tag('indInternacao',T.indInternacao)+tag('durTrat',T.durTrat)+tag('indAfast',T.indAfast)+tag('dscLesao',T.dscLesao)+o('dscCompLesao',T.dscCompLesao)+o('diagProvavel',T.diagProvavel)+tag('codCID',String(T.codCID).toUpperCase())+o('observacao',T.observacao)
      +'<emitente>'+tag('nmEmit',nm)+tag('ideOC',+E.ideOC)+tag('nrOC',E.nrOC)+o('ufOC',E.ufOC)+'</emitente></atestado>';
    ev.push('<cat>'+tag('dtAcid',c.dtAcid)+tag('tpAcid',tpA)+o('hrAcid',c.hrAcid)+o('hrsTrabAntesAcid',c.hrsTrabAntesAcid)+tag('tpCat',tpC)+tag('indCatObito',c.indCatObito)+o('dtObito',c.dtObito)+tag('indComunPolicia',c.indComunPolicia)+tag('codSitGeradora',cs)+tag('iniciatCAT',+c.iniciatCAT)+o('obsCAT',c.obsCAT)+o('ultDiaTrab',c.ultDiaTrab)+o('houveAfast',c.houveAfast)
      +loc+'<parteAtingida>'+tag('codParteAting',pa)+tag('lateralidade',+P.lateralidade)+'</parteAtingida><agenteCausador>'+tag('codAgntCausador',ag)+'</agenteCausador>'+at
      +(O?'<catOrigem>'+tag('nrRecCatOrig',O.nrRecCatOrig)+'</catOrigem>':'')+'</cat>');
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).','[CONFERIR COM O CONTADOR] vínculo (S-2200), data de início da obrigatoriedade do S-2210 para a empresa, prazo de envio da CAT e conferência com a CAT em papel/Previdência.'];
    if(tpC===1&&c.indCatObito==='S')alertas.push('CAT inicial com óbito: conferir no eSocial se há CAT anterior do mesmo acidente.');
    if(tpC===3&&!O)alertas.push('Comunicação de óbito sem catOrigem: o leiaute pede o recibo quando houver CAT anterior.');
    return{ok:true,xml:'<eSocial><evtCAT>'+ev.join('')+'</evtCAT></eSocial>',alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  if(typeof module!=='undefined')module.exports={montaS2210,TAB:{T13,T14,T15,T17,T20,T06}};
  if(typeof window!=='undefined')window.montaS2210=montaS2210;
})();
