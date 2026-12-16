/* IMPORTAR A CARTEIRA do escritório (21/11/2026): planilha CSV (uma linha por cliente, ou por empregado repetindo o CNPJ) → conferência → grava os EMPREGADOS
   das empresas que já existem no sistema. Empresas novas NÃO são criadas aqui (o cadastro da empresa exige a titular e o aceite dela): saem numa lista
   "cadastrar pelo fluxo de entrada". Nada é gravado sem a pré-visualização e o clique do contador. Independente de outros scripts.
   Colunas (nomes flexíveis): cnpj, razao, regime, cnae, abertura, cpf, nome, cargo, salario, admissao, dependentes. Separador ; ou , */
const soD=s=>String(s==null?'':s).replace(/\D/g,'');
const norm0=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
function cnpjOk(c){c=soD(c);if(c.length!==14||/^(\d)\1+$/.test(c))return false;const d=(n)=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=+c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return d(12)===+c[12]&&d(13)===+c[13]}
function cpfOk(c){c=soD(c);if(c.length!==11||/^(\d)\1+$/.test(c))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);if(((s*10)%11)%10!==+c[t])return false}return true}
// S-51 (15/12/2026, decisão do Demerval): o salário mínimo NÃO mora mais aqui. Vem da tabela da folha do ano (folha.js), que no sistema com login é registrada com os parâmetros legais do banco (pj_parametro_legal);
// sem tabela do ano (ou fora da folha), não valida o piso, como antes. Nenhum valor é inventado.
function salarioMinimoDoAno(ano){try{if(typeof tabelaFolha==='function'){const t=tabelaFolha(ano);return t&&t.sm>0?t.sm:null}}catch(e){console.warn('salario minimo indisponivel',e&&e.message)}return null}
function dataIso(s){s=String(s||'').trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/)||(s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)&&[0].concat(s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/).slice(1).reverse()));if(!m)return null;const [a,b,c]=[+m[1],+m[2],+m[3]],d=new Date(Date.UTC(a,b-1,c));return d.getUTCFullYear()===a&&d.getUTCMonth()===b-1&&d.getUTCDate()===c?`${m[1]}-${m[2]}-${m[3]}`:null}
function numBR(s){s=String(s==null?'':s).trim().replace(/[R$\s]/g,'');if(!s)return NaN;if(/,/.test(s))s=s.replace(/\./g,'').replace(',','.');return +s}
function lerCarteiraCSV(txt,hoje){
  hoje=hoje||new Date().toISOString().slice(0,10);
  const L=String(txt||'').replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim()),erros=[],avisos=[],mapa=new Map();
  if(!L.length)return {clientes:[],erros:[{linha:0,motivo:'arquivo vazio'}],avisos};
  const sep=(L[0].match(/;/g)||[]).length>=(L[0].match(/,/g)||[]).length&&L[0].includes(';')?';':',';
  const split=l=>{const o=[];let c='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===sep&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o.map(x=>x.trim())};
  const cab=split(L[0]).map(norm0),ix=(...k)=>cab.findIndex(c=>k.some(x=>c.includes(x)));
  const I={cnpj:ix('CNPJ'),razao:ix('RAZAO','EMPRESA','CLIENTE'),regime:ix('REGIME'),cnae:ix('CNAE'),abre:ix('ABERTURA','INICIO'),cpf:ix('CPF'),nome:ix('NOME','FUNCIONARIO','EMPREGADO'),cargo:ix('CARGO','FUNCAO'),sal:ix('SALARIO'),adm:ix('ADMISSAO'),dep:ix('DEPENDENTE')};
  if(I.cnpj<0)return {clientes:[],erros:[{linha:1,motivo:'cabeçalho sem a coluna CNPJ'}],avisos};
  for(let k=1;k<L.length;k++){const c=split(L[k]),g=i=>i<0?'':(c[i]||''),ln=k+1,cnpj=soD(g(I.cnpj));
    if(!cnpjOk(cnpj)){erros.push({linha:ln,motivo:`CNPJ inválido (${g(I.cnpj)||'vazio'})`});continue}
    let cl=mapa.get(cnpj);if(!cl){cl={cnpj,razao:g(I.razao)||'',regime:g(I.regime)||'',cnae:soD(g(I.cnae)),abertura:dataIso(g(I.abre))||'',empregados:[],linha:ln};mapa.set(cnpj,cl)}
    else if(g(I.razao)&&cl.razao&&norm0(g(I.razao))!==norm0(cl.razao))avisos.push({linha:ln,motivo:`razão social diferente para o mesmo CNPJ ${cnpj}: mantive a primeira`});
    const nome=g(I.nome),cpf=soD(g(I.cpf));if(!nome&&!cpf&&!g(I.sal))continue;   // linha só de cliente
    const emp={nome,cpf,cargo:g(I.cargo),salario:numBR(g(I.sal)),admissao:dataIso(g(I.adm)),dependentes:parseInt(g(I.dep)||'0',10)||0,linha:ln},m=[];
    if(!nome)m.push('nome vazio');if(!cpfOk(cpf))m.push('CPF inválido');if(!(emp.salario>0))m.push('salário inválido');if(!emp.admissao)m.push('admissão inválida (use AAAA-MM-DD ou DD/MM/AAAA)');
    else if(emp.admissao>hoje)m.push('admissão no futuro');
    if(!m.length){const sm=salarioMinimoDoAno(+hoje.slice(0,4));if(sm&&emp.salario<sm)avisos.push({linha:ln,motivo:`salário de ${nome} abaixo do mínimo (${sm}): confirme se é jornada parcial`});
      if(cl.empregados.some(x=>x.cpf===cpf))m.push('CPF repetido na mesma empresa')}
    if(m.length)erros.push({linha:ln,motivo:`${nome||'empregado'}: ${m.join('; ')}`});else cl.empregados.push(emp)}
  return {clientes:[...mapa.values()],erros,avisos}}
// existentes: [{id,cnpj,razao_social}] (DB.empresas()); jaTem: {empresaId:[cpf,...]} para não duplicar empregado
// jaTemDados (opcional, S-15): {empresaId:[{id,cpf,cargo,salario,admissao,dependentes}]} para mostrar o que a planilha MUDARIA em quem já existe (P.atualizar). Nada é atualizado sem pedir.
const CAMPOS_ATU=[['cargo','cargo'],['salario','salário'],['admissao','admissão'],['dependentes','dependentes']];
const igualCampo=(k,a,b)=>k==='salario'?Math.round((+a||0)*100)===Math.round((+b||0)*100):k==='dependentes'?(+a||0)===(+b||0):k==='admissao'?String(a||'').slice(0,10)===String(b||'').slice(0,10):String(a||'').trim()===String(b||'').trim();
function planoImportacao(lido,existentes,jaTem,jaTemDados){
  const ex=new Map((existentes||[]).map(e=>[soD(e.cnpj),e])),P={gravar:[],criar:[],pular:[],atualizar:[]};
  for(const c of lido.clientes){const e=ex.get(c.cnpj);
    if(!e){P.criar.push({cnpj:c.cnpj,razao:c.razao,empregados:c.empregados.length,motivo:'empresa ainda não cadastrada: cadastrar pelo fluxo de entrada (a titular aceita)'});continue}
    const tem=new Set((jaTem||{})[e.id]||[]);
    for(const emp of c.empregados){if(tem.has(emp.cpf)){P.pular.push({empresa:e.razao_social||c.razao,nome:emp.nome,motivo:'já cadastrado'});
        const atual=((jaTemDados||{})[e.id]||[]).find(y=>soD(y.cpf)===emp.cpf);
        if(atual){const mudancas=CAMPOS_ATU.filter(([k])=>!igualCampo(k,atual[k],emp[k])).map(([k,rot])=>({campo:k,rotulo:rot,de:atual[k],para:emp[k]}));if(mudancas.length)P.atualizar.push({empresaId:e.id,empresa:e.razao_social||c.razao,id:atual.id,nome:emp.nome,mudancas,novos:Object.fromEntries(mudancas.map(m=>[m.campo,m.para]))})}}else P.gravar.push({empresaId:e.id,empresa:e.razao_social||c.razao,...emp})}}
  return P}
async function importarEmpregados(DB,plano,opcoes){
  const r={gravados:0,atualizados:0,falhas:[],reversao:[],criados:[]};
  for(const x of plano.gravar){try{await DB.salvarEmpregado(x.empresaId,{nome:x.nome,cpf:x.cpf,cargo:x.cargo,salario:x.salario,admissao:x.admissao,dependentes:x.dependentes});r.gravados++;r.criados.push({empresa:x.empresa,nome:x.nome,cpf:x.cpf})}catch(e){r.falhas.push({empresa:x.empresa,nome:x.nome,motivo:String(e.message||e)})}}
  if(opcoes&&opcoes.atualizar&&DB.atualizarEmpregadoImportado){for(const x of plano.atualizar||[]){try{await DB.atualizarEmpregadoImportado(x.empresaId,x.id,x.novos);r.atualizados++;r.reversao.push({empresaId:x.empresaId,empresa:x.empresa,id:x.id,nome:x.nome,de:Object.fromEntries(x.mudancas.map(m=>[m.campo,m.de])),para:Object.fromEntries(x.mudancas.map(m=>[m.campo,m.para]))})}catch(e){r.falhas.push({empresa:x.empresa,nome:x.nome,motivo:String(e.message||e)})}}}
  return r}

// S-15 (12/12/2026, "faz como ajuste"): DESFAZER a importação sem apagar ninguém (o banco não apaga empregado, S-33). Duas partes:
//  1) quem foi ATUALIZADO volta aos valores de antes, mas só se ninguém mexeu depois (os campos ainda são os da planilha); senão fica de fora com o motivo;
//  2) quem foi CRIADO não é apagado nem alterado: a lista vai para a pessoa corrigir pela ficha, um a um. Cada reversão é um novo UPDATE e fica na trilha.
async function desfazerImportacao(DB,res){
  const r={revertidos:0,pulados:[],criadosParaCorrigir:(res&&res.criados)||[],falhas:[]};
  for(const x of (res&&res.reversao)||[]){
    try{const ficha=await DB.empregadosFicha(x.empresaId),atual=(ficha||[]).find(y=>y.id===x.id);
      if(!atual){r.pulados.push({nome:x.nome,motivo:'não encontrado'});continue}
      const mudou=Object.keys(x.para).filter(k=>!igualCampo(k,atual[k],x.para[k]));
      if(mudou.length){r.pulados.push({nome:x.nome,motivo:'alterado depois da importação ('+mudou.join(', ')+'): não desfeito para não perder a mudança'});continue}
      await DB.atualizarEmpregadoImportado(x.empresaId,x.id,x.de);r.revertidos++}
    catch(e){r.falhas.push({nome:x.nome,motivo:String(e&&e.message||e)})}}
  return r}

/* IMPORTAR LANÇAMENTOS por CSV (04/12/2026): migração de outro sistema e balanço de abertura. Função pura: devolve a PRÉVIA (lançamentos prontos para pj_lancar + erros por linha); nada grava.
   Colunas (nomes flexíveis): data, conta, debito, credito, documento, historico. Uma linha por partida; as linhas do mesmo documento+data formam um lançamento (N débitos, N créditos).
   Recusa o DOCUMENTO inteiro (nenhuma partida dele entra) se: partida sem conta existente, valor inválido, débito e crédito juntos ou nenhum, soma D diferente de C, data inválida ou em período fechado.
   NÃO inventa leiaute do Domínio: este é o CSV nosso. contas: array de códigos ou de {codigo,analitica}; fechados: array 'AAAA-MM' ou função (data)=>boolean. */
function valorCSV(s){s=String(s==null?'':s).trim().replace(/R\$\s*/i,'').replace(/\s/g,'');if(!s)return 0;
  if(/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s)||/^\d+,\d{1,2}$/.test(s))return +s.replace(/\./g,'').replace(',','.');
  if(/^\d+(\.\d{1,2})?$/.test(s))return +s;return NaN}
function lerLancamentosCSV(txt,opts){opts=opts||{};
  const L=String(txt||'').replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim()),erros=[],avisos=[];
  if(!L.length)return {lancamentos:[],erros:[{linha:0,motivo:'arquivo vazio'}],avisos,resumo:{documentos:0,aceitos:0,recusados:0}};
  const cods=new Map((opts.contas||[]).map(c=>typeof c==='string'?[c,{analitica:true}]:[c.codigo,c])),temPlano=cods.size>0;
  const fechado=typeof opts.fechados==='function'?opts.fechados:(d=>(opts.fechados||[]).includes(d.slice(0,7)));
  const sep=(L[0].match(/;/g)||[]).length>=(L[0].match(/,/g)||[]).length&&L[0].includes(';')?';':',';
  const split=l=>{const o=[];let c='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===sep&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o.map(x=>x.trim())};
  const cab=split(L[0]).map(norm0),ix=(...k)=>cab.findIndex(c=>k.some(x=>c.includes(x)));
  const I={data:ix('DATA'),conta:ix('CONTA'),d:ix('DEBITO'),c:ix('CREDITO'),doc:ix('DOCUMENTO','LOTE','NUMERO'),hist:ix('HISTORICO','DESCRICAO')};
  const falta=['data','conta','d','c','doc'].filter(k=>I[k]<0);
  if(falta.length)return {lancamentos:[],erros:[{linha:1,motivo:'cabeçalho sem as colunas: '+falta.map(k=>({data:'data',conta:'conta',d:'débito',c:'crédito',doc:'documento'})[k]).join(', ')}],avisos,resumo:{documentos:0,aceitos:0,recusados:0}};
  const docs=new Map();
  for(let k=1;k<L.length;k++){const c=split(L[k]),g=i=>i<0?'':(c[i]||''),ln=k+1,doc=g(I.doc),data=dataIso(g(I.data)),m=[];
    const d=valorCSV(g(I.d)),cr=valorCSV(g(I.c)),conta=g(I.conta);
    if(!doc){erros.push({linha:ln,motivo:'documento vazio (sem ele não há como fechar débito = crédito)'});continue}
    if(!data)m.push('data inválida (use AAAA-MM-DD ou DD/MM/AAAA)');else if(fechado(data))m.push('período '+data.slice(0,7)+' fechado: não aceita lançamento');
    if(!conta)m.push('conta vazia');else if(temPlano){const cc=cods.get(conta);if(!cc)m.push('conta '+conta+' não existe no plano');else if(cc.analitica===false)m.push('conta '+conta+' é sintética: só a analítica recebe lançamento')}
    if(isNaN(d)||isNaN(cr)||d<0||cr<0)m.push('valor inválido');else if(d>0&&cr>0)m.push('débito e crédito na mesma linha');else if(!(d>0)&&!(cr>0))m.push('linha sem valor');
    const chave=doc+'|'+(data||g(I.data)),G=docs.get(chave)||{documento:doc,data,historico:'',partidas:[],linhas:[],erros:[]};docs.set(chave,G);G.linhas.push(ln);
    if(!G.historico&&g(I.hist))G.historico=g(I.hist);
    if(m.length)m.forEach(x=>{G.erros.push({linha:ln,motivo:x});erros.push({linha:ln,documento:doc,motivo:x})});else G.partidas.push(d>0?{conta,d:Math.round(d*100)/100}:{conta,c:Math.round(cr*100)/100})}
  const lancamentos=[];let recus=0;
  for(const G of docs.values()){
    if(!G.erros.length){const D=G.partidas.reduce((a,p)=>a+(p.d||0),0),C=G.partidas.reduce((a,p)=>a+(p.c||0),0);
      if(G.partidas.length<2)G.erros.push({linha:G.linhas[0],motivo:'documento '+G.documento+' tem uma só partida: partida dobrada exige no mínimo uma de débito e uma de crédito'});
      else if(Math.round(D*100)!==Math.round(C*100))G.erros.push({linha:G.linhas[0],motivo:'documento '+G.documento+' não fecha: débitos '+D.toFixed(2)+' e créditos '+C.toFixed(2)});
      else if(!G.partidas.some(p=>p.d)||!G.partidas.some(p=>p.c))G.erros.push({linha:G.linhas[0],motivo:'documento '+G.documento+' sem partida de débito ou de crédito'});
      if(G.erros.length)G.erros.forEach(e=>erros.push({linha:e.linha,documento:G.documento,motivo:e.motivo}))}
    if(G.erros.length){recus++;continue}
    lancamentos.push({documento:G.documento,data:G.data,historico:G.historico||('Importado do CSV, documento '+G.documento),partidas:G.partidas,linhas:G.linhas,chave_idem:'csv-'+G.documento+'-'+G.data})}
  erros.sort((a,b)=>a.linha-b.linha);
  return {lancamentos,erros,avisos,resumo:{documentos:docs.size,aceitos:lancamentos.length,recusados:recus}}}
// grava só o que a prévia aceitou, chamando pj_lancar (idempotente pela chave): falha de um lançamento não derruba os outros
async function importarLancamentos(DB,emp,previa){const r={gravados:0,falhas:[]};
  for(const x of previa.lancamentos){try{await DB.lancar(emp,{data:x.data,historico:x.historico,partidas:x.partidas,origem:'importacao',chaveIdem:x.chave_idem});r.gravados++}catch(e){r.falhas.push({documento:x.documento,motivo:String(e.message||e)})}}
  return r}
if(typeof module!=='undefined')module.exports={lerCarteiraCSV,planoImportacao,importarEmpregados,desfazerImportacao,cnpjOk,lerLancamentosCSV,importarLancamentos,valorCSV,cpfOk};
