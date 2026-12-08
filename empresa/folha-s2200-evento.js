// Prévia do evento S-2200 (cadastramento inicial do vínculo e admissão) de empregado CLT, conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e o XSD evtAdmissao, lidos em 02/12/2026 (referencias/esocial/arvores-xsd/evtAdmissao.txt).
// Só MONTA e CONFERE: o XML sai SEM assinatura e NÃO é enviado. Assinar com certificado digital e transmitir é do contador (procuração).
// Cobre a admissão comum de empregado celetista (categorias 101, 102, 105 e 111 da Tabela 01; 101 por padrão): dados pessoais, nascimento, endereço no Brasil, dependentes, contato, contrato (cargo, CBO, salário, jornada, local de trabalho), FGTS e sindicato.
// NÃO cobre: servidor estatutário, trabalhador temporário, aprendiz, imigrante, pessoa com deficiência, doméstico, endereço no exterior, sucessão, mudança de CPF, afastamento ou desligamento no cadastro inicial (cadIni S), alvará judicial, treinamentos e admissão por decisão judicial.
// Quem tiver esses casos precisa do contador. Códigos de município (IBGE), CBO, categoria e sindicato vêm do cadastro da empresa: este arquivo não os cria. [CONFERIR COM O CONTADOR]
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tag=(n,v)=>'<'+n+'>'+esc(v)+'</'+n+'>';
  const dataOk=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x||'')))return false;const [a,m,d]=String(x).split('-').map(Number),u=new Date(Date.UTC(a,m-1,d));return u.getUTCFullYear()===a&&u.getUTCMonth()===m-1&&u.getUTCDate()===d};
  const dec=(v,c)=>(Math.round((+v+Number.EPSILON)*100)/100).toFixed(c);
  const maisDias=(iso,n)=>{const [a,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(a,m-1,d+n)).toISOString().slice(0,10)};
  const cpfOk=c=>{if(c.length!==11||/^(\d)\1+$/.test(c))return false;const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);const r=(s*10)%11;return r===10?0:r};return dv(9)===+c[9]&&dv(10)===+c[10]};
  const UF=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  const nome=s=>{s=String(s||'').trim();return s.length>=2&&s.length<=70};
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, hoje,
  //   trabalhador:{cpf, nome, sexo:'M'|'F', racaCor:1..6, estCiv?:1..5, grauInstr:'01'..'12', nascimento:'aaaa-mm-dd', paisNascto?:'105', paisNac?:'105',
  //     endereco?:{tpLograd?, logradouro, numero, complemento?, bairro?, cep, codMunic, uf}, fone?, email?,
  //     dependentes?:[{tpDep, nome, nascimento, cpf?, sexo?, depIRRF:true|false, depSF:true|false}]},
  //   vinculo:{matricula, admissao, tpAdmissao?:1, indAdmissao?:1, tpRegJor?:1, natAtividade?:1, dtBase?:1..12, cnpjSindicato, dtOpcFGTS?, cadIni?:'N'|'S',
  //     cargo?, cbo?, codCateg?:101, salario, undSalFixo?:5, descSalVar?, localTrabalho:{tpInsc:1|4, nrInsc, descComp?}, jornada:{qtdHrsSem?, tpJornada, tmpParc?, horNoturno?, descricao}, observacoes?:[texto]},
  //   retif?:{nrRecibo}}
  function montaS2200(d={}){
    const erros=[],e=d.empregador||{},t=d.trabalhador||{},v=d.vinculo||{},en=t.endereco||null,dp=t.dependentes||[],lt=v.localTrabalho||{},j=v.jornada||{};
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    const ni=dig(e.nrInsc);if(!(+e.tpInsc===1?(ni.length===8||ni.length===14):ni.length===11))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    // trabalhador
    const cpf=dig(t.cpf);if(!cpfOk(cpf))erros.push('trabalhador: CPF inválido (11 dígitos com dígito verificador)');
    if(!nome(t.nome))erros.push('trabalhador: nome de 2 a 70 caracteres');
    if(!['M','F'].includes(t.sexo))erros.push('trabalhador: sexo M ou F');
    if(![1,2,3,4,5,6].includes(+t.racaCor))erros.push('trabalhador: racaCor de 1 a 6 (autoclassificação; o campo é obrigatório)');
    if(t.estCiv!=null&&t.estCiv!==''&&![1,2,3,4,5].includes(+t.estCiv))erros.push('trabalhador: estCiv de 1 a 5');
    if(!/^(0[1-9]|1[0-2])$/.test(String(t.grauInstr||'')))erros.push('trabalhador: grauInstr de 01 a 12 (Tabela 25)');
    if(!dataOk(t.nascimento))erros.push('trabalhador: data de nascimento (aaaa-mm-dd)');
    else{if(t.nascimento<'1890-01-01')erros.push('trabalhador: nascimento anterior a 1890');
      if(dataOk(d.hoje)&&t.nascimento>d.hoje)erros.push('trabalhador: nascimento no futuro');
      if(dataOk(d.hoje)&&dataOk(v.admissao)){const [a,m,dd]=t.nascimento.split('-').map(Number),[A,M,D]=v.admissao.split('-').map(Number);let idade=A-a-((M<m||(M===m&&D<dd))?1:0);if(idade<14)erros.push('trabalhador: menos de 14 anos na admissão (a Constituição, art. 7º, XXXIII, só admite a partir de 14, como aprendiz; este evento não cobre aprendiz)')}}
    const pn=String(t.paisNascto||'105'),pc=String(t.paisNac||'105');if(!/^\d{3}$/.test(pn)||!/^\d{3}$/.test(pc))erros.push('trabalhador: país de nascimento e nacionalidade com 3 dígitos (Tabela 6; Brasil = 105)');
    if(en){const p='endereço: ';
      if(!String(en.logradouro||'').trim()||String(en.logradouro).length>100)erros.push(p+'logradouro de 1 a 100 caracteres');
      if(!String(en.numero||'').trim()||String(en.numero).length>10)erros.push(p+'numero de 1 a 10 caracteres (use S/N se não houver)');
      if(dig(en.cep).length!==8)erros.push(p+'CEP com 8 dígitos');
      if(dig(en.codMunic).length!==7)erros.push(p+'codMunic: código IBGE do município com 7 dígitos');
      if(!UF.includes(String(en.uf||'')))erros.push(p+'UF inválida');
      if(en.tpLograd&&String(en.tpLograd).length>4)erros.push(p+'tpLograd até 4 caracteres (Tabela 20, ex.: R, AV)');
      if(en.bairro&&String(en.bairro).length>90)erros.push(p+'bairro até 90 caracteres');
      if(en.complemento&&String(en.complemento).length>30)erros.push(p+'complemento até 30 caracteres')}
    if(dp.length>99)erros.push('no máximo 99 dependentes');
    dp.forEach((x,i)=>{const p='dependente '+(i+1)+': ';
      if(!/^\d{2}$/.test(String(x.tpDep||'')))erros.push(p+'tpDep de 2 dígitos (Tabela 07)');
      if(!nome(x.nome))erros.push(p+'nome de 2 a 70 caracteres');
      if(!dataOk(x.nascimento)||x.nascimento<'1890-01-01')erros.push(p+'nascimento (aaaa-mm-dd, a partir de 1890)');
      else if(dataOk(d.hoje)&&x.nascimento>d.hoje)erros.push(p+'nascimento no futuro');
      if(x.cpf&&!cpfOk(dig(x.cpf)))erros.push(p+'CPF inválido');
      if(dig(x.cpf)&&dig(x.cpf)===cpf)erros.push(p+'o CPF do dependente não pode ser o do trabalhador');
      if(x.sexo&&!['M','F'].includes(x.sexo))erros.push(p+'sexo M ou F');
      if(typeof x.depIRRF!=='boolean')erros.push(p+'depIRRF: informe true ou false (dedução no Imposto de Renda)');
      if(typeof x.depSF!=='boolean')erros.push(p+'depSF: informe true ou false (salário-família)')});
    if(t.fone&&!(String(t.fone).length>=8&&String(t.fone).length<=13))erros.push('contato: telefone de 8 a 13 caracteres (só dígitos, com DDD)');
    if(t.email&&!(String(t.email).length>=6&&String(t.email).length<=60&&/@/.test(t.email)))erros.push('contato: e-mail de 6 a 60 caracteres, com @');
    // vínculo
    const mat=String(v.matricula||'');if(!mat||mat.length>30)erros.push('matricula: de 1 a 30 caracteres (a mesma usada no S-1200 e no S-2299)');
    const adm=String(v.admissao||'');
    if(!dataOk(adm))erros.push('admissao: data (aaaa-mm-dd)');
    else{if(adm<'1890-01-01')erros.push('admissao anterior a 1890');
      if(dataOk(t.nascimento)&&adm<=t.nascimento)erros.push('admissao deve ser posterior à data de nascimento (leiaute, dtAdm, regra a)')}
    const tpAd=+(v.tpAdmissao==null?1:v.tpAdmissao);if(tpAd!==1)erros.push('tpAdmissao '+tpAd+': só a admissão comum (1) é montada aqui; transferência, sucessão e mudança de CPF levam grupos que este evento não cobre');
    const inAd=+(v.indAdmissao==null?1:v.indAdmissao);if(![1,2,3].includes(inAd))erros.push('indAdmissao: 1 (normal), 2 (decorrente de ação fiscal) ou 3 (decorrente de decisão judicial)');
    if(inAd===3)erros.push('admissão por decisão judicial exige o número do processo (nrProcTrab) e fica com o contador');
    const rj=+(v.tpRegJor==null?1:v.tpRegJor);if(![1,2,3,4].includes(rj))erros.push('tpRegJor de 1 a 4 (1 = submetido a horário de trabalho; 2 = atividade externa, art. 62, I; 3 = função do art. 62, II; 4 = teletrabalho, art. 62, III)');
    const cat=+(v.codCateg==null?101:v.codCateg);if(!/^\d{3}$/.test(String(cat)))erros.push('codCateg: 3 dígitos (Tabela 01; 101 = empregado geral, CLT)');
    const na=+(v.natAtividade==null?1:v.natAtividade);if(![1,2].includes(na))erros.push('natAtividade: 1 (urbano) ou 2 (rural)');else if(cat===102&&na!==2)erros.push('categoria 102 exige natAtividade 2 (leiaute)');
    if(v.dtBase!=null&&v.dtBase!==''&&!(Number.isInteger(+v.dtBase)&&+v.dtBase>=1&&+v.dtBase<=12))erros.push('dtBase: mês da data-base da categoria, de 1 a 12');
    const sind=dig(v.cnpjSindicato);if(sind.length!==14)erros.push('cnpjSindicato: CNPJ do sindicato da categoria profissional (14 dígitos); sem sindicato, informe o da entidade da categoria conforme convenção (o campo é obrigatório no leiaute)');
    if(v.dtOpcFGTS&&!dataOk(v.dtOpcFGTS))erros.push('dtOpcFGTS: data (aaaa-mm-dd)');

    else if(![101,102,105,111].includes(cat))erros.push('codCateg '+cat+': este evento monta só 101 (empregado geral), 102 (rural por pequeno prazo), 105 (contrato a termo, Lei 9.601) e 111 (intermitente). Aprendiz (103), doméstico (104) e temporário (106) ficam com o contador; 107 e 108 (Verde e Amarelo) acabaram em 31/12/2022 (Anexo I, Tabela 01)');
    const cbo=dig(v.cbo);if(v.cbo&&cbo.length!==6)erros.push('cbo: 6 dígitos');
    if(v.cargo&&String(v.cargo).length>100)erros.push('cargo: até 100 caracteres');
    if(!(+v.salario>0))erros.push('salario: valor fixo maior que zero (informe o salário base do contrato; para variável, use descSalVar)');
    else if(dec(v.salario,2).replace('.','').length>14)erros.push('salario com mais de 14 posições');
    const us=+(v.undSalFixo==null?5:v.undSalFixo);if(![1,2,3,4,5,6,7].includes(us))erros.push('undSalFixo de 1 a 7 (5 = mensal)');
    if(v.descSalVar&&String(v.descSalVar).length>999)erros.push('descSalVar até 999 caracteres');
    // local de trabalho
    if(![1,3,4].includes(+lt.tpInsc))erros.push('localTrabalho: tpInsc 1 (CNPJ), 3 (CAEPF) ou 4 (CNO)');
    const ln=dig(lt.nrInsc);if(!(ln.length===14||ln.length===12))erros.push('localTrabalho: nrInsc com 14 dígitos (CNPJ) ou 12 (CAEPF/CNO)');
    if(lt.descComp&&String(lt.descComp).length>80)erros.push('localTrabalho: descComp até 80 caracteres');
    // jornada
    if(![2,3,4,5,6,7,9].includes(+j.tpJornada))erros.push('jornada: tpJornada: 2 (12x36), 3 (horário fixo e folga variável), 4 (horário fixo e folga fixa no domingo), 5 (horário fixo e folga fixa exceto no domingo), 6 (folga fixa em outro dia com folga adicional periódica no domingo), 7 (turno ininterrupto de revezamento) ou 9 (demais), conforme o leiaute');
    const tp=+(j.tmpParc==null?0:j.tmpParc);if(![0,1,2,3].includes(tp))erros.push('jornada: tmpParc de 0 a 3 (0 = não é tempo parcial)');
    if(!String(j.descricao||'').trim()||String(j.descricao).length>999)erros.push('jornada: descrição (dscJorn) de 1 a 999 caracteres, ex.: "Segunda a sexta, 08h às 12h e 13h às 17h"');
    if(j.qtdHrsSem!=null&&j.qtdHrsSem!==''&&!(+j.qtdHrsSem>0&&+j.qtdHrsSem<=99.99))erros.push('jornada: qtdHrsSem maior que 0 e até 99,99');
    if(j.horNoturno!=null&&j.horNoturno!==''&&typeof j.horNoturno!=='boolean')erros.push('jornada: horNoturno true ou false');
    if(tp>0&&cat===104&&tp!==1)erros.push('tmpParc: para a categoria 104 só vale o código 1 (limitado a 25 horas)');
    if(tp===1&&cat!==104)erros.push('tmpParc 1 só vale com a categoria 104 (leiaute); use 2 (30 h) ou 3 (26 h)');
    if(tp>0&&+j.tpJornada===2&&dataOk(adm)&&adm>='2026-11-23')erros.push('tpJornada 2 (12x36) com admissão a partir de 23/11/2026 exige tmpParc 0 (leiaute)');
    if(cat!==111&&!(+j.qtdHrsSem>0))erros.push('jornada: qtdHrsSem (média semanal de horas) é obrigatória para a categoria '+cat+' (leiaute)');
    if(cat!==111&&typeof j.horNoturno!=='boolean')erros.push('jornada: horNoturno (S/N) é obrigatório para a categoria '+cat+' (leiaute)');
    if(dataOk(adm)&&adm>='2026-11-23'&&+j.qtdHrsSem>0){const lim={1:25,2:30,3:26}[tp];if(lim&&+j.qtdHrsSem>lim)erros.push('jornada: com tmpParc '+tp+' e admissão a partir de 23/11/2026, qtdHrsSem deve ser até '+lim+' (leiaute)')}
    const obs=(v.observacoes||[]).map(String);if(obs.length>99||obs.some(x=>!x.trim()||x.length>255))erros.push('observacoes: até 99, cada uma de 1 a 255 caracteres');
    if(d.retif&&d.retif.nrRecibo&&String(d.retif.nrRecibo).length!==23)erros.push('nrRecibo da retificação deve ter 23 caracteres');
    if(erros.length)return{ok:false,erros:erros.filter(Boolean)};
    const sn=b=>b?'S':'N';
    const ev={ideEvento:{indRetif:d.retif&&d.retif.nrRecibo?2:1,...(d.retif&&d.retif.nrRecibo?{nrRecibo:String(d.retif.nrRecibo)}:{}),tpAmb:+d.tpAmb,procEmi:1,verProc:'lado-a-lado-previa'},ideEmpregador:{tpInsc:+e.tpInsc,nrInsc:ni}};
    const T='<trabalhador>'+tag('cpfTrab',cpf)+tag('nmTrab',String(t.nome).trim())+tag('sexo',t.sexo)+tag('racaCor',+t.racaCor)+(t.estCiv?tag('estCiv',+t.estCiv):'')+tag('grauInstr',t.grauInstr)
      +'<nascimento>'+tag('dtNascto',t.nascimento)+tag('paisNascto',pn)+tag('paisNac',pc)+'</nascimento>'
      +(en?'<endereco><brasil>'+(en.tpLograd?tag('tpLograd',en.tpLograd):'')+tag('dscLograd',String(en.logradouro).trim())+tag('nrLograd',String(en.numero).trim())+(en.complemento?tag('complemento',en.complemento):'')+(en.bairro?tag('bairro',en.bairro):'')+tag('cep',dig(en.cep))+tag('codMunic',dig(en.codMunic))+tag('uf',en.uf)+'</brasil></endereco>':'')
      +dp.map(x=>'<dependente>'+tag('tpDep',x.tpDep)+tag('nmDep',String(x.nome).trim())+tag('dtNascto',x.nascimento)+(dig(x.cpf)?tag('cpfDep',dig(x.cpf)):'')+(x.sexo?tag('sexoDep',x.sexo):'')+tag('depIRRF',sn(x.depIRRF))+tag('depSF',sn(x.depSF))+'</dependente>').join('')
      +((t.fone||t.email)?'<contato>'+(t.fone?tag('fonePrinc',dig(t.fone)):'')+(t.email?tag('emailPrinc',t.email):'')+'</contato>':'')+'</trabalhador>';
    const V='<vinculo>'+tag('matricula',mat)+tag('tpRegTrab',1)+tag('tpRegPrev',1)+tag('cadIni',v.cadIni==='S'?'S':'N')
      +'<infoRegimeTrab><infoCeletista>'+tag('dtAdm',adm)+tag('tpAdmissao',tpAd)+tag('indAdmissao',inAd)+tag('tpRegJor',rj)+tag('natAtividade',na)+(v.dtBase?tag('dtBase',+v.dtBase):'')+tag('cnpjSindCategProf',sind)
      +(v.dtOpcFGTS?'<FGTS>'+tag('dtOpcFGTS',v.dtOpcFGTS)+'</FGTS>':'')+'</infoCeletista></infoRegimeTrab>'
      +'<infoContrato>'+(v.cargo?tag('nmCargo',v.cargo):'')+(cbo?tag('CBOCargo',cbo):'')+tag('codCateg',cat)
      +'<remuneracao>'+tag('vrSalFx',dec(v.salario,2))+tag('undSalFixo',us)+(v.descSalVar?tag('dscSalVar',v.descSalVar):'')+'</remuneracao>'
      +'<localTrabalho><localTrabGeral>'+tag('tpInsc',+lt.tpInsc)+tag('nrInsc',ln)+(lt.descComp?tag('descComp',lt.descComp):'')+'</localTrabGeral></localTrabalho>'
      +'<horContratual>'+(j.qtdHrsSem?tag('qtdHrsSem',dec(j.qtdHrsSem,2)):'')+tag('tpJornada',+j.tpJornada)+tag('tmpParc',tp)+(typeof j.horNoturno==='boolean'?tag('horNoturno',sn(j.horNoturno)):'')+tag('dscJorn',String(j.descricao).trim())+'</horContratual>'
      +obs.map(x=>'<observacoes>'+tag('observacao',x)+'</observacoes>').join('')+'</infoContrato></vinculo>';
    const xml='<eSocial><evtAdmissao><ideEvento>'+Object.entries(ev.ideEvento).map(([k,x])=>tag(k,x)).join('')+'</ideEvento><ideEmpregador>'+tag('tpInsc',ev.ideEmpregador.tpInsc)+tag('nrInsc',ni)+'</ideEmpregador>'+T+V+'</evtAdmissao></eSocial>';
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).',
      'O S-2200 só é aceito depois dos eventos de tabela S-1000 (empregador) e S-1005 (estabelecimento): a ordem da fila de envio já exige isso. A matrícula informada aqui é a que o S-1200 e o S-2299 vão repetir.',
      'Campos que a empresa preenche com o que está no contrato assinado: CBO, cargo, salário, jornada, sindicato da categoria (CNPJ na convenção coletiva) e data-base. Nada disso foi presumido.',
      'Cobre empregado celetista urbano comum. Imigrante, pessoa com deficiência, aprendiz, temporário, doméstico, sucessão e decisão judicial ficam com o contador. [CONFERIR COM O CONTADOR]'];
    if(!en)alertas.push('Endereço do trabalhador não informado: o grupo foi omitido. O endereço é opcional no leiaute, mas é usado em outros eventos e no cadastro do eSocial. [CONFERIR COM O CONTADOR]');
    if(!cbo)alertas.push('CBO não informado: o leiaute aceita omitir, mas as informações do contrato ficam incompletas. [CONFERIR COM O CONTADOR]');
    if(!v.dtOpcFGTS)alertas.push('Data de opção pelo FGTS não informada: o grupo foi omitido. O contador informa se houver opção registrada. [CONFERIR COM O CONTADOR]');
    if(dataOk(d.hoje)&&adm<d.hoje)alertas.push('A admissão ('+adm+') é anterior a hoje: o prazo de envio do S-2200 não consta das fontes que li; o contador confere se há atraso. [CONFERIR COM O CONTADOR]');
    if(v.cadIni==='S')alertas.push('cadIni = S (cadastramento inicial): só vale para vínculo anterior ao início da obrigatoriedade dos eventos não periódicos da empresa no eSocial (leiaute, cadIni e dtAdm). [CONFERIR COM O CONTADOR]');
    return{ok:true,evento:ev,xml,alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  const api={montaS2200};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
