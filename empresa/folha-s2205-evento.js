// Prévia do evento S-2205 (alteração de dados cadastrais do trabalhador), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtAltCadastral, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre nome, sexo, raça/cor, estado civil, grau de instrução, nome social, nacionalidade, endereço no Brasil, dependentes e contato.
// O evento substitui TODO o grupo de dados pessoais: informe todos os dados atuais, não só o que mudou. NÃO cobre: endereço no exterior, trabalhador imigrante (trabImig) e pessoa com deficiência (infoDeficiencia). Quem tiver esses casos precisa do contador.
// Só vale para trabalhador que já tem S-2200 (ou S-2300) aceito. [CONFERIR COM O CONTADOR]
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
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, hoje?, cpfTrab, dtAlteracao,
  //   trabalhador:{nome, sexo:'M'|'F', racaCor:1..6, estCiv?:1..5, grauInstr:'01'..'12', nomeSocial?, paisNac?:'105', endereco?:{tpLograd?, logradouro, numero, complemento?, bairro?, cep, codMunic, uf},
  //     dependentes?:[{tpDep, nome, nascimento, cpf?, sexo?, depIRRF, depSF, incTrab?, descrDep?}], fone?, email?}, retif?:{nrRecibo}}
  function montaS2205(d={}){
    const erros=[],t=d.trabalhador||{},en=t.endereco||null,dp=t.dependentes||[];
    const emp=idEmp(d,erros);
    const cpf=dig(d.cpfTrab);if(!cpfOk(cpf))erros.push('cpfTrab: CPF inválido (11 dígitos com dígito verificador)');
    if(!dataOk(d.dtAlteracao))erros.push('dtAlteracao: data da alteração (aaaa-mm-dd)');
    else if(dataOk(d.hoje)&&d.dtAlteracao>d.hoje)erros.push('dtAlteracao não pode ser futura (leiaute: data igual ou anterior à data atual)');
    if(!nome(t.nome))erros.push('trabalhador: nome de 2 a 70 caracteres');
    if(!['M','F'].includes(t.sexo))erros.push('trabalhador: sexo M ou F');
    if(![1,2,3,4,5,6].includes(+t.racaCor))erros.push('trabalhador: racaCor de 1 a 6 (autoclassificação; o campo é obrigatório)');
    if(t.estCiv!=null&&t.estCiv!==''&&![1,2,3,4,5].includes(+t.estCiv))erros.push('trabalhador: estCiv de 1 a 5');
    if(!/^(0[1-9]|1[0-2])$/.test(String(t.grauInstr||'')))erros.push('trabalhador: grauInstr de 01 a 12 (Tabela 25)');
    if(t.nomeSocial&&!nome(t.nomeSocial))erros.push('trabalhador: nome social de 2 a 70 caracteres');
    const pc=String(t.paisNac||'105');if(!/^\d{3}$/.test(pc))erros.push('trabalhador: paisNac com 3 dígitos (Tabela 6; Brasil = 105)');
    if(en)confereEnd(en,'endereço: ',erros);
    confereDep(dp,cpf,d.hoje,erros,true);
    confereContato(t,erros);
    if(erros.length)return{ok:false,erros};
    const ev={ideEvento:ideEv(d),ideEmpregador:emp,ideTrabalhador:{cpfTrab:cpf},
      alteracao:{dtAlteracao:d.dtAlteracao,dadosTrabalhador:{nmTrab:String(t.nome).trim(),sexo:t.sexo,racaCor:+t.racaCor,...(t.estCiv?{estCiv:+t.estCiv}:{}),grauInstr:t.grauInstr,...(t.nomeSocial?{nmSoc:String(t.nomeSocial).trim()}:{}),paisNac:pc,
        ...(en?{endereco:grupoEnd(en)}:{}),...(dp.length?{dependente:grupoDep(dp,true)}:{}),...grupoContato(t)}}};
    const xml='<eSocial>'+ser('evtAltCadastral',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-2205 só é aceito para trabalhador que já tem S-2200 (ou S-2300) aceito. O evento traz o cadastro INTEIRO: dependente que não for repetido aqui deixa de constar no eSocial.',
      'Cobre dados pessoais comuns. Imigrante, pessoa com deficiência e endereço no exterior ficam com o contador. [CONFERIR COM O CONTADOR]'];
    if(!en)alertas.push('Endereço não informado: o grupo foi omitido e o eSocial pode passar a não ter o endereço. [CONFERIR COM O CONTADOR]');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2205};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
