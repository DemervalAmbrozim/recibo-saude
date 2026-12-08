// Conferência mensal da DCTFWeb (03/12/2026). Calcula, a partir da folha e da EFD-Reinf da empresa, o que DEVERIA constar na DCTFWeb do mês
// por código de receita e compara com o que o contador informar (entrada manual). NÃO transmite, NÃO usa certificado, NÃO lê o portal.
// Fontes lidas (ver projeto/dctfweb-conferencia.md): Manual da DCTFWeb (Receita, jan/2025) cap. 4 e 8 e tabelas de códigos de receita; Perguntas e Respostas DCTFWeb (set/2025);
// MOS do eSocial S-1.3 (itens de classificação tributária, S-5011, totalizadores); Lei 8.212/91, art. 22, I a III. Onde a fonte não foi lida: NÃO CONFIRMADO, campo livre.
// Valores em CENTAVOS INTEIROS por dentro; a entrada e a saída são em reais. Percentuais pela fonte: o eSocial trunca em duas casas, sem arredondar (MOS S-5011, item 1.5).
(function(){
  'use strict';
  const NC='NÃO CONFIRMADO';
  // Códigos de receita que as 3 tabelas do manual (eSocial, EFD-Reinf CP, EFD-Reinf RET) trazem. Só serve para dizer se um código informado existe na tabela lida.
  const TAB={E:'0473-01 0561-07 0561-08 0561-09 0561-10 0561-11 0561-12 0561-13 0561-52 0588-06 0610-01 1082-01 1082-02 1082-03 1082-04 1082-05 1082-07 1082-21 1082-22 1082-23 1082-24 1082-25 1082-51 1082-52 1082-53 1082-54 1082-55 1082-57 1099-01 1099-02 1099-21 1099-22 1099-51 1099-52 1138-01 1138-02 1138-03 1138-04 1138-05 1138-06 1138-07 1138-08 1138-21 1138-22 1138-23 1138-24 1138-27 1138-28 1138-51 1138-52 1138-53 1138-54 1138-55 1138-56 1138-57 1138-58 1141-01 1141-02 1141-05 1141-21 1141-22 1141-51 1141-52 1141-55 1145-01 1170-01 1170-21 1170-51 1176-01 1176-02 1176-21 1176-22 1176-51 1176-52 1181-01 1181-21 1181-51 1184-01 1184-21 1184-51 1191-01 1191-21 1191-51 1196-01 1196-21 1196-51 1200-01 1200-02 1200-21 1200-22 1200-51 1200-52 1205-01 1205-21 1205-51 1209-01 1209-21 1209-51 1213-01 1213-03 1213-05 1213-23 1213-53 1218-01 1218-02 1218-21 1218-51 1218-52 1221-01 1221-02 1221-21 1221-51 1221-52 1225-01 1225-21 1225-51 1251-01 1251-02 1251-03 1251-05 1253-01 1254-01 1646-01 1646-02 1646-09 1646-21 1646-22 1646-29 1646-51 1646-52 1646-59 1647-01 1653-01 1654-01 1718-01 1718-02 1718-03 1718-05 1719 1889-01 1889-51 3533-01 3562-01 5936-56 8301-02',C:'1141-06 1151-01 1151-02 1162-01 1213-02 1213-04 1213-06 1213-07 1213-08 1213-09 1646-03 1646-04 1646-05 1646-06 1646-07 1646-08 1656-01 1656-02 1656-03 1656-04 1657-01 1657-02 2985-01 2985-04 2985-06 2991-01',R:'0026-01 0039-03 0422-01 0473-03 0473-04 0481-01 0490-05 0561-14 0588-07 0610-02 0916-02 0924-03 1605-01 1605-02 1605-03 1605-04 1605-05 1605-06 1605-07 1605-08 1708-06 1889-02 1895-01 2063-01 3208-06 3223-06 3277-06 3280-06 3426-02 3533-02 3540-01 3556-01 3562-02 3579-01 3699-01 3746-01 3770-01 4085-02 4397-02 4407-02 4409-02 5029-01 5035-01 5035-02 5192-01 5200-01 5204-06 5217-01 5232-02 5232-04 5232-05 5273-02 5286-03 5286-04 5299-04 5557-02 5565-06 5706-02 5928-06 5936-06 5944-06 5952-07 5960-07 5979-07 5987-07 6147-05 6147-06 6175-05 6175-06 6188-05 6188-06 6190-05 6190-06 6228-05 6228-06 6230-05 6230-06 6243-05 6243-06 6256-05 6256-06 6800-02 6813-02 6891-06 6904-06 8045-06 8053-02 8468-02 8673-02 8739-05 8739-06 8767-05 8767-06 8850-05 8850-06 8863-05 8863-06 9060-05 9060-06 9385-02 9412-01 9427-01 9453-02 9466-01 9478-01'};
  const CODIGOS={};Object.keys(TAB).forEach(o=>TAB[o].split(' ').forEach(c=>{CODIGOS[c]=o}));
  const ORIGEM={E:'eSocial',C:'EFD-Reinf CP (série R-2000)',R:'EFD-Reinf RET (série R-4000)'};
  const GRUPO_TERCEIROS=['1170','1176','1181','1184','1191','1196','1200','1205','1209','1213','1218','1221','1225'];
  const SEM_PATRONAL=['01','70','80']; // MOS S-5011: classTrib 01, 70 e 80 totalizam bases como "substituída ou isenta" (indIncid 9)
  const CALCULA_PATRONAL=['02','03','99'];

  const cent=v=>{if(v==null||v==='')return 0;if(typeof v==='string'){const s=v.trim().replace(/[R$\s]/g,'');const n=/,/.test(s)?+s.replace(/\./g,'').replace(',','.'):+s;if(!Number.isFinite(n))throw new Error('valor inválido: '+v);return Math.round(n*100+(n<0?-1e-7:1e-7))}
    const n=+v;if(!Number.isFinite(n))throw new Error('valor inválido: '+v);return Math.round(n*100+(n<0?-1e-7:1e-7))};
  const reais=c=>c/100;
  // percentual em partes por milhão da fração (20% = 200000/1e6); trunca em centavos, sem arredondar (regra do eSocial)
  const trunca=(baseC,pct)=>{const ppm=Math.round(pct*10000),a=baseC*ppm;return (a-a%1000000)/1000000};
  function normCR(x){const s=String(x==null?'':x).trim().replace(/\s/g,'');let m=s.match(/^(\d{4})-?(\d{2})$/);if(m)return m[1]+'-'+m[2];m=s.match(/^(\d{4})$/);return m?m[1]:null}
  const brl=c=>(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});

  // Definição das linhas da DCTFWeb que a folha/Reinf alimentam. crs = códigos aceitos para comparar (soma). 13º usa as extensões -21 do manual.
  function linhasDef(cat){
    const d13=cat==='13';
    return {
      seg_emp:{crs:[d13?'1082-21':'1082-01'],desc:'CP Segurados - Empregados/Avulsos'+(d13?' - 13º salário':''),origem:'eSocial',evento:'S-1200 (totalizador S-5001/S-5011, após S-1299)'},
      seg_ci:{crs:[d13?'1099-21':'1099-01'],desc:'CP Segurados - Contribuintes Individuais 11%'+(d13?' - 13º salário':''),origem:'eSocial',evento:'S-1200 de pró-labore/autônomo (S-5001/S-5011)'},
      irrf:{crs:['0561-07','0588-06'],desc:'IRRF sobre relação de trabalho (0561-07 e 0588-06 somados)',origem:'eSocial',evento:'S-1200 + S-1210 (totalizador S-5002)'},
      pat_emp:{crs:d13?['1138-21','1138-23']:['1138-01','1138-03'],desc:'CP Patronal - Empregados/Avulsos'+(d13?' - 13º salário':''),origem:'eSocial',evento:'S-1200 (S-5011)'},
      pat_ci:{crs:d13?['1138-24']:['1138-04'],desc:'CP Patronal - Contribuintes Individuais'+(d13?' - 13º salário':''),origem:'eSocial',evento:'S-1200 (S-5011)'},
      gilrat:{crs:d13?['1646-21','1646-22']:['1646-01','1646-02'],desc:'CP Patronal - GILRAT ajustado'+(d13?' - 13º salário':''),origem:'eSocial',evento:'S-1200 (S-5011)'},
      terceiros:{crs:null,desc:'CP Terceiros (Outras Entidades e Fundos)',origem:'eSocial',evento:'S-1200 (S-5011); código de terceiros vem da lotação tributária S-1020'},
      reinf_inss:{crs:['1162-01'],desc:'CP Patronal - Retenção Lei 9.711/98 (serviços tomados com cessão de mão de obra)',origem:'EFD-Reinf CP',evento:'R-2010, fechamento R-2099'},
      reinf_ir:{crs:['1708-06'],desc:'IRRF - Remuneração de serviços prestados por PJ',origem:'EFD-Reinf RET',evento:'R-4020, fechamento R-4099'},
      reinf_csrf:{crs:['5952-07','5960-07','5979-07','5987-07'],desc:'Retenção de contribuições (CSRF) pagamento de PJ a PJ de direito privado (5952-07, ou 5960-07 COFINS + 5979-07 PIS + 5987-07 CSLL)',origem:'EFD-Reinf RET',evento:'R-4020, fechamento R-4099'}};
  }
  const ehTerceiros=cr=>GRUPO_TERCEIROS.includes(cr.slice(0,4));

  /* entrada = {
       competencia:'aaaa-mm', categoria:'geral'|'13' (padrão geral),
       empresa:{classTrib:'01'|'02'|'03'|'99'|...}, // Tabela 8 do eSocial
       folha:{ inssEmpregados, inssSocios, irrfEmpregados, irrfSocios, bruto, proLabore, salarioFamilia, // o objeto totais de calculaEmpresa serve direto
               inssAutonomos?, irrfAutonomos?, baseCPEmpregados?, baseCPCI? } | null,
       reinf:{ totais:{inss,ir,csrf}, linhas? } | null, // retorno de apurarRetencoes
       parametros:{ aliquotaPatronal?(padrão 20, Lei 8.212 art.22 I e III), rat?(1|2|3, Lei 8.212 art.22 II), fap?(multiplicador), terceiros?:[{cr,aliquota,base?}], esperadoManual?:{<id da linha>: reais} },
       informado:[{cr:'1082-01', valor: 123.45 | '123,45'}],
       informadoCreditos?:{salarioFamilia},
       toleranciaCentavos?:0 } */
  function conferirDCTFWeb(e){
    const erros=[];e=e||{};
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(e.competencia||'')))erros.push('competência deve ser aaaa-mm');
    const cat=e.categoria||'geral';if(!['geral','13'].includes(cat))erros.push('categoria: geral ou 13 (as demais categorias da DCTFWeb não são cobertas)');
    const emp=e.empresa||{},ct=String(emp.classTrib||'');if(!/^\d{2}$/.test(ct))erros.push('empresa.classTrib: código de 2 dígitos da Tabela 8 do eSocial');
    if(!Array.isArray(e.informado)&&e.informado!=null)erros.push('informado deve ser uma lista {cr, valor}');
    if(erros.length)return{ok:false,erros};
    const tol=Math.max(0,Math.floor(+e.toleranciaCentavos||0)),P=e.parametros||{},avisos=[],nc=[];
    let F,RF;try{
      const f=e.folha;F=f&&typeof f==='object'?{inssEmp:cent(f.inssEmpregados),inssSoc:cent(f.inssSocios),irrfEmp:cent(f.irrfEmpregados),irrfSoc:cent(f.irrfSocios),
        inssAut:cent(f.inssAutonomos),irrfAut:cent(f.irrfAutonomos),sf:cent(f.salarioFamilia),
        baseEmp:f.baseCPEmpregados!=null?cent(f.baseCPEmpregados):cent(f.bruto),baseCI:f.baseCPCI!=null?cent(f.baseCPCI)+0:cent(f.proLabore)+cent(f.baseCPAutonomos),baseExplicita:f.baseCPEmpregados!=null}:null;
      const r=e.reinf&&e.reinf.totais;RF=r?{inss:cent(r.inss),ir:cent(r.ir),csrf:cent(r.csrf)}:null;
    }catch(x){return{ok:false,erros:[x.message]}}
    const D=linhasDef(cat),L=[],add=(id,esp,nota,extra)=>L.push(Object.assign({id,...D[id],esperadoC:esp,nota:nota||'',informadoC:0,crsInformados:[]},extra||{}));
    const semFolha=!F||(F.inssEmp+F.inssSoc+F.irrfEmp+F.irrfSoc+F.inssAut+F.irrfAut+F.baseEmp+F.baseCI)===0;
    const semReinf=!RF||(RF.inss+RF.ir+RF.csrf)===0;
    // 1) Segurados e IRRF: saem direto da folha
    if(e.categoria==='13')avisos.push('Categoria 13º salário: a DCTFWeb do 13º (anual) só traz o que o eSocial gerou na folha do 13º; informe em "folha" os totais da folha do 13º. A EFD-Reinf entra na DCTFWeb Geral, não na do 13º (manual, cap. 8.1 e 19).');
    add('seg_emp',F?F.inssEmp:0,'Desconto do segurado (sem abater salário-família; o crédito é lançado à parte pela DCTFWeb).');
    add('seg_ci',F?F.inssSoc+F.inssAut:0,'Pró-labore de sócio e autônomo: pelo texto do manual a descrição do código é "Contribuintes Individuais - 11%". '+NC+': a categoria do eSocial de cada pessoa (ex.: 723, 701) e o limite do teto; o contador confere no S-5011.');
    add('irrf',F?F.irrfEmp+F.irrfSoc+F.irrfAut:0,'Empregado costuma cair em 0561-07 e trabalho sem vínculo (pró-labore, autônomo) em 0588-06 [manual lista os dois]; o sistema compara a SOMA dos dois. '+NC+': qual código o eSocial usa para cada categoria, e o código do IRRF do 13º (o manual traz só 0561-07 para PJ).');
    // 2) Patronal / GILRAT / terceiros: dependem da classificação tributária
    let patEmp=null,patCI=null,gil=null,terc=null,nPat='';
    if(SEM_PATRONAL.includes(ct)){patEmp=patCI=gil=terc=0;nPat='Classificação tributária '+ct+': o eSocial totaliza as bases como "substituída ou isenta" (MOS S-5011, item de totalização); não gera contribuição patronal, GILRAT nem terceiros na DCTFWeb.'+(ct==='01'?' Simples com tributação previdenciária substituída: a parte patronal vai no DAS (LC 123/2006).':'')}
    else if(CALCULA_PATRONAL.includes(ct)){
      const ali=P.aliquotaPatronal!=null?+P.aliquotaPatronal:20;
      if(F&&(F.baseExplicita||ct!=='03')){patEmp=trunca(F.baseEmp,ali);patCI=trunca(F.baseCI,ali);nPat='Patronal = base x '+ali+'% (Lei 8.212, art. 22, I e III), truncado em centavos. A base usada é '+(F.baseExplicita?'a informada (baseCPEmpregados)':'o BRUTO da folha, que é aproximação')+': '+NC+' a base de incidência exata, que vem do S-5011/S-5001 (rubricas com incidência de CP).'}
      else if(F&&ct==='03'){nPat='Classificação 03 (Simples com tributação substituída e não substituída): só a parcela não substituída gera patronal; informe baseCPEmpregados/baseCPCI já proporcionais (MOS S-1200 itens de indSimples e S-5011). Sem isso o valor esperado fica '+NC+'.'}
      if(ct==='02'||ct==='03')nPat+=(nPat?' ':'')+'Simples (02/03): conferir no S-1000 se a empresa está no Anexo IV ou com atividade concomitante; o MOS cita que no Anexo IV há CPP e GILRAT e não há terceiros (item de reclamatória trabalhista, aplicado aqui por analogia: '+NC+' para folha mensal).';
      if(P.rat!=null&&F){if(![1,2,3].includes(+P.rat))return{ok:false,erros:['parametros.rat deve ser 1, 2 ou 3 (Lei 8.212, art. 22, II)']};
        if(P.fap==null||!(+P.fap>0))avisos.push('GILRAT: informe parametros.fap (multiplicador FAP da empresa); sem ele o esperado fica '+NC+'.');
        else{const aj=+P.rat*+P.fap;gil=trunca(F.baseEmp,aj);}}
      if(Array.isArray(P.terceiros)&&F){try{terc=0;P.terceiros.forEach(t=>{if(!normCR(t.cr)||!ehTerceiros(normCR(t.cr)))throw new Error('terceiros: código de receita inválido '+t.cr);terc+=trunca(t.base!=null?cent(t.base):F.baseEmp,+t.aliquota)})}catch(x){return{ok:false,erros:[x.message]}}}
    }else{nPat='Classificação tributária '+ct+': a conferência patronal só está pronta para 01, 02, 03 e 99 (outros regimes, como CPRB da Lei 12.546/2011, entidades isentas e cooperativas, '+NC+'). Use esperadoManual.'}
    const man=P.esperadoManual||{};
    const ap=(id,v,nota,vazio)=>{const m=man[id];if(m!=null){add(id,cent(m),'Esperado informado manualmente pelo contador. '+nota,{manual:true})}else if(v==null){add(id,null,vazio||nota)}else add(id,v,nota)};
    ap('pat_emp',patEmp,nPat,nPat||NC+': sem parâmetros.');
    ap('pat_ci',patCI,nPat?'Mesma base e regra da linha de empregados, aplicada ao pró-labore/autônomos.':'',NC+': sem parâmetros.');
    ap('gilrat',gil,SEM_PATRONAL.includes(ct)?nPat:'GILRAT ajustado = RAT x FAP sobre a remuneração dos empregados (Lei 8.212, art. 22, II; MOS S-5011 itens H1 a H3). RAT 1, 2 ou 3% pelo grau de risco do CNAE preponderante: o contador informa o grau (a tabela do Anexo V do RPS não foi lida).',NC+': informe parametros.rat e parametros.fap. Grau de risco do CNAE e FAP do ano não foram lidos em fonte oficial.');
    ap('terceiros',terc,SEM_PATRONAL.includes(ct)?nPat:'Terceiros: alíquotas por código de terceiros (Tabela 4 do eSocial, não conferida aqui). Informe parametros.terceiros [{cr,aliquota}].',NC+': alíquotas de terceiros e o FPAS da empresa não foram lidos; informe parametros.terceiros ou esperadoManual.terceiros.');
    // 3) EFD-Reinf (só categoria geral)
    if(cat==='geral'){
      add('reinf_inss',RF?RF.inss:0,'Retenção de 11% sobre serviços de cessão de mão de obra (R-2010); o prestador Simples não sofre retenção (FAQ EFD-Reinf 2.3.7). Código 1141-06 (adicional da retenção, atividade especial) '+NC+': campo livre, informe em esperadoManual se existir.');
      add('reinf_ir',RF?RF.ir:0,'IRRF sobre serviços de PJ (R-4020). '+NC+': a natureza do rendimento de cada nota define o código; só 1708-06 foi tratado.');
      add('reinf_csrf',RF?RF.csrf:0,'CSRF (CSLL, COFINS, PIS). '+NC+': se o R-4020 sai em um código único (5952-07) ou em três (5960-07, 5979-07, 5987-07); o sistema compara a soma.');
    }
    // 4) Informado pelo contador
    const infoExtra=[];
    (e.informado||[]).forEach((it,i)=>{
      const cr=normCR(it&&it.cr);if(!cr){erros.push('informado '+(i+1)+': código de receita inválido ('+(it&&it.cr)+')');return}
      let c;try{c=cent(it.valor)}catch(x){erros.push('informado '+(i+1)+': '+x.message);return}
      if(c<0){erros.push('informado '+(i+1)+': valor negativo');return}
      let alvo=L.find(l=>l.crs&&l.crs.includes(cr))||(ehTerceiros(cr)?L.find(l=>l.id==='terceiros'):null);
      if(alvo){alvo.informadoC+=c;alvo.crsInformados.push({cr,valor:reais(c)})}
      else infoExtra.push({cr,c});
    });
    if(erros.length)return{ok:false,erros};
    // créditos
    const cred={salarioFamilia:{esperadoC:F?F.sf:0,informadoC:e.informadoCreditos&&e.informadoCreditos.salarioFamilia!=null?cent(e.informadoCreditos.salarioFamilia):null}};
    // 5) Resultado por linha
    const linhas=L.map(l=>{
      let status,dif=null;const inf=l.informadoC,esp=l.esperadoC;
      if(esp==null){status=inf>0?'sem_referencia':'sem_referencia_vazio'}
      else{dif=inf-esp;status=Math.abs(dif)<=tol?'confere':inf===0?'faltou_informar':esp===0?'informado_a_mais':'divergente'}
      if(esp===0&&inf===0)status='sem_valor';
      return{id:l.id,codigos:l.crs||'famílias 1170 a 1225 (terceiros)',descricao:l.desc,origem:l.origem,evento:l.evento,esperado:esp==null?null:reais(esp),informado:reais(inf),diferenca:dif==null?null:reais(dif),
        status,manual:!!l.manual,codigosInformados:l.crsInformados,nota:l.nota,confirmado:esp!=null}});
    const extras=infoExtra.map(x=>{const o=CODIGOS[x.cr];return{codigo:x.cr,valor:reais(x.c),naTabelaDoManual:!!o,origemNaTabela:o?ORIGEM[o]:null,
      status:'informado_sem_linha',nota:o?'Código existe na tabela do manual ('+ORIGEM[o]+'), mas o sistema não calcula o esperado para ele: conferir à mão ('+NC+').':'Código NÃO consta nas tabelas de eSocial, EFD-Reinf CP e RET lidas (manual jan/2025): conferir se digitou certo ('+NC+').'}});
    extras.forEach(x=>{if(/^(1718|1719|1251|1253|1254)/.test(x.codigo))x.nota='FGTS (1718/1719/1251/1253/1254) só aparece na DCTFWeb de empregador doméstico, segurado especial e MEI. Para PJ geral o FGTS é recolhido no FGTS Digital (MOS: o S-1299 não é necessário para o FGTS).'});
    const divs=linhas.filter(l=>['divergente','faltou_informar','informado_a_mais'].includes(l.status));
    const totEsp=linhas.reduce((s,l)=>s+(l.esperado!=null?Math.round(l.esperado*100):0),0),totInf=linhas.reduce((s,l)=>s+Math.round(l.informado*100),0);
    const semMov=semFolha&&semReinf;
    if(semMov){avisos.push('Mês sem folha e sem retenção na Reinf: o esperado é zero em todas as linhas. A DCTFWeb sem movimento é gerada pelo envio do S-1299 sem movimento (ou pelo MIT) e só é obrigatória nas situações do manual (cap. 4, "sem movimento"); '+NC+' se esta empresa está obrigada neste mês.')}
    if(RF&&e.reinf.linhas&&e.reinf.linhas.some(x=>/abaixo de R\$ ?10/i.test(x.motivo||'')))avisos.push('A apuração da Reinf zerou retenções abaixo de R$ 10,00, mas o FAQ da DCTFWeb (5.20) diz que débito menor que R$ 10,00 PODE ser declarado e entra no DARF unificado. '+NC+' qual tratamento o contador adota.');
    avisos.push('FGTS não faz parte da DCTFWeb de PJ em geral (só doméstico, segurado especial e MEI, manual tabela de códigos). Conferir o FGTS no FGTS Digital.');
    avisos.push('Salário-família e salário-maternidade entram como CRÉDITO na DCTFWeb (manual cap. 4): esperado de salário-família = R$ '+brl(cred.salarioFamilia.esperadoC)+(cred.salarioFamilia.informadoC==null?'; crédito informado: não informado.':'; crédito informado: R$ '+brl(cred.salarioFamilia.informadoC)+(cred.salarioFamilia.informadoC===cred.salarioFamilia.esperadoC?' (confere).':' (DIVERGE).')));
    if(e.categoria==null||cat==='geral')avisos.push('Valor mínimo de DARF é R$ 10,00 (manual cap. de pagamento); débito menor pode ser declarado e pago junto no DARF unificado.');
    const resumo={divergencias:divs.length,semReferencia:linhas.filter(l=>l.status==='sem_referencia'||l.status==='sem_referencia_vazio').length,confere:linhas.filter(l=>l.status==='confere').length,extras:extras.length,
      totalEsperado:reais(totEsp),totalInformado:reais(totInf),semMovimento:semMov};
    const resultado=divs.length||extras.some(x=>!x.naTabelaDoManual)||(cred.salarioFamilia.informadoC!=null&&cred.salarioFamilia.informadoC!==cred.salarioFamilia.esperadoC)?'DIVERGENTE':(resumo.semReferencia?'CONFERE_COM_RESSALVA':'CONFERE');
    return{ok:true,competencia:e.competencia,categoria:cat,classTrib:ct,resultado,linhas,informadoSemLinha:extras,creditos:{salarioFamilia:{esperado:reais(cred.salarioFamilia.esperadoC),informado:cred.salarioFamilia.informadoC==null?null:reais(cred.salarioFamilia.informadoC)}},resumo,avisos,
      aviso:'Conferência local: não transmite nada. Os valores esperados dependem da folha calculada e dos parâmetros; o que a Receita recebeu de fato é o que consta no totalizador do eSocial e na DCTFWeb. '+NC+' vale para qualquer linha marcada sem referência.'};
  }
  const api={conferirDCTFWeb,CODIGOS_DCTFWEB:CODIGOS,normalizaCR:normCR};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')Object.assign(window,api);
})();
