// Leitor dos RETORNOS do eSocial por trabalhador (04/12/2026): S-5001 (contribuições sociais, evtBasesTrab), S-5002 (IRRF, evtIrrfBenef) e S-5003 (FGTS, evtBasesFGTS),
// conforme o LEIAUTE S-1.3 (NT 07/2026 rev. 20/10/2026) e os XSD em referencias/esocial/arvores-xsd/. Só LÊ o XML que o contador (ou o governo) devolve e COMPARA com a folha calculada pelo sistema (usa confereRetornoGoverno, de folha-confere-retorno.js).
// Não transmite, não baixa nada do governo, não valida assinatura (o retorno vem assinado pelo eSocial; conferir a assinatura é de quem recebe). Sem dependências: o XML é lido por um leitor próprio (funciona no navegador e no Node).
// Como os valores são lidos (todos do XSD, nada presumido):
//  - INSS do empregado: soma de infoCpCalc/vrCpSeg (contribuição calculada) e de vrDescSeg (descontada) dos códigos de receita 1082xx e 1099xx; o 160601 (consignado) fica de fora. A comparação usa o CALCULADO pelo governo (vrCpSeg).
//  - IRRF: soma de vlrCRMen + vlrCR13Men de totInfoIR/consolidApurMen (totalização do trabalhador); se o evento não trouxer a totalização, soma os totApurMen dos demonstrativos.
//  - FGTS a depositar: soma de dpsFGTS em infoBaseFGTS/basePerApur (só existe com indIncid 1); o FGTS de períodos anteriores (dpsFGTSE) sai à parte e não entra na comparação.
// O retorno traz o CNPJ do empregador só com a raiz (8 dígitos) para pessoa jurídica: a conferência de empregador aceita raiz ou CNPJ completo.
// [CONFERIR COM O CONTADOR] se a empresa tem 13º, rescisão, múltiplos vínculos ou lotações: os totais do governo incluem tudo isso e a folha do mês pode não incluir.
(function(){
  const dig=s=>String(s==null?'':s).replace(/\D/g,'');
  const r2=x=>Math.round((+x+Number.EPSILON)*100)/100;
  const dec=s=>String(s).replace(/&(lt|gt|amp|quot|apos|#\d+);/g,(m,k)=>({lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[k]||String.fromCharCode(+k.slice(1))));
  // --- leitor de XML mínimo: ignora prolog, comentários e atributos; tira prefixo de namespace; devolve {nome,texto,filhos}
  function lerXml(s){
    s=String(s==null?'':s).replace(/^﻿/,'');
    if(!s.trim())throw new Error('XML vazio');
    const re=/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<\/([^\s>]+)\s*>|<([^\s\/>!?]+)((?:\s+[^\s=>\/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    const sem=n=>n.replace(/^.*:/,'');
    const raiz={nome:'#doc',texto:'',filhos:[]},pilha=[raiz];let m;
    while((m=re.exec(s))){
      const topo=pilha[pilha.length-1];
      if(m[1]!==undefined)topo.texto+=m[1];
      else if(m[2]!==undefined){const nm=sem(m[2]);if(pilha.length<2||topo.nome!==nm)throw new Error('XML mal formado: </'+m[2]+'> não fecha <'+topo.nome+'>');pilha.pop()}
      else if(m[3]!==undefined){const n={nome:sem(m[3]),texto:'',filhos:[]};topo.filhos.push(n);if(!m[5])pilha.push(n)}
      else if(m[6]!==undefined)topo.texto+=dec(m[6]);
    }
    if(pilha.length!==1)throw new Error('XML mal formado: <'+pilha[pilha.length-1].nome+'> não foi fechado');
    if(raiz.filhos.length!==1)throw new Error('XML deve ter um único elemento raiz');
    return raiz.filhos[0];
  }
  const fs=(n,nome)=>n?n.filhos.filter(x=>x.nome===nome):[];
  const f1=(n,nome)=>fs(n,nome)[0]||null;
  const tx=(n,nome)=>{const x=f1(n,nome);return x?x.texto.trim():null};
  const nv=(n,nome,erros,ctx,obrig)=>{const t=tx(n,nome);if(t===null||t===''){if(obrig)erros.push(ctx+': falta '+nome);return 0}
    if(!/^-?\d+(\.\d+)?$/.test(t)){erros.push(ctx+': '+nome+' não é número ("'+t+'")');return 0}return +t};
  function cabecalho(ev,erros,comInd){
    const ie=f1(ev,'ideEvento'),emp=f1(ev,'ideEmpregador'),tr=f1(ev,'ideTrabalhador');
    if(!ie)erros.push('falta ideEvento');if(!emp)erros.push('falta ideEmpregador');if(!tr)erros.push('falta ideTrabalhador');
    const nrRec=tx(ie,'nrRecArqBase'),per=tx(ie,'perApur'),ind=tx(ie,'indApuracao');
    if(ie&&!/^1\.\d\.\d{19}$/.test(nrRec||''))erros.push('nrRecArqBase: recibo de 23 caracteres (1.x.nnnnnnnnnnnnnnnnnnn)');
    if(ie&&!/^[2]\d{3}(-(0[1-9]|1[0-2]))?$/.test(per||''))erros.push('perApur: aaaa-mm (ou aaaa)');
    if(comInd&&ie&&!['1','2'].includes(ind))erros.push('indApuracao: 1 ou 2');
    if(emp){if(!['1','2'].includes(tx(emp,'tpInsc')))erros.push('ideEmpregador: tpInsc 1 ou 2');if(!/^([A-Z0-9]{8}|\d{11}|[A-Z0-9]{12}\d{2})$/.test(tx(emp,'nrInsc')||''))erros.push('ideEmpregador: nrInsc inválido')}
    const cpf=tx(tr,tr&&f1(tr,'cpfBenef')?'cpfBenef':'cpfTrab');
    if(tr&&!/^\d{11}$/.test(cpf||''))erros.push('CPF do trabalhador: 11 dígitos');
    return{nrRecArqBase:nrRec,perApur:per,indApuracao:ind?+ind:(per&&per.length===7?1:null),empregador:emp?{tpInsc:+tx(emp,'tpInsc'),nrInsc:tx(emp,'nrInsc')}:null,cpf:cpf||null,tr};
  }
  function le5001(ev){
    const erros=[],h=cabecalho(ev,erros,true);
    const cps=fs(ev,'infoCpCalc').map((c,i)=>({tpCR:tx(c,'tpCR'),vrCpSeg:nv(c,'vrCpSeg',erros,'infoCpCalc '+(i+1),true),vrDescSeg:nv(c,'vrDescSeg',erros,'infoCpCalc '+(i+1),true)}));
    const empr=cps.filter(c=>c.tpCR!=='160601');
    const bases=[];
    for(const ic of fs(f1(ev,'infoCp'),'ideEstabLot'))for(const cat of fs(ic,'infoCategIncid'))for(const b of fs(cat,'infoBaseCS'))
      bases.push({matricula:tx(cat,'matricula'),codCateg:tx(cat,'codCateg'),ind13:+tx(b,'ind13'),tpValor:+tx(b,'tpValor'),valor:nv(b,'valor',erros,'infoBaseCS',true)});
    const base11=r2(bases.filter(b=>b.tpValor===11).reduce((s,b)=>s+b.valor,0));
    return{erros,dados:{tipo:'S-5001',...pick(h),inss:{calculado:r2(empr.reduce((s,c)=>s+c.vrCpSeg,0)),descontado:r2(empr.reduce((s,c)=>s+c.vrDescSeg,0)),porCR:cps},baseCS:{tpValor11:base11,itens:bases},temInfoCp:!!f1(ev,'infoCp')}};
  }
  function le5002(ev){
    const erros=[],h=cabecalho(ev,erros,false);
    const tr=h.tr,dms=fs(tr,'dmDev'),tot=f1(tr,'totInfoIR'),cons=fs(tot,'consolidApurMen');
    const soma=l=>r2(l.reduce((s,x)=>s+nv(x,'vlrCRMen',erros,'IRRF',true)+nv(x,'vlrCR13Men',erros,'IRRF',true),0));
    let fonte='ausente',retido=0;
    if(cons.length){fonte='consolidApurMen';retido=soma(cons)}
    else{const tm=dms.flatMap(d=>fs(d,'totApurMen'));if(tm.length){fonte='totApurMen';retido=soma(tm)}}
    const porCR=(cons.length?cons:dms.flatMap(d=>fs(d,'totApurMen'))).map(x=>({CRMen:tx(x,'CRMen'),vlrRendTrib:nv(x,'vlrRendTrib',erros,'IRRF',false),vlrCRMen:nv(x,'vlrCRMen',erros,'IRRF',false),vlrCR13Men:nv(x,'vlrCR13Men',erros,'IRRF',false)}));
    return{erros,dados:{tipo:'S-5002',...pick(h),indApuracao:1,irrf:{retido,fonte,porCR},demonstrativos:dms.map(d=>({perRef:tx(d,'perRef'),ideDmDev:tx(d,'ideDmDev'),tpPgto:+tx(d,'tpPgto'),dtPgto:tx(d,'dtPgto'),codCateg:tx(d,'codCateg')}))}};
  }
  function le5003(ev){
    const erros=[],h=cabecalho(ev,erros,true),info=f1(ev,'infoFGTS');
    if(!info)erros.push('falta infoFGTS');
    const itens=[],ant=[],vinc=[];
    for(const es of fs(info,'ideEstab'))for(const lo of fs(es,'ideLotacao'))for(const t of fs(lo,'infoTrabFGTS')){
      vinc.push({matricula:tx(t,'matricula'),codCateg:tx(t,'codCateg'),dtDeslig:tx(t,'dtDeslig'),dtTerm:tx(t,'dtTerm')});
      const b=f1(t,'infoBaseFGTS');
      for(const p of fs(b,'basePerApur'))itens.push({tpValor:+tx(p,'tpValor'),indIncid:+tx(p,'indIncid'),remFGTS:nv(p,'remFGTS',erros,'basePerApur',true),dpsFGTS:tx(p,'dpsFGTS')===null?null:nv(p,'dpsFGTS',erros,'basePerApur',false)});
      for(const pa of fs(b,'infoBasePerAntE'))for(const e of fs(pa,'basePerAntE'))ant.push({perRef:tx(pa,'perRef'),tpValorE:+tx(e,'tpValorE'),remFGTSE:nv(e,'remFGTSE',erros,'basePerAntE',true),dpsFGTSE:tx(e,'dpsFGTSE')===null?null:nv(e,'dpsFGTSE',erros,'basePerAntE',false)});
    }
    return{erros,dados:{tipo:'S-5003',...pick(h),dtVenc:tx(info,'dtVenc'),fgts:{depositar:r2(itens.reduce((s,x)=>s+(x.dpsFGTS||0),0)),base:r2(itens.filter(x=>x.indIncid===1).reduce((s,x)=>s+x.remFGTS,0)),porTipo:itens,perAnterior:r2(ant.reduce((s,x)=>s+(x.dpsFGTSE||0),0)),itensPerAnterior:ant},vinculos:vinc}};
  }
  function pick(h){return{nrRecArqBase:h.nrRecArqBase,indApuracao:h.indApuracao,perApur:h.perApur,empregador:h.empregador,cpf:h.cpf}}
  const LEITORES={evtBasesTrab:le5001,evtIrrfBenef:le5002,evtBasesFGTS:le5003};
  // lê UM retorno (texto XML) e devolve {ok,dados} ou {ok:false,erros}
  function leRetorno(xml){
    let raiz;try{raiz=lerXml(xml)}catch(e){return{ok:false,erros:[e.message]}}
    if(raiz.nome!=='eSocial')return{ok:false,erros:['o elemento raiz deve ser eSocial (veio '+raiz.nome+')']};
    const evs=raiz.filhos.filter(x=>x.nome!=='Signature');
    if(evs.length!==1)return{ok:false,erros:['o eSocial deve ter um único evento (veio '+evs.length+')']};
    const L=LEITORES[evs[0].nome];
    if(!L)return{ok:false,erros:['evento '+evs[0].nome+' não é um retorno lido aqui (só evtBasesTrab S-5001, evtIrrfBenef S-5002 e evtBasesFGTS S-5003)']};
    const r=L(evs[0]);
    return r.erros.length?{ok:false,erros:r.erros}:{ok:true,dados:r.dados};
  }
  // folhas: [{id, nome, cpf, inss, irrf, fgts}] da folha calculada; xmls: lista de textos XML de retorno; o: {perApur?:'aaaa-mm', cnpj?, tolerancia?}
  function confereComRetornos(folhas,xmls,o={}){
    let C=o.confere||(typeof confereRetornoGoverno!=='undefined'?confereRetornoGoverno:null);
    if(!C&&typeof require!=='undefined'){try{C=require('./folha-confere-retorno.js').confereRetornoGoverno}catch(e){/* navegador sem require */}}
    if(typeof C!=='function')return{ok:false,erros:['carregue folha-confere-retorno.js antes deste arquivo']};
    if(!Array.isArray(folhas)||!folhas.length)return{ok:false,erros:['informe a folha calculada (lista de {id,nome,cpf,inss,irrf,fgts})']};
    if(!Array.isArray(xmls)||!xmls.length)return{ok:false,erros:['informe ao menos um XML de retorno (S-5001, S-5002 ou S-5003)']};
    const erros=[],alertas=[],leituras=[],porCpf=new Map();
    for(const f of folhas){if(!f||f.id==null)return{ok:false,erros:['toda folha precisa de id']};if(f.cpf&&dig(f.cpf).length!==11)return{ok:false,erros:['CPF inválido na folha de '+(f.nome||f.id)]}}
    xmls.forEach((x,i)=>{const r=leRetorno(x);if(!r.ok){erros.push('retorno '+(i+1)+': '+r.erros.join('; '));return}
      const d=r.dados;
      if(o.perApur&&d.perApur!==o.perApur){erros.push('retorno '+(i+1)+' ('+d.tipo+'): perApur '+d.perApur+' diferente do esperado '+o.perApur);return}
      if(o.cnpj&&!(dig(o.cnpj).startsWith(dig(d.empregador.nrInsc))||dig(d.empregador.nrInsc).startsWith(dig(o.cnpj)))){erros.push('retorno '+(i+1)+' ('+d.tipo+'): empregador '+d.empregador.nrInsc+' diferente do esperado');return}
      leituras.push(d);const k=d.cpf;if(!porCpf.has(k))porCpf.set(k,{});
      const e=porCpf.get(k);if(e[d.tipo]){alertas.push('Mais de um '+d.tipo+' para o CPF '+k+': usei o último da lista (se for retificação, confira o recibo).')}
      e[d.tipo]=d});
    if(erros.length&&!leituras.length)return{ok:false,erros,leituras};
    const naoConferidos=[],ret=[],nosso=[];
    const cpfsFolha=new Set();
    for(const f of folhas){
      const cpf=f.cpf?dig(f.cpf):null;if(cpf)cpfsFolha.add(cpf);
      const e=(cpf&&porCpf.get(cpf))||null;
      const g={id:f.id,nome:f.nome};
      for(const [t,tipo,pega] of [['inss','S-5001',d=>d.inss.calculado],['irrf','S-5002',d=>d.irrf.retido],['fgts','S-5003',d=>d.fgts.depositar]]){
        if(e&&e[tipo])g[t]=pega(e[tipo]);
        else{g[t]=+f[t]||0;naoConferidos.push({id:f.id,nome:f.nome,tributo:t,motivo:cpf?'faltou '+tipo+' deste CPF':'a folha não tem CPF'});}
      }
      ret.push(g);nosso.push({id:f.id,nome:f.nome,inss:+f.inss||0,irrf:+f.irrf||0,fgts:+f.fgts||0});
    }
    // CPF que voltou do governo e não está na folha
    for(const [cpf,e] of porCpf){if(cpfsFolha.has(cpf))continue;
      const g={id:cpf,nome:'CPF '+cpf,inss:e['S-5001']?e['S-5001'].inss.calculado:0,irrf:e['S-5002']?e['S-5002'].irrf.retido:0,fgts:e['S-5003']?e['S-5003'].fgts.depositar:0};ret.push(g)}
    const conf=C(nosso,ret,{tolerancia:o.tolerancia});
    if(!conf.ok)return{ok:false,erros:conf.erros,leituras};
    for(const n of naoConferidos)alertas.push(n.nome+': '+n.tributo.toUpperCase()+' NÃO conferido ('+n.motivo+'); usei o valor da nossa folha só para não gerar diferença falsa.');
    for(const d of leituras){
      if(d.tipo==='S-5001'&&Math.abs(d.inss.calculado-d.inss.descontado)>0.05)alertas.push('CPF '+d.cpf+': INSS calculado pelo governo ('+d.inss.calculado+') difere do descontado ('+d.inss.descontado+'): conferir se o desconto foi lançado inteiro na folha.');
      if(d.tipo==='S-5002'&&d.irrf.fonte==='ausente')alertas.push('CPF '+d.cpf+': o S-5002 veio sem totalização de IRRF (nem consolidApurMen nem totApurMen): IRRF lido como zero.');
      if(d.tipo==='S-5003'&&d.fgts.perAnterior>0)alertas.push('CPF '+d.cpf+': o S-5003 traz FGTS de período anterior ('+d.fgts.perAnterior+') que não entra na comparação do mês.');
      if(d.tipo==='S-5001'&&!d.temInfoCp)alertas.push('CPF '+d.cpf+': o S-5001 veio sem infoCp (sem bases de cálculo).')}
    const completo=naoConferidos.length===0&&erros.length===0;
    return{ok:true,conferido:conf.conferido&&completo,completo,erros,leituras,naoConferidos,conferencia:conf,alertas:[...alertas,...conf.alertas],
      aviso:'Leitura dos retornos S-5001, S-5002 e S-5003 comparada com a folha calculada. Quem decide qual lado está certo é o contador. Não retransmita nem pague guia antes de fechar a diferença.'};
  }
  const api={lerXml,leRetorno,confereComRetornos};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
