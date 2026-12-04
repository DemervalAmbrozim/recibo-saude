// Prévia do evento S-2240 (Condições Ambientais do Trabalho - Agentes Nocivos, evtExpRisco) conforme o LEIAUTE S-1.3 (NT 07/2026, rev. 20/10/2026), registros do evento S-2240 lidos em 03/12/2026
// em referencias/esocial/leiaute-nt-07-2026-rev-20-10-2026-pdf e conferido com o XSD oficial evtExpRisco.xsd. Só MONTA e CONFERE campos: o XML sai SEM assinatura e NÃO é enviado (assinar e transmitir exige certificado: é do contador).
// A Tabela 24 (agentes nocivos) vem do Anexo I do mesmo pacote: só a EXISTÊNCIA do código é conferida, nunca se o trabalhador está de fato exposto. Medições, limites, EPI/CA e responsável técnico são os do laudo real (LTCAT/PGR): nunca inventar.
// NÃO conferido aqui: vínculo (S-2200), data de admissão/obrigatoriedade do evento (só se informada em admissao), estabelecimento na S-1005, dtFimCondicao x S-2399, regra REGRA_PERIODO_EXPOSICAO_RISCO e REGRA_AMBIENTE_TRABALHO entre eventos, se o código exige ou não o campo "limTol" fora dos códigos do leiaute. [CONFERIR COM O CONTADOR]
(function(){
  const T24=new Set('01.01.001 01.02.001 01.03.001 01.03.002 01.04.001 01.05.001 01.06.001 01.07.001 01.08.001 01.09.001 01.09.002 01.09.003 01.09.004 01.09.005 01.09.006 01.10.001 01.11.001 01.12.001 01.13.001 01.14.001 01.15.001 01.16.001 01.17.001 01.18.001 01.19.001 01.19.002 01.19.003 01.19.004 01.19.005 01.19.006 01.19.007 01.19.008 01.19.009 01.19.010 01.19.011 01.19.012 01.19.013 01.19.014 01.19.015 01.19.016 01.19.017 01.19.018 01.19.019 01.19.021 01.19.022 01.19.023 01.19.024 01.19.025 01.19.026 01.19.027 01.19.028 01.19.029 01.19.030 01.19.031 01.19.032 01.19.033 01.19.034 01.19.035 01.19.036 01.19.038 01.19.039 01.19.040 01.19.041 02.01.001 02.01.002 02.01.003 02.01.004 02.01.005 02.01.006 02.01.007 02.01.008 02.01.009 02.01.010 02.01.011 02.01.012 02.01.013 02.01.014 02.01.015 02.01.016 02.01.017 02.01.018 03.01.001 03.01.002 03.01.003 03.01.004 03.01.005 03.01.006 03.01.007 04.01.001 04.01.002 05.01.001 09.01.001'.split(' '));
  const SEM='09.01.001',DSC_OBRIG=['01.01.001','01.02.001','01.03.001','01.04.001','01.05.001','01.06.001','01.07.001','01.08.001','01.09.001','01.10.001','01.12.001','01.13.001','01.14.001','01.15.001','01.16.001','01.17.001','01.18.001','05.01.001'],LIM_TOL=['01.18.001','02.01.014'];
  const UF=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const parse=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const [a,m,d]=s.split('-').map(Number),x=new Date(Date.UTC(a,m-1,d));return(x.getUTCFullYear()===a&&x.getUTCMonth()===m-1&&x.getUTCDate()===d)?x:null};
  const mais30=h=>{const x=parse(h);x.setUTCDate(x.getUTCDate()+30);return x.toISOString().slice(0,10)};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tag=(n,v)=>'<'+n+'>'+esc(v)+'</'+n+'>';
  const has=v=>v!=null&&v!=='';
  const sn=v=>v==='S'||v==='N';
  const txt=(v,n)=>typeof v==='string'&&v.length>=1&&v.length<=n&&/\S/.test(v);
  const cpfOk=s=>{s=dig(s);if(s.length!==11||/^(\d)\1+$/.test(s))return false;for(const t of[9,10]){let a=0;for(let i=0;i<t;i++)a+=+s[i]*(t+1-i);if((a*10%11)%10!==+s[t])return false}return true};
  const nrDec=v=>{const s=String(v);return /^\d{1,6}(\.\d{1,4})?$/.test(s)};
  const REC=/^1\.\d\.\d{19}$/;
  // d: {tpAmb, empregador:{tpInsc,nrInsc}, cpfTrab, matricula? | codCateg?, categoriaRET?:'2XX' (p/ regras do avulso), hoje, admissao?,
  //     dtIniCondicao, dtFimCondicao?, infoAmb:[{localAmb:1|2, dscSetor, tpInsc:1|3|4, nrInsc}], dscAtivDes,
  //     agNoc:[{codAgNoc, dscAgNoc?, tpAval?:1|2, intConc?, limTol?, unMed?, tecMedicao?, nrProcJud?, epcEpi?:{utilizEPC:0|1|2, eficEpc?, utilizEPI:0|1|2, eficEpi?, epi?:[{docAval}], epiCompl?:{medProtecao,condFuncto,usoInint,przValid,periodicTroca,higienizacao}}}],
  //     respReg:[{cpfResp, ideOC?:1|4|9, dscOC?, nrOC?, ufOC?}], obsCompl?, retif?:{nrRecibo}}
  function montaS2240(d={}){
    const erros=[],e=d.empregador||{},ni=String(e.nrInsc==null?'':e.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''),mat=d.matricula?String(d.matricula):'';
    const amb=Array.isArray(d.infoAmb)?d.infoAmb:[],ags=Array.isArray(d.agNoc)?d.agNoc:[],resp=Array.isArray(d.respReg)?d.respReg:[];
    if(![1,2].includes(+d.tpAmb))erros.push('tpAmb: 1 (produção) ou 2 (produção restrita)');
    if(![1,2].includes(+e.tpInsc))erros.push('empregador: tpInsc 1 (CNPJ) ou 2 (CPF)');
    else if(!(+e.tpInsc===1?(ni.length===8||/^[A-Z0-9]{12}\d{2}$/.test(ni)):/^\d{11}$/.test(ni)))erros.push('empregador: nrInsc inválido para o tipo de inscrição');
    if(dig(d.cpfTrab).length!==11)erros.push('cpfTrab deve ter 11 dígitos');
    if(mat&&mat.length>30)erros.push('matricula: de 1 a 30 caracteres');
    if(!mat&&!/^\d{3}$/.test(String(d.codCateg||'')))erros.push('sem matrícula, informe codCateg (3 dígitos); matrícula e codCateg são exclusivos (leiaute)');
    if(mat&&d.codCateg)erros.push('codCateg só deve ser informado quando NÃO há matrícula');
    const hoje=parse(d.hoje)?d.hoje:null;if(!hoje)erros.push('informe a data de hoje (aaaa-mm-dd) para conferir as datas');
    const adm=parse(d.admissao)?d.admissao:null,avulso=String(d.categoriaRET||d.codCateg||'').charAt(0)==='2';
    const ini=parse(d.dtIniCondicao)?d.dtIniCondicao:null;
    if(!ini)erros.push('dtIniCondicao inválida (aaaa-mm-dd)');
    else{if(adm&&ini<adm)erros.push('dtIniCondicao deve ser igual ou posterior à data de admissão (leiaute)');if(hoje&&ini>mais30(hoje))erros.push('dtIniCondicao não pode ser posterior a 30 dias da data atual (leiaute)')}
    if(ini&&ini>='2023-01-16'&&avulso&&!has(d.dtFimCondicao))erros.push('dtFimCondicao é obrigatória para trabalhador avulso (categoria 2XX) se dtIniCondicao >= 2023-01-16 (leiaute)');
    if(has(d.dtFimCondicao)){if(!parse(d.dtFimCondicao))erros.push('dtFimCondicao inválida (aaaa-mm-dd)');
      else{if(ini&&d.dtFimCondicao<ini)erros.push('dtFimCondicao deve ser igual ou posterior a dtIniCondicao (leiaute)');
        if(!avulso&&d.categoriaRET)erros.push('dtFimCondicao só se informa para trabalhador avulso (categoria 2XX) (leiaute)')}}
    // ambientes
    if(amb.length<1||amb.length>9)erros.push('infoAmb: de 1 a 9 ambientes');
    if(amb.length>1&&!avulso)erros.push('mais de um ambiente só é possível para trabalhador avulso (categoria 2XX) (leiaute)');
    amb.forEach((a,i)=>{const p='infoAmb '+(i+1)+': ',ii=String(a.nrInsc==null?'':a.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(![1,2].includes(+a.localAmb))erros.push(p+'localAmb: 1 estabelecimento do empregador, 2 de terceiros');
      if(!txt(a.dscSetor,100))erros.push(p+'dscSetor: de 1 a 100 caracteres');
      if(![1,3,4].includes(+a.tpInsc))erros.push(p+'tpInsc: 1 CNPJ, 3 CAEPF ou 4 CNO');
      else if(!(/^\d{12}$/.test(ii)||/^[A-Z0-9]{12}\d{2}$/.test(ii)))erros.push(p+'nrInsc: 12 ou 14 posições');
      else if(+a.tpInsc===1&&ii.length!==14)erros.push(p+'nrInsc: CNPJ tem 14 posições');
      else if(+a.localAmb===2&&+a.tpInsc===1&&+e.tpInsc===1&&ni.length>=8&&ii.slice(0,8)===ni.slice(0,8))erros.push(p+'localAmb=2 exige CNPJ de raiz diferente da do empregador (leiaute)')});
    if(!txt(d.dscAtivDes,999))erros.push('dscAtivDes: de 1 a 999 caracteres (atividades com verbos no infinitivo)');
    // agentes
    if(ags.length<1||ags.length>999)erros.push('agNoc: de 1 a 999 agentes');
    const temSem=ags.some(a=>a&&a.codAgNoc===SEM),temAgente=ags.some(a=>a&&a.codAgNoc!==SEM);
    if(temSem&&ags.length>1)erros.push('com o código 09.01.001 (ausência de agente nocivo) não se informa outro agente (leiaute)');
    ags.forEach((a,i)=>{const p='agNoc '+(i+1)+': ',cod=String(a.codAgNoc==null?'':a.codAgNoc),sem=cod===SEM;
      if(!/^\d{2}\.\d{2}\.\d{3}$/.test(cod))erros.push(p+'codAgNoc: formato 00.00.000 (Tabela 24)');else if(!T24.has(cod))erros.push(p+'codAgNoc '+cod+' não existe na Tabela 24 do pacote lido');
      if(DSC_OBRIG.includes(cod)&&!has(a.dscAgNoc))erros.push(p+'dscAgNoc é obrigatória para o código '+cod+' (leiaute)');
      if(has(a.dscAgNoc)&&!txt(a.dscAgNoc,100))erros.push(p+'dscAgNoc: de 1 a 100 caracteres');
      if(sem&&has(a.dscAgNoc)&&ini&&ini>='2024-04-22')erros.push(p+'dscAgNoc não se informa com 09.01.001 se dtIniCondicao >= 2024-04-22 (leiaute)');
      if(sem){if(has(a.tpAval)||has(a.intConc)||has(a.limTol)||has(a.unMed)||has(a.tecMedicao))erros.push(p+'tpAval, intConc, limTol, unMed e tecMedicao não se informam com 09.01.001 (leiaute)');if(a.epcEpi)erros.push(p+'epcEpi não se informa com 09.01.001 (leiaute)')}
      else{if(![1,2].includes(+a.tpAval))erros.push(p+'tpAval é obrigatório (1 quantitativo, 2 qualitativo) quando o agente não é 09.01.001 (leiaute)');
        if(!a.epcEpi)erros.push(p+'epcEpi é obrigatório quando o agente não é 09.01.001 (leiaute)')}
      const q=+a.tpAval===1;
      if(!sem){
        if(q){if(!has(a.intConc))erros.push(p+'intConc é obrigatória se tpAval=1 (leiaute)');else if(!nrDec(a.intConc))erros.push(p+'intConc: até 6 inteiros e 4 decimais');
          if(LIM_TOL.includes(cod)&&!has(a.limTol))erros.push(p+'limTol é obrigatório se tpAval=1 e código '+cod+' (leiaute)');
          if(!has(a.unMed))erros.push(p+'unMed é obrigatória se tpAval=1 (leiaute)');else if(!(Number.isInteger(+a.unMed)&&+a.unMed>=1&&+a.unMed<=30))erros.push(p+'unMed: 1 a 30');
          if(!has(a.tecMedicao))erros.push(p+'tecMedicao é obrigatória se tpAval=1 (leiaute)');else if(!txt(a.tecMedicao,40))erros.push(p+'tecMedicao: de 1 a 40 caracteres')}
        else{if(has(a.intConc))erros.push(p+'intConc só se informa se tpAval=1 (leiaute)');if(has(a.unMed))erros.push(p+'unMed só se informa se tpAval=1 (leiaute)');if(has(a.tecMedicao))erros.push(p+'tecMedicao só se informa se tpAval=1 (leiaute)')}
        if(has(a.limTol)){if(!(q&&LIM_TOL.includes(cod)))erros.push(p+'limTol só se informa se tpAval=1 e código 01.18.001 ou 02.01.014 (leiaute)');else if(!nrDec(a.limTol))erros.push(p+'limTol: até 6 inteiros e 4 decimais')}}
      if(cod==='05.01.001'){if(!has(a.nrProcJud)&&!(ini&&ini<'2024-01-22'))erros.push(p+'nrProcJud é obrigatório se codAgNoc=05.01.001 (leiaute)')}
      else if(has(a.nrProcJud))erros.push(p+'nrProcJud só se informa se codAgNoc=05.01.001 (leiaute)');
      if(has(a.nrProcJud)&&![17,20,21].includes(dig(a.nrProcJud).length))erros.push(p+'nrProcJud: 17, 20 ou 21 dígitos');
      const X=a.epcEpi;
      if(X&&!sem){
        if(![0,1,2].includes(+X.utilizEPC)||X.utilizEPC===''||X.utilizEPC==null)erros.push(p+'utilizEPC: 0 não se aplica, 1 não implementa, 2 implementa');
        if(+X.utilizEPC===2&&!sn(X.eficEpc))erros.push(p+'eficEpc (S/N) é obrigatório se utilizEPC=2 (leiaute)');
        if(+X.utilizEPC!==2&&has(X.eficEpc))erros.push(p+'eficEpc só se informa se utilizEPC=2 (leiaute)');
        if(![0,1,2].includes(+X.utilizEPI)||X.utilizEPI===''||X.utilizEPI==null)erros.push(p+'utilizEPI: 0 não se aplica, 1 não utilizado, 2 utilizado');
        if(+X.utilizEPI===2&&!sn(X.eficEpi))erros.push(p+'eficEpi (S/N) é obrigatório se utilizEPI=2 (leiaute)');
        if(+X.utilizEPI!==2&&has(X.eficEpi))erros.push(p+'eficEpi só se informa se utilizEPI=2 (leiaute)');
        const epi=Array.isArray(X.epi)?X.epi:[];
        if(+X.utilizEPI===2&&!epi.length)erros.push(p+'epi (CA ou documento de avaliação) é obrigatório se utilizEPI=2 (leiaute)');
        if(+X.utilizEPI!==2&&(epi.length||X.epiCompl))erros.push(p+'epi e epiCompl só se informam se utilizEPI=2 (leiaute)');
        if(epi.length>50)erros.push(p+'no máximo 50 EPIs');
        epi.forEach((x,j)=>{if(!txt(String(x&&x.docAval==null?'':x.docAval),255))erros.push(p+'epi '+(j+1)+': docAval de 1 a 255 caracteres')});
        if(+X.utilizEPI===2){const C=X.epiCompl;if(!C)erros.push(p+'epiCompl é obrigatório se utilizEPI=2 (leiaute)');
          else for(const k of['medProtecao','condFuncto','usoInint','przValid','periodicTroca','higienizacao'])if(!sn(C[k]))erros.push(p+'epiCompl.'+k+': S ou N')}}});
    // responsáveis
    if(resp.length<1||resp.length>99)erros.push('respReg: de 1 a 99 responsáveis pelos registros ambientais');
    resp.forEach((r,i)=>{const p='respReg '+(i+1)+': ';
      if(!cpfOk(r.cpfResp))erros.push(p+'cpfResp: CPF inválido');
      if(temAgente){if(!has(r.ideOC))erros.push(p+'ideOC é obrigatório se há agente diferente de 09.01.001 (leiaute)');if(!has(r.nrOC))erros.push(p+'nrOC é obrigatório se há agente diferente de 09.01.001 (leiaute)');if(!has(r.ufOC))erros.push(p+'ufOC é obrigatória se há agente diferente de 09.01.001 (leiaute)')}
      if(has(r.ideOC)&&![1,4,9].includes(+r.ideOC))erros.push(p+'ideOC: 1 CRM, 4 CREA, 9 outros');
      if(+r.ideOC===9&&!has(r.dscOC))erros.push(p+'dscOC é obrigatória se ideOC=9 (leiaute)');
      if(has(r.dscOC)&&+r.ideOC!==9)erros.push(p+'dscOC só se informa se ideOC=9 (leiaute)');
      if(has(r.dscOC)&&!txt(String(r.dscOC),20))erros.push(p+'dscOC: de 1 a 20 caracteres');
      if(has(r.nrOC)&&!txt(String(r.nrOC),14))erros.push(p+'nrOC: de 1 a 14 caracteres (número real do registro)');
      if(has(r.ufOC)&&!UF.includes(r.ufOC))erros.push(p+'ufOC: sigla de UF válida')});
    if(has(d.obsCompl)&&!txt(d.obsCompl,999))erros.push('obsCompl: de 1 a 999 caracteres');
    const nrR=d.retif&&d.retif.nrRecibo;if(d.retif&&!REC.test(String(nrR||'')))erros.push('nrRecibo da retificação: 23 caracteres no formato 1.n.19 dígitos');
    if(erros.length)return{ok:false,erros};
    const o=(n,v)=>has(v)?tag(n,v):'';
    const ide=[['indRetif',nrR?2:1]];if(nrR)ide.push(['nrRecibo',String(nrR)]);ide.push(['tpAmb',+d.tpAmb],['procEmi',1],['verProc','lado-a-lado-previa']);
    const ev=['<ideEvento>'+ide.map(([k,v])=>tag(k,v)).join('')+'</ideEvento>','<ideEmpregador>'+tag('tpInsc',+e.tpInsc)+tag('nrInsc',ni)+'</ideEmpregador>',
      '<ideVinculo>'+tag('cpfTrab',dig(d.cpfTrab))+(mat?tag('matricula',mat):tag('codCateg',String(d.codCateg)))+'</ideVinculo>'];
    const ambX=amb.map(a=>'<infoAmb>'+tag('localAmb',+a.localAmb)+tag('dscSetor',a.dscSetor)+tag('tpInsc',+a.tpInsc)+tag('nrInsc',String(a.nrInsc).toUpperCase().replace(/[^A-Z0-9]/g,''))+'</infoAmb>').join('');
    const agX=ags.map(a=>{const X=a.epcEpi;let ep='';
      if(X){ep='<epcEpi>'+tag('utilizEPC',+X.utilizEPC)+o('eficEpc',X.eficEpc)+tag('utilizEPI',+X.utilizEPI)+o('eficEpi',X.eficEpi)+(X.epi||[]).map(x=>'<epi>'+tag('docAval',x.docAval)+'</epi>').join('')
        +(X.epiCompl?'<epiCompl>'+['medProtecao','condFuncto','usoInint','przValid','periodicTroca','higienizacao'].map(k=>tag(k,X.epiCompl[k])).join('')+'</epiCompl>':'')+'</epcEpi>'}
      return '<agNoc>'+tag('codAgNoc',a.codAgNoc)+o('dscAgNoc',a.dscAgNoc)+o('tpAval',a.tpAval)+o('intConc',a.intConc)+o('limTol',a.limTol)+o('unMed',a.unMed)+o('tecMedicao',a.tecMedicao)+o('nrProcJud',has(a.nrProcJud)?dig(a.nrProcJud):'')+ep+'</agNoc>'}).join('');
    const rsX=resp.map(r=>'<respReg>'+tag('cpfResp',dig(r.cpfResp))+o('ideOC',r.ideOC)+o('dscOC',r.dscOC)+o('nrOC',r.nrOC)+o('ufOC',r.ufOC)+'</respReg>').join('');
    ev.push('<infoExpRisco>'+tag('dtIniCondicao',d.dtIniCondicao)+o('dtFimCondicao',d.dtFimCondicao)+ambX+'<infoAtiv>'+tag('dscAtivDes',d.dscAtivDes)+'</infoAtiv>'+agX+rsX+(has(d.obsCompl)?'<obs>'+tag('obsCompl',d.obsCompl)+'</obs>':'')+'</infoExpRisco>');
    const alertas=['Prévia SEM assinatura e SEM envio. Assinar com certificado digital e transmitir é do contador (procuração).','Os dados de exposição vêm do laudo real (LTCAT/PGR) assinado pelo responsável técnico. [CONFERIR COM O CONTADOR] vínculo (S-2200), estabelecimento na S-1005, início da obrigatoriedade do S-2240 e regras de período entre eventos.'];
    if(temSem)alertas.push('Informado 09.01.001 (ausência de agente nocivo): vale só se o laudo confirmar a ausência.');
    return{ok:true,xml:'<eSocial><evtExpRisco>'+ev.join('')+'</evtExpRisco></eSocial>',alertas,aviso:'Prévia do evento, sem assinatura e sem envio.'};
  }
  if(typeof module!=='undefined')module.exports={montaS2240,TAB_AGENTES:T24};
  if(typeof window!=='undefined')window.montaS2240=montaS2240;
})();
