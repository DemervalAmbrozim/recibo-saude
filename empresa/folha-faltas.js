// Faltas por dia com DSR e feriado (29/11/2026, pedido do contador o contador consultor na reunião). Regras confirmadas por ele: a semana vai de segunda a domingo;
// com falta injustificada perde-se o descanso (DSR) daquela semana e também o feriado dela (Lei 605/1949, art. 6º); falta justificada é outra rubrica
// e não desconta; divisor 30 (salário ÷ 30 por dia). Datas em AAAA-MM-DD, sem fuso.
function ftData(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;const d=new Date(s+'T00:00:00Z');return isNaN(d)||d.toISOString().slice(0,10)!==s?null:d}
function ftSoma(d,n){return new Date(d.getTime()+n*864e5)}
function ftIso(d){return d.toISOString().slice(0,10)}
function ftSegunda(d){return ftSoma(d,-((d.getUTCDay()+6)%7))}
function calcFaltas({salario,tipo='injustificada',dias=[],feriados=[]}={}){
  const erros=[],S=+salario,c=v=>Math.round(v*100)/100;
  if(!(S>0))erros.push('Informe o salário.');
  if(!dias.length)erros.push('Informe pelo menos um dia de falta.');
  if([...dias,...feriados].some(x=>!ftData(x)))erros.push('Há uma data inválida.');
  if(new Set(dias).size!==dias.length)erros.push('O mesmo dia foi informado duas vezes.');
  if(erros.length)return {ok:false,erros};
  const fer=[...new Set(feriados)].sort(),lista=[...dias].sort();
  if(tipo==='justificada')return {ok:true,tipo,faltas:lista.length,semanas:[],dsr:0,feriadosPerdidos:0,valorDia:c(S/30),linhas:[{codigo:'justificada',nome:'Falta justificada (licença)',qtd:lista.length,valor:0}],total:0};
  for(const x of lista){if(ftData(x).getUTCDay()===0)erros.push(ftBR(x)+' é domingo, dia de descanso: confira a data.');if(fer.includes(x))erros.push(ftBR(x)+' é feriado: não conta como falta.')}
  if(erros.length)return {ok:false,erros};
  const sem=new Map();for(const x of lista){const k=ftIso(ftSegunda(ftData(x)));if(!sem.has(k))sem.set(k,[]);sem.get(k).push(x)}
  const semanas=[...sem].map(([ini,fs])=>{const fim=ftIso(ftSoma(ftData(ini),6));return {ini,fim,faltas:fs,feriados:fer.filter(f=>f>=ini&&f<=fim&&ftData(f).getUTCDay()!==0)}});
  const dsr=semanas.length,nf=semanas.reduce((a,s)=>a+s.feriados.length,0),vd=S/30;
  const linhas=[{codigo:'falta',nome:'Falta injustificada',qtd:lista.length,valor:c(vd*lista.length)},{codigo:'dsr',nome:'DSR perdido',qtd:dsr,valor:c(vd*dsr)}];
  if(nf)linhas.push({codigo:'feriado',nome:'Feriado perdido',qtd:nf,valor:c(vd*nf)});
  return {ok:true,tipo,faltas:lista.length,semanas,dsr,feriadosPerdidos:nf,valorDia:c(vd),linhas,total:c(linhas.reduce((a,l)=>a+l.valor,0))};
}
function ftBR(s){return s.split('-').reverse().join('/')}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);if(!$('ft-calc'))return;
  const L={dia:[],fer:[]},moeda=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const desenha=k=>{$('ft-'+k+'-lista').innerHTML=L[k].length?L[k].map(d=>`<button type="button" data-k="${k}" data-d="${d}" aria-label="Tirar ${ftBR(d)}">${ftBR(d)} ✕</button>`).join(' '):'<span class="sub">nenhum</span>'};
  for(const k of ['dia','fer']){$('ft-'+k+'-add').onclick=()=>{const v=$('ft-'+k).value;if(!v){$('ft-out').textContent='Escolha a data antes de adicionar.';$('ft-'+k).focus();return}if(L[k].includes(v)){$('ft-out').textContent='Essa data já está na lista.';return}L[k].push(v);L[k].sort();desenha(k);$('ft-'+k).value='';$('ft-out').innerHTML=''};
    $('ft-'+k+'-lista').onclick=e=>{const d=e.target.dataset.d;if(d){L[k]=L[k].filter(x=>x!==d);desenha(k);$('ft-out').innerHTML=''}};desenha(k)}
  $('ft-calc').onclick=()=>{const r=calcFaltas({salario:String($('ft-sal').value).replace(/\./g,'').replace(',','.'),tipo:$('ft-tipo').value,dias:L.dia,feriados:L.fer});
    $('ft-out').innerHTML=!r.ok?`<p><b>${r.erros.join('<br>')}</b></p>`:`<div class="tbl"><table><tr><th>Rubrica</th><th>Quantidade</th><th>Desconto</th></tr>${r.linhas.map(l=>`<tr><td>${l.nome}</td><td>${l.qtd}</td><td>${moeda(l.valor)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td></td><td><b>${moeda(r.total)}</b></td></tr></table></div>`
      +(r.tipo==='justificada'?'<p class="sub">Falta justificada não desconta nada.</p>':`<p class="sub">Valor do dia: salário ÷ 30 = ${moeda(r.valorDia)}.<br>${r.semanas.map(s=>`Semana de ${ftBR(s.ini)} a ${ftBR(s.fim)}: falta em ${s.faltas.map(ftBR).join(', ')}; perde 1 DSR${s.feriados.length?' e o feriado de '+s.feriados.map(ftBR).join(', '):''}.`).join('<br>')}</p>`)};
});
if(typeof module!=='undefined')module.exports={calcFaltas};
