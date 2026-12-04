// Prévia do evento S-2399 (trabalhador sem vínculo de emprego/estatutário - término), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtTSVTermino, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre o término do autônomo e do sócio/diretor: data, motivo (diretor não empregado, categoria 721), pensão alimentícia para FGTS,
// novo CPF e um demonstrativo de verbas rescisórias (verbasResc/dmDev) com as rubricas. NÃO cobre: RRA (infoRRA), processo judicial (procJudTrab), múltiplos vínculos (infoMV), empréstimo em folha (descFolha), quarentena (remunAposTerm) e mudança de CPF com desvinculação (indCPFDesvinc).
// As verbas só existem para categoria 721 (diretor não empregado com FGTS), salvo motivo 07. O código de cada rubrica (codRubr) e o ideTabRubr têm de existir na tabela S-1010 da empresa e a matrícula tem de ser a do S-2300. [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ser=(n,v)=>Array.isArray(v)?v.map(x=>ser(n,x)).join(''):v==null?'':typeof v==='object'?'<'+n+'>'+Object.entries(v).map(([k,x])=>ser(k,x)).join('')+'</'+n+'>':'<'+n+'>'+esc(v)+'</'+n+'>';
  const dataOk=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x||'')))return false;const [a,m,d]=String(x).split('-').map(Number),u=new Date(Date.UTC(a,m-1,d));return u.getUTCFullYear()===a&&u.getUTCMonth()===m-1&&u.getUTCDate()===d};
  const dec=v=>(Math.round((+v+Number.EPSILON)*100)/100).toFixed(2);
  const cpfOk=c=>{if(c.length!==11||/^(\d)\1+$/.test(c))return false;const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);const r=(s*10)%11;return r===10?0:r};return dv(9)===+c[9]&&dv(10)===+c[10]};
  const UF=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  const nome=s=>{s=String(s||'').trim();return s.length>=2&&s.length<=70};
  const txt=(s,max)=>{s=String(s==null?'':s);return s.length>=1&&s.length<=max&&/^[^\s]/.test(s)};
  const sn=b=>b?'S':'N';
  const idEmp=(d,erros)=>{const e=d.empregador||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(d.retif&&d.retif.nrRecibo&&!/^1\.\d\.\d{19}$/.test(String(d.retif.nrRecibo)))erros.push('nrRecibo da retificação: 23 caracteres no formato 1.x.nnnnnnnnnnnnnnnnnnn');
    return{tpInsc:+e.tpInsc,nrInsc:ni}};
  const ideEv=d=>{const R=d.retif&&d.retif.nrRecibo;return{indRetif:R?2:1,...(R?{nrRecibo:String(d.retif.nrRecibo)}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'}};
  // confere o trabalhador (campos comuns do S-2205 e do S-2300) e devolve o grupo; erros vão para a lista
  const confereEnd=(en,p,erros)=>{
      if(!txt(en.logradouro,100))erros.push(p+'logradouro de 1 a 100 caracteres');
      if(!txt(en.numero,10))erros.push(p+'numero de 1 a 10 caracteres (use S/N se não houver)');
      if(dig(en.cep).length!==8)erros.push(p+'CEP com 8 dígitos');
      if(dig(en.codMunic).length!==7)erros.push(p+'codMunic: código IBGE do município com 7 dígitos');
      if(!UF.includes(String(en.uf||'')))erros.push(p+'UF inválida');
      if(en.tpLograd&&String(en.tpLograd).length>4)erros.push(p+'tpLograd até 4 caracteres (Tabela 20, ex.: R, AV)');
      if(en.bairro&&!txt(en.bairro,90))erros.push(p+'bairro até 90 caracteres');
      if(en.complemento&&!txt(en.complemento,30))erros.push(p+'complemento até 30 caracteres')};
  const grupoEnd=en=>({brasil:{...(en.tpLograd?{tpLograd:en.tpLograd}:{}),dscLograd:String(en.logradouro).trim(),nrLograd:String(en.numero).trim(),...(en.complemento?{complemento:en.complemento}:{}),...(en.bairro?{bairro:en.bairro}:{}),cep:dig(en.cep),codMunic:dig(en.codMunic),uf:en.uf}});
  const confereDep=(dp,cpf,hoje,erros,comSexoIncTrab)=>{
    if(dp.length>99)erros.push('no máximo 99 dependentes');
    dp.forEach((x,i)=>{const p='dependente '+(i+1)+': ';
      if(!/^\d{2}$/.test(String(x.tpDep||'')))erros.push(p+'tpDep de 2 dígitos (Tabela 07)');
      if(!nome(x.nome))erros.push(p+'nome de 2 a 70 caracteres');
      if(!dataOk(x.nascimento)||x.nascimento<'1890-01-01')erros.push(p+'nascimento (aaaa-mm-dd, a partir de 1890)');else if(dataOk(hoje)&&x.nascimento>hoje)erros.push(p+'nascimento no futuro');
      if(x.cpf&&!cpfOk(dig(x.cpf)))erros.push(p+'CPF inválido');
      if(dig(x.cpf)&&dig(x.cpf)===cpf)erros.push(p+'o CPF do dependente não pode ser o do trabalhador');
      if(x.sexo&&!['M','F'].includes(x.sexo))erros.push(p+'sexo M ou F');
      if(typeof x.depIRRF!=='boolean')erros.push(p+'depIRRF: informe true ou false (dedução no Imposto de Renda)');
      if(typeof x.depSF!=='boolean')erros.push(p+'depSF: informe true ou false (salário-família)');
      if(!comSexoIncTrab&&typeof x.incTrab!=='boolean')erros.push(p+'incTrab: informe true ou false (incapacidade para o trabalho)')})};
  const grupoDep=(dp,comSexo)=>dp.map(x=>({tpDep:x.tpDep,nmDep:String(x.nome).trim(),dtNascto:x.nascimento,...(dig(x.cpf)?{cpfDep:dig(x.cpf)}:{}),...(comSexo&&x.sexo?{sexoDep:x.sexo}:{}),depIRRF:sn(x.depIRRF),depSF:sn(x.depSF),...(!comSexo?{incTrab:sn(x.incTrab)}:(typeof x.incTrab==='boolean'?{incTrab:sn(x.incTrab)}:{})),...(x.descrDep?{descrDep:x.descrDep}:{})}));
  const confereContato=(t,erros)=>{
    if(t.fone&&!(String(t.fone).length>=8&&String(t.fone).length<=13&&/[^\s]/.test(t.fone)))erros.push('contato: telefone de 8 a 13 caracteres (só dígitos, com DDD)');
    if(t.email&&!(String(t.email).length>=6&&String(t.email).length<=60&&/@/.test(t.email)))erros.push('contato: e-mail de 6 a 60 caracteres, com @')};
  const grupoContato=t=>(t.fone||t.email)?{contato:{...(t.fone?{fonePrinc:dig(t.fone)}:{}),...(t.email?{emailPrinc:t.email}:{})}}:{};
  const MTV=['01','02','03','04','05','06','07','99'];
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, hoje?, indGuia?:1, cpfTrab, matricula? | codCateg? (um dos dois), dtTerm, mtvDesligTSV?, pensAlim?:0..3, percAliment?, vrAlim?, novoCPF?,
  //   verbas?:{ideDmDev, estab:{tpInsc:1|4, nrInsc, codLotacao}, indSimples?:1|2|3, rubricas:[{codRubr, ideTabRubr, qtdRubr?, fatorRubr?, vrRubr, indApurIR?:0|1}]}, retif?:{nrRecibo}}
  function montaS2399(d={}){
    const erros=[],V=d.verbas;
    const emp=idEmp(d,erros);
    if(d.indGuia!=null&&d.indGuia!==''&&+d.indGuia!==1)erros.push('indGuia: só o valor 1 existe no XSD');
    const cpf=dig(d.cpfTrab);if(!cpfOk(cpf))erros.push('cpfTrab: CPF inválido (11 dígitos com dígito verificador)');
    const mat=d.matricula==null||d.matricula===''?null:String(d.matricula),cat=d.codCateg==null||d.codCateg===''?null:String(d.codCateg);
    if(mat!==null&&cat!==null)erros.push('informe matrícula OU codCateg, não os dois (a categoria só vai quando o S-2300 não teve matrícula)');
    if(mat===null&&cat===null)erros.push('informe a matrícula do S-2300 ou, se o S-2300 não teve matrícula, o codCateg');
    if(mat!==null&&!txt(mat,30))erros.push('matricula: de 1 a 30 caracteres');
    if(cat!==null&&!/^\d{3}$/.test(cat))erros.push('codCateg: 3 dígitos (Tabela 01)');
    if(!dataOk(d.dtTerm)||d.dtTerm<'1890-01-01')erros.push('dtTerm: data do término (aaaa-mm-dd, a partir de 1890)');
    else if(dataOk(d.hoje)){const lim=new Date(Date.UTC(+d.hoje.slice(0,4),+d.hoje.slice(5,7)-1,+d.hoje.slice(8,10)+10)).toISOString().slice(0,10);if(d.dtTerm>lim)erros.push('dtTerm deve ser igual ou anterior à data de hoje acrescida de 10 dias (leiaute)')}
    if(d.mtvDesligTSV!=null&&d.mtvDesligTSV!==''&&!MTV.includes(String(d.mtvDesligTSV)))erros.push('mtvDesligTSV: 01, 02, 03, 04, 05, 06, 07 ou 99');
    const ehDir=(cat||'')==='721';
    if(d.pensAlim!=null&&d.pensAlim!==''){if(![0,1,2,3].includes(+d.pensAlim))erros.push('pensAlim: 0, 1, 2 ou 3');
      else{const p=+d.pensAlim;
        if([1,3].includes(p)&&!(+d.percAliment>0&&+d.percAliment<=100))erros.push('percAliment: maior que 0 e até 100 quando há pensão em percentual');
        if([2,3].includes(p)&&!(+d.vrAlim>0))erros.push('vrAlim: maior que zero quando há pensão em valor');
        if(p===0&&(d.percAliment||d.vrAlim))erros.push('sem pensão (pensAlim 0), não informe percentual nem valor')}}
    else if(d.percAliment||d.vrAlim)erros.push('percAliment/vrAlim só se informam com pensAlim');
    if(d.novoCPF&&(!cpfOk(dig(d.novoCPF))||dig(d.novoCPF)===cpf))erros.push('novoCPF: CPF válido e diferente do atual');
    if(d.novoCPF&&!d.mtvDesligTSV)erros.push('mtvDesligTSV é obrigatório quando há mudança de CPF (leiaute)');
    if(V){const p='verbas: ',es=V.estab||{},R=V.rubricas;
      if(!txt(V.ideDmDev,30)||String(V.ideDmDev).length>30)erros.push(p+'ideDmDev: de 1 a 30 caracteres, único no término do trabalhador');
      if(![1,4].includes(+es.tpInsc))erros.push(p+'estab: tpInsc 1 (CNPJ) ou 4 (CNO)');
      const en=String(es.nrInsc==null?'':es.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!/^(\d{12}|[A-Z0-9]{12}\d{2})$/.test(en))erros.push(p+'estab: nrInsc com 14 caracteres (CNPJ) ou 12 dígitos (CNO)');
      if(!txt(es.codLotacao,30))erros.push(p+'estab: codLotacao de 1 a 30 caracteres (a lotação tributária da empresa)');
      if(V.indSimples!=null&&V.indSimples!==''&&![1,2,3].includes(+V.indSimples))erros.push(p+'indSimples: 1, 2 ou 3');
      if(!Array.isArray(R)||!R.length)erros.push(p+'informe ao menos 1 rubrica');
      else{if(R.length>200)erros.push(p+'no máximo 200 rubricas');
        R.forEach((r,i)=>{const q=p+'rubrica '+(i+1)+': ';
          if(!txt(r.codRubr,30))erros.push(q+'codRubr de 1 a 30 caracteres');
          if(!txt(r.ideTabRubr,8))erros.push(q+'ideTabRubr de 1 a 8 caracteres');
          if(!(+r.vrRubr>0))erros.push(q+'vrRubr deve ser maior que zero');else if(dec(r.vrRubr).replace('.','').length>14)erros.push(q+'vrRubr com mais de 14 posições');
          if(r.qtdRubr!=null&&r.qtdRubr!==''&&!(+r.qtdRubr>0))erros.push(q+'qtdRubr, se informada, deve ser maior que zero');
          if(r.fatorRubr!=null&&r.fatorRubr!==''&&!(+r.fatorRubr>0))erros.push(q+'fatorRubr, se informado, deve ser maior que zero');
          if(r.indApurIR!=null&&r.indApurIR!==''&&![0,1].includes(+r.indApurIR))erros.push(q+'indApurIR: 0 ou 1')})}}
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:{indRetif:d.retif&&d.retif.nrRecibo?2:1,...(d.retif&&d.retif.nrRecibo?{nrRecibo:String(d.retif.nrRecibo)}:{}),...(d.indGuia?{indGuia:1}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:emp,ideTrabSemVinculo:{cpfTrab:cpf,...(mat!==null?{matricula:mat}:{}),...(cat!==null?{codCateg:cat}:{})},
      infoTSVTermino:{dtTerm:d.dtTerm,...(d.mtvDesligTSV?{mtvDesligTSV:String(d.mtvDesligTSV)}:{}),...(d.pensAlim!=null&&d.pensAlim!==''?{pensAlim:+d.pensAlim}:{}),
        ...(d.percAliment&&[1,3].includes(+d.pensAlim)?{percAliment:dec(d.percAliment)}:{}),...(d.vrAlim&&[2,3].includes(+d.pensAlim)?{vrAlim:dec(d.vrAlim)}:{}),
        ...(d.novoCPF?{mudancaCPF:{novoCPF:dig(d.novoCPF)}}:{}),
        ...(V?{verbasResc:{dmDev:{ideDmDev:String(V.ideDmDev),ideEstabLot:{tpInsc:+V.estab.tpInsc,nrInsc:String(V.estab.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''),codLotacao:String(V.estab.codLotacao),
          detVerbas:V.rubricas.map(r=>({codRubr:String(r.codRubr),ideTabRubr:String(r.ideTabRubr),...(r.qtdRubr?{qtdRubr:dec(r.qtdRubr)}:{}),...(r.fatorRubr?{fatorRubr:dec(r.fatorRubr)}:{}),vrRubr:dec(r.vrRubr),...(r.indApurIR!=null&&r.indApurIR!==''?{indApurIR:+r.indApurIR}:{})})),
          ...(V.indSimples?{infoSimples:{indSimples:+V.indSimples}}:{})}}}}:{})}};
    const xml='<eSocial>'+ser('evtTSVTermino',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-2399 só é aceito para trabalhador que já tem S-2300 aceito; a matrícula (ou a categoria) tem de ser a do S-2300. [CONFERIR COM O CONTADOR]',
      'Motivo do término (mtvDesligTSV) é obrigatório para a categoria 721 (diretor não empregado); pensAlim é obrigatória para 201, 202 e 721 com término depois de 21/04/2019 (leiaute). [CONFERIR COM O CONTADOR]'];
    if(V&&!ehDir)alertas.push('Verbas rescisórias só existem no leiaute para a categoria 721 (e não com motivo 07): confirme a categoria, que o S-2399 não leva quando há matrícula. [CONFERIR COM O CONTADOR]');
    if(!V&&ehDir&&d.mtvDesligTSV!=='07')alertas.push('Categoria 721 sem verbas rescisórias: o leiaute pede o demonstrativo, exceto com motivo 07 ou término antes da obrigatoriedade dos eventos periódicos. [CONFERIR COM O CONTADOR]');
    if(V)alertas.push('Os códigos de rubrica (codRubr/ideTabRubr) precisam existir na tabela S-1010 da empresa. [CONFERIR COM O CONTADOR]');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2399};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
