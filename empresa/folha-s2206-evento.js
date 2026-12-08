// Prévia do evento S-2206 (alteração de contrato de trabalho), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtAltContratual, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre a alteração de empregado celetista: cargo, função, CBO, salário (reajuste), duração, local de trabalho (estabelecimento ou endereço do doméstico/temporário),
// jornada, observações e treinamentos. NÃO cobre: regime estatutário (infoEstatutario), aprendiz (aprend), trabalho temporário (trabTemporario), alvará judicial e acúmulo de cargo. Quem tiver esses casos precisa do contador.
// O evento traz o contrato INTEIRO como ficou depois da alteração (não só o que mudou). A matrícula tem de ser a do S-2200. [CONFERIR COM O CONTADOR]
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
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, hoje?, cpfTrab, matricula, dtAlteracao, dtEf?, descricao?, tpRegPrev?:1..4 (padrão 1),
  //   celetista?:{tpRegJor:1..4, natAtividade:1|2, dtBase?:1..12, cnpjSindicato},
  //   contrato:{cargo?, cbo?, funcao?, cboFuncao?, codCateg, salario?, undSalFixo?:1..7, descSalVar?, duracao?:{tpContr:1|2|3, dtTerm?, objDet?},
  //     localTrabalho?:{tpInsc:1|3|4, nrInsc, descComp?} | localTemporarioDomestico?:{tpLograd?, logradouro, numero, complemento?, bairro?, cep, codMunic, uf},
  //     jornada?:{qtdHrsSem?, tpJornada, tmpParc, horNoturno?, descricao}, observacoes?:[texto], treiCap?:['1234']}, retif?:{nrRecibo}}
  function montaS2206(d={}){
    const erros=[],c=d.contrato||{},ce=d.celetista,j=c.jornada,du=c.duracao,L=c.localTrabalho,LD=c.localTemporarioDomestico;
    const emp=idEmp(d,erros);
    const cpf=dig(d.cpfTrab);if(!cpfOk(cpf))erros.push('cpfTrab: CPF inválido (11 dígitos com dígito verificador)');
    const mat=String(d.matricula||'');if(!mat||mat.length>30)erros.push('matricula: de 1 a 30 caracteres (a mesma do S-2200)');
    if(!dataOk(d.dtAlteracao))erros.push('dtAlteracao: data da alteração (aaaa-mm-dd)');
    else if(dataOk(d.hoje)&&d.dtAlteracao>d.hoje)erros.push('dtAlteracao não pode ser futura');
    if(d.dtEf&&!dataOk(d.dtEf))erros.push('dtEf: data dos efeitos remuneratórios (aaaa-mm-dd)');
    if(d.descricao&&!txt(d.descricao,150))erros.push('descricao (dscAlt): de 1 a 150 caracteres');
    const rp=+(d.tpRegPrev==null?1:d.tpRegPrev);if(![1,2,3,4].includes(rp))erros.push('tpRegPrev: 1 (RGPS), 2 (RPPS), 3 (exterior) ou 4 (militares)');
    if(ce){const p='celetista: ';
      if(![1,2,3,4].includes(+ce.tpRegJor))erros.push(p+'tpRegJor de 1 a 4');
      if(![1,2].includes(+ce.natAtividade))erros.push(p+'natAtividade: 1 (urbano) ou 2 (rural)');
      if(ce.dtBase!=null&&ce.dtBase!==''&&!(Number.isInteger(+ce.dtBase)&&+ce.dtBase>=1&&+ce.dtBase<=12))erros.push(p+'dtBase de 1 a 12');
      if(!/^[A-Z0-9]{12}\d{2}$/.test(String(ce.cnpjSindicato==null?'':ce.cnpjSindicato).toUpperCase().replace(/[^A-Z0-9]/g,'')))erros.push(p+'cnpjSindicato: CNPJ do sindicato (14 caracteres)')}
    const p='contrato: ';
    if(!/^\d{3}$/.test(String(c.codCateg||'')))erros.push(p+'codCateg: 3 dígitos (Tabela 01; 101 = empregado geral)');
    if(c.cargo&&!txt(c.cargo,100))erros.push(p+'cargo de 1 a 100 caracteres');if(c.funcao&&!txt(c.funcao,100))erros.push(p+'funcao de 1 a 100 caracteres');
    if(c.cbo&&!/^\d{6}$/.test(String(c.cbo)))erros.push(p+'cbo: 6 dígitos');if(c.cboFuncao&&!/^\d{6}$/.test(String(c.cboFuncao)))erros.push(p+'cboFuncao: 6 dígitos');
    if(c.salario!=null&&c.salario!==''){if(!(+c.salario>0))erros.push(p+'salario: maior que zero');else if(dec(c.salario).replace('.','').length>14)erros.push(p+'salario com mais de 14 posições');
      if(![1,2,3,4,5,6,7].includes(+(c.undSalFixo==null?5:c.undSalFixo)))erros.push(p+'undSalFixo de 1 a 7 (5 = mensal)')}
    else{if(c.undSalFixo!=null&&c.undSalFixo!=='')erros.push(p+'undSalFixo só se informa junto com o salário');if(c.descSalVar)erros.push(p+'descSalVar só se informa junto com o grupo de remuneração (salario)')}
    if(c.descSalVar&&!txt(c.descSalVar,999))erros.push(p+'descSalVar de 1 a 999 caracteres');
    if(du){if(![1,2,3].includes(+du.tpContr))erros.push(p+'duracao.tpContr: 1 (indeterminado), 2 (determinado por data) ou 3 (determinado por fato)');
      if(+du.tpContr===2&&!dataOk(du.dtTerm))erros.push(p+'duracao.dtTerm é obrigatória com tpContr 2 (aaaa-mm-dd)');
      if(+du.tpContr===1&&du.dtTerm)erros.push(p+'duracao.dtTerm não se informa com tpContr 1');
      if(du.dtTerm&&dataOk(du.dtTerm)&&+du.tpContr!==2&&+du.tpContr!==1)erros.push(p+'duracao.dtTerm só com tpContr 2');
      if(du.objDet&&!txt(du.objDet,255))erros.push(p+'duracao.objDet de 1 a 255 caracteres');
      if(+du.tpContr===3&&!du.objDet)erros.push(p+'duracao.objDet: descreva o fato (obrigatório com tpContr 3, conforme o leiaute) [CONFERIR COM O CONTADOR]')}
    if(!L&&!LD)erros.push(p+'informe o local de trabalho: localTrabalho (estabelecimento) ou localTemporarioDomestico (endereço)');
    if(L&&LD)erros.push(p+'informe só um local: localTrabalho OU localTemporarioDomestico');
    if(L){if(![1,3,4].includes(+L.tpInsc))erros.push(p+'localTrabalho: tpInsc 1 (CNPJ), 3 (CAEPF) ou 4 (CNO)');const ln=String(L.nrInsc==null?'':L.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(!/^(\d{12}|[A-Z0-9]{12}\d{2})$/.test(ln))erros.push(p+'localTrabalho: nrInsc com 14 caracteres (CNPJ/CAEPF) ou 12 dígitos (CNO)');if(L.descComp&&!txt(L.descComp,80))erros.push(p+'localTrabalho: descComp até 80 caracteres')}
    if(LD)confereEnd(LD,p+'local doméstico: ',erros);
    if(j){const q=p+'jornada: ';
      if(![2,3,4,5,6,7,9].includes(+j.tpJornada))erros.push(q+'tpJornada: 2, 3, 4, 5, 6, 7 ou 9 (ver o leiaute)');
      if(![0,1,2,3].includes(+(j.tmpParc==null?0:j.tmpParc)))erros.push(q+'tmpParc de 0 a 3 (0 = não é tempo parcial)');
      if(!txt(j.descricao,999))erros.push(q+'descricao (dscJorn) de 1 a 999 caracteres');
      if(j.qtdHrsSem!=null&&j.qtdHrsSem!==''&&!(+j.qtdHrsSem>0&&+j.qtdHrsSem<=99.99))erros.push(q+'qtdHrsSem maior que 0 e até 99,99');
      if(j.horNoturno!=null&&j.horNoturno!==''&&typeof j.horNoturno!=='boolean')erros.push(q+'horNoturno true ou false')}
    const obs=(c.observacoes||[]).map(String);if(obs.length>99||obs.some(x=>!txt(x,255)))erros.push(p+'observacoes: até 99, cada uma de 1 a 255 caracteres');
    const tc=(c.treiCap||[]).map(String);if(tc.length>99||tc.some(x=>!/^\d{4}$/.test(x)))erros.push(p+'treiCap: até 99 códigos de 4 dígitos (Tabela 28)');
    if(erros.length)return{ok:false,erros};
    const sal=c.salario!=null&&c.salario!=='';
    const ev={ideEvento:ideEv(d),ideEmpregador:emp,ideVinculo:{cpfTrab:cpf,matricula:mat},
      altContratual:{dtAlteracao:d.dtAlteracao,...(d.dtEf?{dtEf:d.dtEf}:{}),...(d.descricao?{dscAlt:d.descricao}:{}),
        vinculo:{tpRegPrev:rp,...(ce?{infoRegimeTrab:{infoCeletista:{tpRegJor:+ce.tpRegJor,natAtividade:+ce.natAtividade,...(ce.dtBase?{dtBase:+ce.dtBase}:{}),cnpjSindCategProf:String(ce.cnpjSindicato).toUpperCase().replace(/[^A-Z0-9]/g,'')}}}:{}),
          infoContrato:{...(c.cargo?{nmCargo:c.cargo}:{}),...(c.cbo?{CBOCargo:String(c.cbo)}:{}),...(c.funcao?{nmFuncao:c.funcao}:{}),...(c.cboFuncao?{CBOFuncao:String(c.cboFuncao)}:{}),codCateg:String(c.codCateg),
            ...(sal?{remuneracao:{vrSalFx:dec(c.salario),undSalFixo:+(c.undSalFixo==null?5:c.undSalFixo),...(c.descSalVar?{dscSalVar:c.descSalVar}:{})}}:{}),
            ...(du?{duracao:{tpContr:+du.tpContr,...(du.dtTerm?{dtTerm:du.dtTerm}:{}),...(du.objDet?{objDet:du.objDet}:{})}}:{}),
            localTrabalho:L?{localTrabGeral:{tpInsc:+L.tpInsc,nrInsc:String(L.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''),...(L.descComp?{descComp:L.descComp}:{})}}:{localTempDom:grupoEnd(LD).brasil},
            ...(j?{horContratual:{...(j.qtdHrsSem?{qtdHrsSem:dec(j.qtdHrsSem)}:{}),tpJornada:+j.tpJornada,tmpParc:+(j.tmpParc==null?0:j.tmpParc),...(typeof j.horNoturno==='boolean'?{horNoturno:sn(j.horNoturno)}:{}),dscJorn:String(j.descricao).trim()}}:{}),
            ...(obs.length?{observacoes:obs.map(x=>({observacao:x}))}:{}),...(tc.length?{treiCap:tc.map(x=>({codTreiCap:x}))}:{})}}}};
    const xml='<eSocial>'+ser('evtAltContratual',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-2206 só é aceito para empregado que já tem S-2200 aceito, com a mesma matrícula. O evento traz o contrato inteiro como ficou, não só o que mudou.',
      'Cobre empregado celetista. Estatutário, aprendiz, temporário, alvará judicial e acúmulo de cargo ficam com o contador. [CONFERIR COM O CONTADOR]'];
    if(d.dtEf&&d.dtEf<d.dtAlteracao)alertas.push('dtEf (efeitos remuneratórios) anterior à dtAlteracao: o leiaute exige dtEf igual ou posterior à admissão; confira se não é reajuste retroativo. [CONFERIR COM O CONTADOR]');
    if(!ce)alertas.push('Dados de celetista (jornada de trabalho, natureza da atividade, sindicato) não informados: o grupo foi omitido. Em alteração de empregado CLT o contador normalmente os repete. [CONFERIR COM O CONTADOR]');
    if(!sal)alertas.push('Remuneração não informada: o grupo foi omitido; se o salário mudou, o evento não o registra.');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2206};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
