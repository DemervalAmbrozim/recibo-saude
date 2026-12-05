// Tela "Retenções do mês" da Escrita Fiscal (04/12/2026): lista as notas tomadas do mês com as retenções guardadas (IRRF, CSLL, PIS, Cofins, INSS),
// soma por tributo, avisa o que falta e depende do contador (natRend, tpServico, classTrib) e monta os lotes da EFD-Reinf SEM assinatura.
// Só usa o que existe: as retenções são as que o fornecedor destacou no XML da NFS-e (nota.ret). Nada é recalculado por alíquota. Depende de reinf.js (window.REINF).
(function(g){
'use strict';
const TRIB=[['irrf','IRRF'],['csll','CSLL'],['pis','PIS'],['cofins','Cofins'],['inss','INSS']];
const r2=x=>Math.round((+x||0)*100)/100;
const doMes=(d,m)=>d.notas.filter(n=>n.mov==='entrada'&&n.comp===m).sort((a,b)=>a.data.localeCompare(b.data)||(+a.num)-(+b.num));
const temRet=n=>!!n.ret&&TRIB.some(t=>n.ret[t[0]]>0);
function totais(L){const t={irrf:0,csll:0,pis:0,cofins:0,inss:0};L.filter(n=>!n.cancel&&n.ret).forEach(n=>TRIB.forEach(k=>{t[k[0]]+=+n.ret[k[0]]||0}));TRIB.forEach(k=>t[k[0]]=r2(t[k[0]]));return t}
// o que falta e só o contador define
function faltas(L,P){const v=L.filter(n=>!n.cancel),f=[],p=P||{};
  const irCsrf=v.some(n=>n.ret&&(n.ret.irrf>0||n.ret.csll>0||n.ret.pis>0||n.ret.cofins>0)),inss=v.some(n=>n.ret&&n.ret.inss>0);
  if(irCsrf&&!/^\d{5}$/.test(p.natRend||''))f.push('natRend (natureza do rendimento, 5 dígitos): falta. Há IRRF, CSLL, PIS ou Cofins retidos, e o evento R-4020 exige esse código. Depende do contador.');
  if(inss&&!/^\d{9}$/.test(p.tpServico||''))f.push('tpServico (tipo de serviço, 9 dígitos): falta. Há INSS retido, e o evento R-2010 exige esse código. Depende do contador.');
  if(v.some(temRet)&&!/^\d{2}$/.test(p.classTrib||''))f.push('classTrib (classificação tributária da empresa, 2 dígitos): falta. Sem ela o evento de abertura R-1000 não é montado. Depende do contador.');
  return f}
function html(c,d,S,B,gradeComp){const {esc,R,tab,campo,aviso,caixa,grade,linha,bt,cab}=B,L=doMes(d,S.comp),P=S.sel.ret||{},T=totais(L),MMx=S.comp.slice(5,7)+'/'+S.comp.slice(0,4);
  const API=g.REINF;let h='<h2>Retenções do mês</h2>'+cab(c)+gradeComp+'<p class="sub">Notas tomadas (entradas) de '+esc(MMx)+' com as retenções que o fornecedor destacou na nota. O sistema não recalcula nada: se a nota não traz o valor, ele aparece como falta.</p>';
  if(!API)return h+aviso('A parte da EFD-Reinf não carregou nesta página. Atualize a página.',true);
  const sit=n=>n.cancel?'cancelada (fora dos totais)':!n.ret?'sem retenção registrada: importe o XML da NFS-e':temRet(n)?'com retenção':'sem retenção';
  h+=tab(['Nº','Fornecedor','Valor',...TRIB.map(t=>t[1]),'Situação'],L.map(n=>{const f=d.fornecedores.find(x=>x.id===n.parte)||{};return [esc(n.num),esc(f.nome||'—'),R(n.valor),...TRIB.map(t=>n.ret?R(n.ret[t[0]]||0):'—'),esc(sit(n))]}).concat(L.length?[['<b>Total</b>','',R(r2(L.filter(n=>!n.cancel).reduce((s,n)=>s+n.valor,0))),...TRIB.map(t=>'<b>'+R(T[t[0]])+'</b>'),'']]:[]),[0,0,1,1,1,1,1,1,0],'Sem notas tomadas neste mês.');
  const ap=API.apuracaoDeNotasTomadas(L,d.fornecedores,S.comp);
  ap.avisos.forEach(a=>{h+=aviso(a,false)});
  const fl=faltas(L,P);fl.forEach(a=>{h+=aviso(a,true)});
  h+=caixa('Códigos que o contador informa (nenhum é adivinhado)',grade(campo('rt-nat','natRend (5 dígitos, R-4020)',P.natRend||'','inputmode="numeric" maxlength="5"')+campo('rt-tps','tpServico (9 dígitos, R-2010)',P.tpServico||'','inputmode="numeric" maxlength="9"')+campo('rt-cls','classTrib (2 dígitos, R-1000)',P.classTrib||'','inputmode="numeric" maxlength="2"')+campo('rt-ctn','Contato da empresa: nome (R-1000)',P.nmCtt||'')+campo('rt-ctc','Contato: CPF (R-1000)',P.cpfCtt||'','inputmode="numeric" maxlength="14"')));
  h+=linha(bt('ret-lote','Montar lotes Reinf (sem assinatura)',undefined,'p'));
  h+=aviso('Rascunho NÃO assinado e NÃO transmitido: enviar à Receita depende de certificado digital (e-CNPJ A1) e procuração. Os arquivos servem para o contador conferir.',false);
  const Z=S.sel.retLote;
  if(Z){h+='<h3>Lotes montados</h3>';Z.erros.forEach(e=>{h+=aviso(e,true)});
    h+=tab(['Evento','Identificação',''],Z.eventos.map((e,i)=>[esc(e.tipo),esc(e.id),bt('ret-baixa','Baixar XML',String(i))]),[0,0,0],'Nenhum evento saiu: veja os avisos acima.')}
  h+=caixa('R-4010 (pessoa física): rendimento isento',aviso('O código do tipo de isenção (tpIsencao, de 1 a 99) tem uma tabela no manual da EFD-Reinf que não está guardada aqui. Por isso o R-4010 sai só com rendimento bruto, tributável e IR, e o isento fica para o contador informar. Nada foi inventado.',false));
  h+=caixa('Excluir evento já enviado (R-9000)',aviso('O recibo vem da resposta da Receita, depois da transmissão. Sem ele não há como montar a exclusão.',false)+grade(campo('rt-xtp','Tipo do evento (ex.: R-4020)',P.xtp||'','maxlength="6"')+campo('rt-xrc','Número do recibo do evento',P.xrc||'','maxlength="60"'))+linha(bt('ret-excluir','Montar R-9000 (sem assinatura)')));
  if(S.sel.retExcl){const Y=S.sel.retExcl;Y.erros.forEach(e=>{h+=aviso(e,true)});if(Y.evento)h+=tab(['Evento','Identificação',''],[[esc(Y.evento.tipo),esc(Y.evento.id),bt('ret-baixa-x','Baixar XML')]])}
  return h}
const agora=()=>new Date().toISOString().replace(/\D/g,'').slice(0,14);
function guarda(S,v){S.sel.ret={natRend:v('rt-nat'),tpServico:v('rt-tps'),classTrib:v('rt-cls'),nmCtt:v('rt-ctn'),cpfCtt:v('rt-ctc'),xtp:v('rt-xtp'),xrc:v('rt-xrc')};return S.sel.ret}
function lote(c,d,S,B){const API=g.REINF,{v,soDig}=B,P=guarda(S,v),L=doMes(d,S.comp).filter(n=>!n.cancel),ap=API.apuracaoDeNotasTomadas(L,d.fornecedores,S.comp);
  if(!ap.linhas.length){S.sel.retLote={eventos:[],erros:['Nenhuma nota tomada deste mês tem retenção registrada: não há o que declarar na Reinf.']};return 'Sem retenções no mês.'}
  const ctx={cnpj:c.cnpj,razao:c.nome,tpAmb:'2',natRend:P.natRend,classTrib:P.classTrib,contato:{nmCtt:P.nmCtt,cpfCtt:soDig(P.cpfCtt)},agora:agora()};
  const porForn={};ap.linhas.filter(l=>l.inss>0).forEach(l=>{const n=L.find(x=>x.id===l.origemId);if(!n)return;(porForn[l.cnpj]=porForn[l.cnpj]||{cnpjPrestador:l.cnpj,indObra:0,indCPRB:0,notas:[]}).notas.push({serie:n.serie||'1',numDocto:n.num,dtEmissaoNF:n.data,vlrBruto:n.valor,obs:'Base da retenção = valor da nota (conferir com o contador)',servicos:[{tpServico:P.tpServico,vlrBaseRet:n.valor,vlrRetencao:l.inss}]})});
  const comR1000=/^\d{2}$/.test(P.classTrib||'')&&P.nmCtt&&soDig(P.cpfCtt).length===11;
  const r=API.lotesReinfOficial(ap,ctx,{incluirR1000:comR1000,servicosTomados:Object.values(porForn)});
  const erros=r.erros.slice();if(!comR1000)erros.unshift('R-1000 (abertura da empresa) não foi montado: faltam classTrib, nome e CPF do contato. Depende do contador.');
  S.sel.retLote={eventos:r.eventos,erros};return r.eventos.length+' evento(s) montado(s) em rascunho.'}
function excluir(c,d,S,B){const API=g.REINF,{v}=B,P=guarda(S,v),r=API.xmlReinfOficial('R-9000',{tpEvento:P.xtp,nrRecEvt:P.xrc,perApur:S.comp},{cnpj:c.cnpj,tpAmb:'2',agora:agora()});
  S.sel.retExcl=r.ok?{evento:{tipo:'R-9000',id:r.id,xml:r.xml},erros:[]}:{evento:null,erros:r.erros};return r.ok?'R-9000 montado em rascunho.':'R-9000 não saiu: veja os avisos.'}
function baixa(S,B,i,x){const e=x?(S.sel.retExcl||{}).evento:(S.sel.retLote||{}).eventos[+i];if(!e)return;B.baixa(e.tipo+'-'+e.id+'.xml',e.xml,'application/xml;charset=utf-8');return 'XML baixado.'}
g.RetTela={html,lote,excluir,baixa,totais,faltas};
})(window);
