// Cadastros do módulo (pedido 18 da reunião de 29/11/2026): clientes, fornecedores, produtos e serviços. Só regras, sem tela.
// 1ª versão: o contador confirma os campos obrigatórios. Aceita o CNPJ com letras (a Receita emitiu o primeiro em 31/07/2026) e o só numérico.
(function(){
'use strict';
const UFS='AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const limpaDoc=v=>String(v==null?'':v).toUpperCase().replace(/[.\-\/\s]/g,'');
const digitos=v=>String(v==null?'':v).replace(/\D/g,'');
function cpfOkCad(d){if(!/^\d{11}$/.test(d)||/^(\d)\1+$/.test(d))return false;
  for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=+d[i]*(t+1-i);if(((s*10)%11)%10!==+d[t])return false}return true}
// Dígito do CNPJ: cada caractere vale o código ASCII menos 48 (0-9 continuam 0-9; A=17); módulo 11 com os pesos de sempre.
function cnpjOkCad(d){if(!/^[0-9A-Z]{12}\d{2}$/.test(d)||/^(.)\1+$/.test(d))return false;
  const dv=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=(d.charCodeAt(i)-48)*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};
  return dv(12)===+d[12]&&dv(13)===+d[13]}
function tipoDoc(v){const d=limpaDoc(v);return cpfOkCad(d)?'CPF':cnpjOkCad(d)?'CNPJ':''}
function formataDoc(v){const d=limpaDoc(v);
  if(/^\d{11}$/.test(d))return d.replace(/(...)(...)(...)(..)/,'$1.$2.$3-$4');
  if(d.length===14)return d.replace(/(..)(...)(...)(....)(..)/,'$1.$2.$3/$4-$5');return String(v||'')}
// "1.234,56" e "1234.56" viram 1234.56; texto que não é número vira NaN
function valor(v){if(typeof v==='number')return v;const s=String(v==null?'':v).replace(/R\$|\s/g,'');if(!s)return 0;
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)||/^\d+,\d+$/.test(s))return Number(s.replace(/\./g,'').replace(',','.'));
  return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN}

// [chave, rótulo, obrigatório]
const PESSOA=[['documento','CPF ou CNPJ',1],['nome','Nome ou razão social',1],['fantasia','Nome fantasia'],['ie','Inscrição estadual'],['im','Inscrição municipal'],['email','E-mail'],['telefone','Telefone'],
  ['cep','CEP'],['logradouro','Logradouro'],['numero','Número'],['complemento','Complemento'],['bairro','Bairro'],['municipio','Município'],['uf','UF'],['ibge','Código IBGE do município']];
const CAMPOS={
  clientes:PESSOA.concat([['obs','Observação']]),
  fornecedores:PESSOA.concat([['conta','Conta de despesa',1],['obs','Observação']]),
  itens:[['codigo','Código',1],['descricao','Descrição',1],['tipo','Tipo (produto ou serviço)',1],['unidade','Unidade'],['preco','Preço'],['ncm','NCM (produto)'],['ctribnac','Código de tributação nacional (serviço)'],['nbs','NBS (serviço)'],['cclasstrib','cClassTrib'],['conta','Conta de receita',1],['obs','Observação']]};

function normaliza(tipo,r){const o={};for(const [k] of CAMPOS[tipo])o[k]=String(r&&r[k]!=null?r[k]:'').trim();
  if(tipo==='itens'){const t=o.tipo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');o.tipo=t==='produto'?'produto':t==='servico'?'servico':o.tipo;
    o.codigo=o.codigo.toUpperCase();for(const k of ['ncm','ctribnac','nbs','cclasstrib'])o[k]=o[k].replace(/[.\s\-]/g,'');
    const p=valor(o.preco);if(!isNaN(p))o.preco=o.preco?p.toFixed(2).replace('.',','):''}
  else{o.documento=limpaDoc(o.documento);o.uf=o.uf.toUpperCase();o.cep=digitos(o.cep)||o.cep;o.email=o.email.toLowerCase()}
  return o}

// Devolve a lista de problemas (vazia = pode gravar). contas = {codigo:grupo} do plano de contas.
function valida(tipo,r,lista,id,contas){const o=normaliza(tipo,r),e=[],outros=(lista||[]).filter(x=>x.id!==id);
  for(const [k,rot,obr] of CAMPOS[tipo])if(obr&&!o[k])e.push('Preencha: '+rot+'.');
  for(const k in o)if(o[k].length>(k==='obs'?500:150))e.push('Texto longo demais em '+k+'.');
  if(tipo==='itens'){
    if(o.codigo&&o.codigo.length>20)e.push('Código com no máximo 20 caracteres.');
    if(o.codigo&&outros.some(x=>x.codigo===o.codigo))e.push('Já existe item com o código '+o.codigo+'.');
    if(o.descricao&&o.descricao.length<3)e.push('Descrição curta demais.');
    if(o.tipo&&o.tipo!=='produto'&&o.tipo!=='servico')e.push('Tipo deve ser produto ou serviço.');
    if(o.preco&&!(valor(o.preco)>=0))e.push('Preço inválido.');
    for(const [k,n,rot] of [['ncm',8,'NCM'],['ctribnac',6,'Código de tributação nacional'],['nbs',9,'NBS'],['cclasstrib',6,'cClassTrib']])
      if(o[k]&&!new RegExp('^\\d{'+n+'}$').test(o[k]))e.push(rot+' tem '+n+' números.');
    if(o.tipo==='produto'&&(o.ctribnac||o.nbs))e.push('Produto não leva código de serviço nem NBS.');
    if(o.tipo==='servico'&&o.ncm)e.push('Serviço não leva NCM.')}
  else{
    if(o.documento&&!tipoDoc(o.documento))e.push('CPF ou CNPJ não confere.');
    if(o.documento&&outros.some(x=>x.documento===o.documento))e.push('Já cadastrado: '+formataDoc(o.documento)+'.');
    if(o.nome&&o.nome.length<3)e.push('Nome curto demais.');
    if(o.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email))e.push('E-mail inválido.');
    if(o.cep&&!/^\d{8}$/.test(o.cep))e.push('CEP tem 8 números.');
    if(o.uf&&!UFS.includes(o.uf))e.push('UF inválida.');
    if(o.ibge&&!/^\d{7}$/.test(o.ibge))e.push('Código IBGE tem 7 números.')}
  const grupo=tipo==='fornecedores'?'despesa':tipo==='itens'?'receita':null;
  if(grupo&&o.conta&&contas&&contas[o.conta]!==grupo)e.push('A conta '+o.conta+' não é uma conta de '+grupo+' do plano.');
  return e}

// CSV para Excel: ponto e vírgula, acentos preservados (BOM) e sem fórmula escondida em célula
const _csvCell=typeof csvCell==='function'?csvCell:require('../csv-seguro.js').csvCell;   // navegador: csv-seguro.js; Node (testes): require
function celula(v){let s=String(v==null?'':v);s=_csvCell(s);return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function csv(tipo,lista){const cs=CAMPOS[tipo];return '﻿'+[cs.map(c=>c[1])].concat((lista||[]).map(r=>cs.map(c=>c[0]==='documento'?formataDoc(r[c[0]]):r[c[0]]))).map(l=>l.map(celula).join(';')).join('\r\n')+'\r\n'}

// Lê o que veio do Excel (colar = separado por tabulação) ou de um CSV com ponto e vírgula; aceita aspas.
function linhas(texto){const t=String(texto||'').replace(/^﻿/,''),primeira=t.split(/\r?\n/)[0]||'',sep=primeira.includes('\t')?'\t':';';
  const out=[];let l=[],c='',q=false;
  for(let i=0;i<t.length;i++){const x=t[i];
    if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x;continue}
    if(x==='"'&&c==='')q=true;else if(x===sep){l.push(c);c=''}else if(x==='\n'){l.push(c);out.push(l);l=[];c=''}else if(x!=='\r')c+=x}
  if(c!==''||l.length){l.push(c);out.push(l)}
  return out.filter(r=>r.some(v=>v.trim()!==''))}
const chaveTitulo=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
// Confere a planilha sem gravar: {novos:[registros válidos], erros:[{linha,msgs}], ignoradas:[colunas desconhecidas], falha}
function importa(tipo,texto,lista,contas){const ls=linhas(texto),res={novos:[],erros:[],ignoradas:[],falha:''};
  if(ls.length<2){res.falha='Cole a linha de títulos e pelo menos uma linha de dados.';return res}
  if(ls.length>2001){res.falha='No máximo 2.000 linhas por vez.';return res}
  const cs=CAMPOS[tipo],cols=ls[0].map(t=>{const k=chaveTitulo(t);const c=cs.find(c=>chaveTitulo(c[0])===k||chaveTitulo(c[1])===k);if(!c&&k)res.ignoradas.push(t.trim());return c?c[0]:null});
  const falta=cs.filter(c=>c[2]&&!cols.includes(c[0]));if(falta.length){res.falta=falta.map(c=>c[1]);res.falha='Faltam colunas: '+res.falta.join(', ')+'.';return res}
  const acumulado=(lista||[]).slice();
  ls.slice(1).forEach((l,i)=>{const r={};cols.forEach((k,j)=>{if(k)r[k]=String(l[j]||'').replace(/^'(?=[=+\-@])/,'')});
    const e=valida(tipo,r,acumulado,null,contas);if(e.length){res.erros.push({linha:i+2,msgs:e});return}
    const o=normaliza(tipo,r);res.novos.push(o);acumulado.push(o)});
  return res}

const apiCad={CAMPOS,UFS,limpaDoc,tipoDoc,formataDoc,valor,normaliza,valida,csv,linhas,importa};
if(typeof module!=='undefined')module.exports=apiCad;else window.apiCadastros=apiCad;
})();
