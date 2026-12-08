// Escalas e plantões (29/11/2026, pedido do contador na reunião: "podemos ter todos"). Cálculo de CONFERÊNCIA do bruto do mês, por escala e tipo de vínculo.
// Padrões pela CLT (art. 59-A: no 12x36 a remuneração mensal já inclui DSR, feriados e prorrogação noturna; art. 73: noturno 22h-5h, 20%, hora de 52min30s;
// art. 452-A §6: intermitente recebe férias + 1/3 e 13º proporcionais; Lei 605/49: feriado trabalhado em dobro se não houver folga). A CONVENÇÃO COLETIVA pode mudar
// tudo isso: por isso divisor, adicional, hora reduzida, feriado e perda do DSR são campos ajustáveis. INSS, IRRF e FGTS não entram aqui.
const EC_ESCALAS={'12x36':{nome:'12x36',horas:12,intervalo:1,prorroga:false,feriadoDobro:false,perdeDsr:false,dsrVariavel:false},
  '6x1':{nome:'6x1',horas:8.3333,intervalo:1,prorroga:true,feriadoDobro:true,perdeDsr:true,dsrVariavel:true},
  '5x2':{nome:'5x2',horas:9.8,intervalo:1,prorroga:true,feriadoDobro:true,perdeDsr:true,dsrVariavel:true},
  '24x72':{nome:'24x72',horas:24,intervalo:1,prorroga:true,feriadoDobro:true,perdeDsr:false,dsrVariavel:true},
  'avulso':{nome:'Plantão avulso',horas:12,intervalo:1,prorroga:true,feriadoDobro:true,perdeDsr:false,dsrVariavel:true}};
const EC_VINCULOS={mensalista:'CLT mensalista',horista:'CLT horista',plantao:'CLT por plantão',intermitente:'Intermitente (por hora)',pj:'PJ (por plantão)'};
function ecData(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;const d=new Date(s+'T00:00:00Z');return isNaN(d)||d.toISOString().slice(0,10)!==s?null:d}
const ecIso=d=>d.toISOString().slice(0,10),ecSoma=(d,n)=>new Date(d.getTime()+n*864e5),ecC=v=>Math.round((v+Number.EPSILON)*100)/100;
// dias do mês em que há plantão, conforme a escala
function ecDias({escala,mes,inicio,folga=0,datas=[]}){
  const ini=ecData(mes+'-01');if(!ini)return [];const out=[];
  for(let d=ini;ecIso(d).slice(0,7)===mes;d=ecSoma(d,1)){const x=ecIso(d),sem=d.getUTCDay();
    if(escala==='avulso'){if(datas.includes(x))out.push(x)}
    else if(escala==='6x1'){if(sem!==+folga)out.push(x)}
    else if(escala==='5x2'){if(sem!==0&&sem!==6)out.push(x)}
    else{const i=ecData(inicio);if(!i)return [];const passo=escala==='12x36'?2:4,n=Math.round((d-i)/864e5);if(((n%passo)+passo)%passo===0&&n>=0)out.push(x)}}
  return out}
// horas de relógio dentro de 22h-5h; com prorrogação, quem cumpre a noite inteira segue com o adicional depois das 5h
function ecNoite(entrada,horas,prorroga){const [h,m]=entrada.split(':').map(Number),a=h*60+m,b=a+Math.round(horas*60);let t=0;
  for(let k=-1;k<=2;k++){const ni=k*1440+1320,nf=ni+420,o=Math.max(0,Math.min(b,nf)-Math.max(a,ni));t+=o;if(prorroga&&a<=ni&&b>nf)t+=Math.min(b,ni+1440)-nf}
  return t/60}
function calcEscala(p={}){
  const e=EC_ESCALAS[p.escala],v=p.vinculo,erros=[];
  if(!e)erros.push('Escolha a escala.');if(!EC_VINCULOS[v])erros.push('Escolha o vínculo.');
  if(!/^\d{4}-\d{2}$/.test(p.mes||''))erros.push('Informe o mês.');
  const valor=+p.valor;if(!(valor>0))erros.push('Informe o valor.');
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.entrada||''))erros.push('Informe a hora de entrada.');
  if(e&&(p.escala==='12x36'||p.escala==='24x72')&&!ecData(p.inicio))erros.push('Informe a data do primeiro plantão.');
  if(erros.length)return {ok:false,erros};
  const horas=+(p.horas||e.horas),intervalo=+(p.intervalo??e.intervalo),pagas=horas-intervalo;if(!(pagas>0))return {ok:false,erros:['Horas do plantão menores que o intervalo.']};
  const divisor=+(p.divisor||220),pct=+(p.adicional??20)/100,reduzida=p.horaReduzida!==false,prorroga=p.prorroga??e.prorroga,dobro=p.feriadoDobro??e.feriadoDobro,perde=p.perdeDsr??e.perdeDsr,dsrVar=p.dsrVariavel??e.dsrVariavel;
  const feriados=(p.feriados||[]).filter(ecData),faltas=(p.faltas||[]).filter(ecData);
  const previstos=ecDias(p);if(!previstos.length)return {ok:false,erros:['Nenhum plantão neste mês. Confira o mês e as datas.']};
  const fora=faltas.filter(f=>!previstos.includes(f));if(fora.length)return {ok:false,erros:['Falta em dia sem plantão: '+fora.map(f=>f.split('-').reverse().join('/')).join(', ')]};
  const feitos=previstos.filter(d=>!faltas.includes(d));
  const noiteRel=Math.max(0,ecNoite(p.entrada,horas,prorroga)-(p.intervaloNoite?intervalo:0)),noitePg=noiteRel*(reduzida?60/52.5:1);
  const horasFeitas=pagas*feitos.length,noiteTotal=noitePg*feitos.length,noturnoRel=noiteRel*feitos.length;
  const porPlantao=v==='plantao'||v==='pj',vh=v==='mensalista'?valor/divisor:porPlantao?valor/pagas:valor;
  const ano=+p.mes.slice(0,4),m=+p.mes.slice(5,7),nd=new Date(Date.UTC(ano,m,0)).getUTCDate();let descanso=0;
  for(let i=1;i<=nd;i++){const x=p.mes+'-'+String(i).padStart(2,'0');if(ecData(x).getUTCDay()===0||feriados.includes(x))descanso++}
  const uteis=nd-descanso,linhas=[],avisos=[],L=(nome,qtd,val)=>{if(ecC(val)!==0)linhas.push({nome,qtd,valor:ecC(val)})};
  const nFer=feitos.filter(d=>feriados.includes(d)).length,h2=n=>String(ecC(n)).replace('.',',');
  if(v==='pj'){L('Plantões prestados (nota fiscal)',feitos.length+' plantões',valor*feitos.length);
    avisos.push('PJ não é folha: pagamento contra nota fiscal, sem adicionais da CLT. Escala fixa, ordens e pessoalidade podem caracterizar vínculo de emprego: confirmar o contrato com o contador e o advogado.')}
  else{
    if(v==='mensalista')L('Salário mensal','mês',valor);
    else if(porPlantao)L('Plantões trabalhados',feitos.length+' plantões',valor*feitos.length);
    else L('Horas trabalhadas',h2(horasFeitas)+' h',valor*horasFeitas);
    const adic=noiteTotal*vh*pct;L('Adicional noturno ('+h2(pct*100)+'%)',h2(noiteTotal)+' h noturnas',adic);
    let ficta=0;if(v!=='mensalista'&&reduzida){ficta=(noiteTotal-noturnoRel)*vh;L('Hora noturna reduzida',h2(noiteTotal-noturnoRel)+' h',ficta)}
    const fer=dobro?nFer*pagas*vh:0;L('Feriado trabalhado (adicional de 100%)',nFer+' plantão(ões)',fer);
    let dsr=0;if(uteis>0){if(v!=='mensalista'){const base=(porPlantao?valor*feitos.length:valor*horasFeitas)+adic+ficta+fer;dsr=base/uteis*descanso;L('DSR (descanso remunerado)',descanso+' dias de descanso',dsr)}
      else if(dsrVar&&adic+fer>0)L('DSR sobre adicionais',descanso+' dias de descanso',(adic+fer)/uteis*descanso)}
    const semanas=new Set(faltas.map(f=>{const d=ecData(f);return ecIso(ecSoma(d,-((d.getUTCDay()+6)%7)))})).size;
    if(faltas.length&&v==='mensalista'){
      if(p.escala==='6x1'||p.escala==='5x2')L('Faltas (salário ÷ 30)',faltas.length+' dia(s)',-valor/30*faltas.length);
      else L('Faltas (horas do plantão)',h2(pagas*faltas.length)+' h',-vh*pagas*faltas.length);
      if(perde)L('DSR perdido',semanas+' semana(s)',-valor/30*semanas)}
    else if(faltas.length&&perde&&descanso>0)L('DSR perdido',semanas+' semana(s)',-dsr/descanso*semanas);
    if(v==='intermitente'){const b=linhas.reduce((a,l)=>a+l.valor,0);L('Férias proporcionais','1/12',b/12);L('1/3 das férias','1/3',b/36);L('13º proporcional','1/12',b/12);
      avisos.push('Intermitente: férias com 1/3 e 13º proporcionais pagos ao fim do período (CLT art. 452-A, §6). Exige contrato escrito e convocação com antecedência.')}
  }
  if(p.escala==='12x36')avisos.push('12x36 exige acordo individual escrito ou norma coletiva. A CLT (art. 59-A) já inclui na remuneração o DSR, os feriados e a prorrogação noturna: se a convenção mandar pagar à parte, ajuste os campos.');
  if(p.escala==='24x72')avisos.push('24x72 não está prevista na CLT: só com acordo ou convenção coletiva. Conferir intervalo, horas extras e descanso.');
  if(v!=='pj')avisos.push('Conferir na convenção coletiva: divisor, adicional noturno, feriado, DSR e hora extra gerada pela hora reduzida. INSS, IRRF e FGTS entram na folha.');
  return {ok:true,previstos,feitos,horasPagas:ecC(horasFeitas),noturnasRelogio:ecC(noturnoRel),noturnasPagas:ecC(noiteTotal),valorHora:Math.round(vh*10000)/10000,uteis,descanso,linhas,total:ecC(linhas.reduce((a,l)=>a+l.valor,0)),avisos};
}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);if(!$('ec-calc'))return;
  const moeda=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),num=s=>String(s).trim()===''?undefined:Number(String(s).replace(/\./g,'').replace(',','.'));
  const datas=(s,mes)=>String(s).split(/[,; ]+/).filter(Boolean).map(x=>{const m=x.match(/^(\d{1,2})(?:\/(\d{1,2}))?(?:\/(\d{4}))?$/);if(!m)return x;const [a,b]=mes.split('-');return `${m[3]||a}-${String(m[2]||b).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`});
  const padrao=()=>{const e=EC_ESCALAS[$('ec-escala').value],k=$('ec-escala').value;$('ec-horas').value=String(e.horas).replace('.',',');$('ec-int').value=String(e.intervalo);
    for(const [i,c] of [['ec-pro','prorroga'],['ec-dob','feriadoDobro'],['ec-perde','perdeDsr'],['ec-dsrv','dsrVariavel']])$(i).checked=e[c];
    $('ec-inicio-box').hidden=!(k==='12x36'||k==='24x72');$('ec-folga-box').hidden=k!=='6x1';$('ec-datas-box').hidden=k!=='avulso';$('ec-out').innerHTML=''};
  const rotulo=()=>{const v=$('ec-vinc').value;$('ec-valor-r').textContent=v==='mensalista'?'Salário mensal (R$)':v==='horista'||v==='intermitente'?'Valor da hora (R$)':'Valor do plantão (R$)';$('ec-div-box').hidden=v!=='mensalista';$('ec-out').innerHTML=''};
  $('ec-escala').onchange=padrao;$('ec-vinc').onchange=rotulo;padrao();rotulo();
  $('ec-calc').onclick=()=>{const mes=$('ec-mes').value;const r=calcEscala({escala:$('ec-escala').value,vinculo:$('ec-vinc').value,mes,valor:num($('ec-valor').value),inicio:$('ec-inicio').value,folga:$('ec-folga').value,
      datas:datas($('ec-datas').value,mes),entrada:$('ec-entrada').value,horas:num($('ec-horas').value),intervalo:num($('ec-int').value),intervaloNoite:$('ec-intn').checked,divisor:num($('ec-div').value),adicional:num($('ec-adic').value),
      horaReduzida:$('ec-red').checked,prorroga:$('ec-pro').checked,feriadoDobro:$('ec-dob').checked,perdeDsr:$('ec-perde').checked,dsrVariavel:$('ec-dsrv').checked,feriados:datas($('ec-fer').value,mes),faltas:datas($('ec-faltas').value,mes)});
    $('ec-out').innerHTML=!r.ok?`<p><b>${r.erros.join('<br>')}</b></p>`:`<p>${r.feitos.length} de ${r.previstos.length} plantões · ${String(r.horasPagas).replace('.',',')} h pagas · ${String(r.noturnasPagas).replace('.',',')} h noturnas${$('ec-vinc').value==='pj'?'':' · valor da hora '+moeda(r.valorHora)}</p>
      <p class="sub">Plantões: ${r.previstos.map(d=>(r.feitos.includes(d)?'':'falta ')+d.slice(8)).join(', ')}</p><div class="tbl"><table><tr><th>Rubrica</th><th>Quantidade</th><th>Valor</th></tr>${r.linhas.map(l=>`<tr><td>${l.nome}</td><td>${l.qtd}</td><td>${moeda(l.valor)}</td></tr>`).join('')}<tr><td><b>Total bruto</b></td><td></td><td><b>${moeda(r.total)}</b></td></tr></table></div><ul>${r.avisos.map(a=>`<li class="sub">${a}</li>`).join('')}</ul>`};
});
if(typeof module!=='undefined')module.exports={calcEscala,ecDias,ecNoite,EC_ESCALAS};
