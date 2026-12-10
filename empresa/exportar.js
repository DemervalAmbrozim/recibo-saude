/* EXPORTAR para o sistema contábil do escritório (21/11/2026). Formato NEUTRO em CSV (ponto e vírgula, UTF-8 com BOM, vírgula decimal), porque ainda não sabemos qual
   sistema o contador consultor usa (sistemas de escritório contábil). Cada sistema tem o seu leiaute de importação; quando soubermos qual é, o leiaute dele entra como um
   formato a mais sem mexer no resto. O de-para de contas é editável: {codigoDoPlanoDaPlataforma: codigoNoSistemaDoEscritorio}. Funções puras, sem rede. */
// Bloco 2 (05/12): sem depender de global nem de require (no navegador, sem csv-seguro.js, `require` não existe): usa o helper único se estiver presente; senão, cópia local IDÊNTICA da regra (testes/csv-formula.test.js prova a paridade).
const _csvCell=typeof csvCell==='function'?csvCell:(typeof require==='function'?require('../csv-seguro.js').csvCell:(v=>{const s=v==null?'':String(v);return (/^[\t\r\n]/.test(s)||/^\s*[=+\-@]/.test(s))&&!/^-?\d+([.,]\d+)*$/.test(s)?"'"+s:s}));   // navegador: csv-seguro.js; Node (testes): require
const csvCel=(v,sep)=>{let s=String(v==null?'':v);s=_csvCell(s);   // texto que começa como fórmula não pode virar fórmula no Excel do contador (auditoria 02/12); número negativo segue como está
  return new RegExp('[\\n\\r"'+sep+']').test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const vBR=c=>(c/100).toFixed(2).replace('.',',');   // c em centavos inteiros
const dBRx=iso=>iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4);
const BOM='﻿';
// lancamentos: de criaLivro().lancamentos() ({id,data,historico,origem,ref,partidas:[{conta,d,c}]} com valores em centavos); plano: PLANO como objeto CONTA {codigo:{nome,natureza,...}}
// formato 'partida': uma linha por partida (lote;data;conta;nome;débito;crédito;histórico;origem). 'duplo': uma linha por lançamento quando é 1 débito x 1 crédito (conta débito;conta crédito;valor); lançamentos com mais de 2 partidas saem como 'partida' e vão em "avisos".
function csvLancamentos(lancamentos,plano,o){
  o=o||{};const sep=o.sep||';',dp=o.dePara||{},f=o.formato||'partida',de=o.de||'',ate=o.ate||'',avisos=[],linhas=[];
  const conta=k=>dp[k]||k,nome=k=>(plano&&plano[k]&&plano[k].nome)||'';
  const L=(lancamentos||[]).filter(l=>(!de||l.data>=de)&&(!ate||l.data<=ate)).sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:a.id-b.id);
  for(const k of new Set(L.flatMap(l=>l.partidas.map(p=>p.conta))))if(plano&&!plano[k])avisos.push(`conta ${k} fora do plano`);
  const semDePara=[...new Set(L.flatMap(l=>l.partidas.map(p=>p.conta)))].filter(k=>Object.keys(dp).length&&!dp[k]);
  if(semDePara.length)avisos.push('sem de-para (saiu o código da plataforma): '+semDePara.join(', '));
  if(f==='duplo')linhas.push(['lote','data','conta_debito','conta_credito','valor','historico','origem']);else linhas.push(['lote','data','conta','nome_da_conta','debito','credito','historico','origem']);
  for(const l of L){
    if(f==='duplo'&&l.partidas.length===2&&l.partidas.some(p=>p.d>0)&&l.partidas.some(p=>p.c>0)){const d=l.partidas.find(p=>p.d>0),c=l.partidas.find(p=>p.c>0);linhas.push([l.id,dBRx(l.data),conta(d.conta),conta(c.conta),vBR(d.d),l.historico,l.origem||'']);continue}
    if(f==='duplo')avisos.push(`lançamento ${l.id} tem ${l.partidas.length} partidas: saiu em linhas por partida`);
    for(const p of l.partidas){if(f==='duplo')linhas.push([l.id,dBRx(l.data),p.d>0?conta(p.conta):'',p.c>0?conta(p.conta):'',vBR(p.d||p.c),l.historico+' (partida)',l.origem||'']);
      else linhas.push([l.id,dBRx(l.data),conta(p.conta),nome(p.conta),p.d?vBR(p.d):'',p.c?vBR(p.c):'',l.historico,l.origem||''])}}
  // conferência: débitos = créditos no arquivo
  let td=0,tc=0;for(const l of L)for(const p of l.partidas){td+=p.d;tc+=p.c}
  return {csv:BOM+linhas.map(r=>r.map(c=>csvCel(c,sep)).join(sep)).join('\r\n')+'\r\n',linhas:linhas.length-1,lancamentos:L.length,totalDebitos:td/100,totalCreditos:tc/100,fecha:td===tc,avisos}}
function csvPlano(plano,o){o=o||{};const sep=o.sep||';',dp=o.dePara||{};
  const L=[['codigo_plataforma','codigo_no_seu_sistema','nome','grupo','natureza']];
  for(const k of Object.keys(plano||{}).sort())L.push([k,dp[k]||'',plano[k].nome,plano[k].grupo||'',plano[k].natureza||'']);
  return BOM+L.map(r=>r.map(c=>csvCel(c,sep)).join(sep)).join('\r\n')+'\r\n'}
// Lê o de-para que o contador preencheu (a mesma planilha de csvPlano devolvida): {codigo_plataforma: codigo_no_seu_sistema}
function lerDePara(txt){const out={},L=String(txt||'').replace(/^﻿/,'').split(/\r?\n/).filter(x=>x.trim()),sep=(L[0]||'').includes(';')?';':',';
  for(const l of L.slice(1)){const c=l.split(sep).map(x=>x.trim());if(c[0]&&c[1])out[c[0]]=c[1]}return out}
// Alterdata Contábil, "Importação Personalizada – Texto" (leiaute PÚBLICO, ajuda.alterdata.com.br, lido em 28/11/2026): uma linha por lançamento, campos entre aspas separados por vírgula, 10 colunas:
// A cód. lançamento automático, B conta débito, C conta crédito, D data (dd/mm/aaaa), E valor (vírgula decimal), F cód. histórico, G complemento, H centro de custo débito, I centro de custo crédito, J nº documento.
// Lançamento múltiplo: uma linha por partida com o MESMO nº de documento (débitos = créditos). A Alterdata NÃO informa a codificação do arquivo nem quais colunas são obrigatórias: TESTE com um lote pequeno antes de importar tudo.
// As contas saem pelo de-para (código do plano da Alterdata do escritório); sem de-para sai o código da plataforma e vai em "avisos".
function txtAlterdata(lancamentos,plano,o){
  o=o||{};const dp=o.dePara||{},de=o.de||'',ate=o.ate||'',histCod=o.codigoHistorico==null?'':String(o.codigoHistorico),avisos=[],linhas=[];
  const q=v=>'"'+_csvCell(String(v==null?'':v).replace(/[\r\n]+/g,' ')).replace(/"/g,'""')+'"',conta=k=>dp[k]||k;   // SEC-03: mesma regra do helper único; CR/LF no histórico não podem forjar linha de lançamento no arquivo da Alterdata
  const L=(lancamentos||[]).filter(l=>(!de||l.data>=de)&&(!ate||l.data<=ate)).sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:a.id-b.id);
  const semDePara=[...new Set(L.flatMap(l=>l.partidas.map(p=>p.conta)))].filter(k=>!dp[k]);
  if(semDePara.length)avisos.push('sem de-para (saiu o código da plataforma): '+semDePara.join(', '));
  avisos.push('A Alterdata não informa a codificação do arquivo nem as colunas obrigatórias: importe primeiro um lote pequeno.');
  let td=0,tc=0;
  for(const l of L){
    const D=l.partidas.filter(p=>p.d>0),C=l.partidas.filter(p=>p.c>0),doc=String(l.id),hist=(l.historico||'').slice(0,200);
    for(const p of l.partidas){td+=p.d;tc+=p.c}
    if(D.length===1&&C.length===1&&D[0].d===C[0].c){linhas.push([ '',conta(D[0].conta),conta(C[0].conta),dBRx(l.data),vBR(D[0].d),histCod,hist,'','',doc].map(q).join(','));continue}
    for(const p of l.partidas)linhas.push(['',p.d>0?conta(p.conta):'',p.c>0?conta(p.conta):'',dBRx(l.data),vBR(p.d||p.c),histCod,hist,'','',doc].map(q).join(','));
  }
  return {txt:linhas.join('\r\n')+(linhas.length?'\r\n':''),linhas:linhas.length,lancamentos:L.length,totalDebitos:td/100,totalCreditos:tc/100,fecha:td===tc,avisos}}
if(typeof module!=='undefined')module.exports={csvLancamentos,csvPlano,lerDePara,txtAlterdata};
