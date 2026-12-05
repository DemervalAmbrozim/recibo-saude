// Prévia do evento S-2306 (trabalhador sem vínculo de emprego/estatutário - alteração contratual), conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtTSVAltContr, lidos em 04/12/2026.
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração). Cobre troca de cargo/função, remuneração e local de trabalho do TSVE (por exemplo, a mudança do pró-labore do sócio).
// NÃO cobre: dirigente sindical, trabalhador cedido, mandato eletivo e estagiário. Quem tiver esses casos precisa do contador.
// Só vale para trabalhador que já tem S-2300 aceito, com a mesma matrícula (ou, sem matrícula no S-2300, a categoria). [CONFERIR COM O CONTADOR]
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
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, hoje?, cpfTrab, matricula? | codCateg? (um dos dois), dtAlteracao, natAtividade?:1|2,
  //   complementares?:{cargo?, cbo?, funcao?, cboFuncao?, salario?, undSalFixo?, descSalVar?, localTrabalho?:{tpInsc:1|3|4, nrInsc, descComp?}}, retif?:{nrRecibo}}
  function montaS2306(d={}){
    const erros=[],x=d.complementares;
    const emp=idEmp(d,erros);
    const cpf=dig(d.cpfTrab);if(!cpfOk(cpf))erros.push('cpfTrab: CPF inválido (11 dígitos com dígito verificador)');
    const mat=d.matricula==null||d.matricula===''?null:String(d.matricula),cat=d.codCateg==null||d.codCateg===''?null:String(d.codCateg);
    if(mat!==null&&cat!==null)erros.push('informe matrícula OU codCateg, não os dois (a categoria só vai quando o S-2300 não teve matrícula)');
    if(mat===null&&cat===null)erros.push('informe a matrícula do S-2300 ou, se o S-2300 não teve matrícula, o codCateg');
    if(mat!==null&&!txt(mat,30))erros.push('matricula: de 1 a 30 caracteres');
    if(cat!==null&&!/^\d{3}$/.test(cat))erros.push('codCateg: 3 dígitos (Tabela 01)');
    if(!dataOk(d.dtAlteracao))erros.push('dtAlteracao: data da alteração (aaaa-mm-dd)');
    else if(dataOk(d.hoje)&&d.dtAlteracao>d.hoje)erros.push('dtAlteracao não pode ser futura');
    if(d.natAtividade!=null&&d.natAtividade!==''&&![1,2].includes(+d.natAtividade))erros.push('natAtividade: 1 (urbano) ou 2 (rural)');
    if(x){const p='complementares: ';
      if(x.cargo&&!txt(x.cargo,100))erros.push(p+'cargo de 1 a 100 caracteres');if(x.funcao&&!txt(x.funcao,100))erros.push(p+'funcao de 1 a 100 caracteres');
      if(x.cbo&&!/^\d{6}$/.test(String(x.cbo)))erros.push(p+'cbo: 6 dígitos');if(x.cboFuncao&&!/^\d{6}$/.test(String(x.cboFuncao)))erros.push(p+'cboFuncao: 6 dígitos');
      if(x.salario!=null&&x.salario!==''){if(!(+x.salario>0))erros.push(p+'salario: valor maior que zero');else if(dec(x.salario).replace('.','').length>14)erros.push(p+'salario com mais de 14 posições');
        if(![1,2,3,4,5,6,7].includes(+(x.undSalFixo==null?5:x.undSalFixo)))erros.push(p+'undSalFixo de 1 a 7 (5 = mensal)')}
      else if(x.undSalFixo!=null&&x.undSalFixo!=='')erros.push(p+'undSalFixo só se informa junto com o salário');
      if(x.descSalVar&&!txt(x.descSalVar,999))erros.push(p+'descSalVar de 1 a 999 caracteres');
      const L=x.localTrabalho;if(L){if(![1,3,4].includes(+L.tpInsc))erros.push(p+'localTrabalho: tpInsc 1 (CNPJ), 3 (CAEPF) ou 4 (CNO)');const ln=String(L.nrInsc==null?'':L.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');
        if(!/^(\d{12}|[A-Z0-9]{12}\d{2})$/.test(ln))erros.push(p+'localTrabalho: nrInsc com 14 caracteres (CNPJ/CAEPF) ou 12 dígitos (CNO)');if(L.descComp&&!txt(L.descComp,80))erros.push(p+'localTrabalho: descComp até 80 caracteres')}}
    if(erros.length)return{ok:false,erros};
    const comp=x?{...((x.cargo||x.cbo||x.funcao||x.cboFuncao)?{cargoFuncao:{...(x.cargo?{nmCargo:x.cargo}:{}),...(x.cbo?{CBOCargo:String(x.cbo)}:{}),...(x.funcao?{nmFuncao:x.funcao}:{}),...(x.cboFuncao?{CBOFuncao:String(x.cboFuncao)}:{})}}:{}),
      ...((x.salario!=null&&x.salario!=='')?{remuneracao:{vrSalFx:dec(x.salario),undSalFixo:+(x.undSalFixo==null?5:x.undSalFixo),...(x.descSalVar?{dscSalVar:x.descSalVar}:{})}}:{}),
      ...(x.localTrabalho?{localTrabGeral:{tpInsc:+x.localTrabalho.tpInsc,nrInsc:String(x.localTrabalho.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''),...(x.localTrabalho.descComp?{descComp:x.localTrabalho.descComp}:{})}}:{})}:{};
    const ev={ideEvento:ideEv(d),ideEmpregador:emp,ideTrabSemVinculo:{cpfTrab:cpf,...(mat!==null?{matricula:mat}:{}),...(cat!==null?{codCateg:cat}:{})},
      infoTSVAlteracao:{dtAlteracao:d.dtAlteracao,...(d.natAtividade?{natAtividade:+d.natAtividade}:{}),...(Object.keys(comp).length?{infoComplementares:comp}:{})}};
    const xml='<eSocial>'+ser('evtTSVAltContr',ev)+'</eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-2306 só é aceito para trabalhador que já tem S-2300 aceito; a matrícula (ou a categoria) tem de ser a do S-2300. [CONFERIR COM O CONTADOR]',
      'A natureza da atividade é obrigatória para as categorias 201, 202, 401, 731, 734 e 738 e não se informa para 721, 722, 771 e 901 (leiaute). [CONFERIR COM O CONTADOR]'];
    if(!Object.keys(comp).length&&!d.natAtividade)alertas.push('Nenhuma informação complementar nem natureza da atividade informada: o evento só registra a data da alteração. Confirme que é isso mesmo.');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2306};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
