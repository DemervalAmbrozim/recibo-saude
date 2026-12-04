// Tela da folha do empregado doméstico (04/12/2026). Usa folha-domestica.js; nada sai do aparelho.
(function(){
'use strict';
const $=i=>document.getElementById(i),R=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),BR=d=>String(d||'').split('-').reverse().join('/');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=t=>{const s=String(t==null?'':t).replace(/R\$|\s/g,'');if(!s)return 0;return Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s)};
const hoje=new Date();$('d-comp').value=hoje.getFullYear()+'-'+String(hoje.getMonth()+1).padStart(2,'0');
const p13=prazos13Domestica(hoje.getFullYear());
$('d-13').innerHTML='1ª parcela (50% do salário) entre fevereiro e <b>'+BR(p13.primeira.ate)+'</b>; 2ª parcela até <b>'+BR(p13.segunda.ate)+'</b>. O INSS do 13º vai no DAE do "Décimo Terceiro". '+esc(p13.aviso);
function linhas(L){return L.map(x=>'<tr><td>'+esc(x.cod||'')+'</td><td>'+esc(x.desc)+'</td><td>'+esc(x.ref||'')+'</td><td class="n">'+R(x.valor)+'</td></tr>').join('')}
function calcula(){
  const out=$('d-out');
  try{
    const comp=$('d-comp').value,ano=+comp.slice(0,4);if(!comp||!ano)throw new Error('Escolha a competência.');
    const emp={salario:num($('d-sal').value),dependentes:Math.max(0,Math.floor(num($('d-dep').value))),vtCusto:num($('d-vt').value)};
    const mov={heNormais:num($('d-he').value),horasNoturnas:num($('d-hn').value),faltasDias:num($('d-fal').value)};
    const r=calculaDomestica(emp,mov,ano,comp);
    if(!r.ok){out.innerHTML='<div class="erro"><b>Não foi possível calcular:</b><ul>'+(r.erros||[]).map(e=>'<li>'+esc(e).replace(/\((\d{3,6}(?:\.\d+)?)\)/,(m,v)=>'('+R(+v)+')')+'</li>').join('')+'</ul></div>';return}
    const f=r.folha,nome=$('d-nome').value.trim();
    out.innerHTML='<div class="card"><h2 style="margin-top:0">Recibo'+(nome?' de '+esc(nome):'')+' · '+esc(comp.slice(5)+'/'+comp.slice(0,4))+'</h2>'
      +'<table><thead><tr><th>Cód.</th><th>Descrição</th><th>Ref.</th><th class="n">Valor</th></tr></thead><tbody>'+linhas(f.proventos)+'<tr class="tot"><td colspan="3">Total de proventos</td><td class="n">'+R(f.totalProventos)+'</td></tr>'+linhas(f.descontos)+'<tr class="tot"><td colspan="3">Total de descontos</td><td class="n">'+R(f.totalDescontos)+'</td></tr><tr class="tot"><td colspan="3">Líquido a receber</td><td class="n">'+R(r.liquidoDoEmpregado)+'</td></tr></tbody></table></div>'
      +'<div class="card"><h2 style="margin-top:0">DAE do mês (o que o empregador paga)</h2><table><tbody>'+r.dae.composicao.map(x=>'<tr><td>'+esc(x[0])+'</td><td class="n">'+R(x[1])+'</td></tr>').join('')+'<tr class="tot"><td>Total do DAE</td><td class="n">'+R(r.dae.total)+'</td></tr></tbody></table>'
      +'<p><b>Vencimento: '+BR(r.dae.vencimento)+'</b> (dia 7 do mês seguinte; se não houver expediente bancário, antecipa para o dia útil anterior). Custo total do empregador no mês: <b>'+R(r.custoDoEmpregador)+'</b> (remuneração + encargos do empregador).</p>'
      +'<p class="nao-imprime"><button type="button" id="d-print">Imprimir</button></p></div>'
      +r.avisos.concat(f.aviso?[f.aviso]:[]).map(a=>'<div class="aviso">'+esc(a)+'</div>').join('');
    const b=$('d-print');if(b)b.onclick=()=>window.print();
  }catch(e){out.innerHTML='<div class="erro">'+esc(e.message)+'</div>'}}
$('d-calc').onclick=calcula;
function rescisao(){const out=$('r-out');try{const ap=avisoPrevioDomestica(num($('r-anos').value)),d=daeRescisorioDomestica($('r-mot').value);
  out.innerHTML='<table><tbody><tr><td>Aviso prévio</td><td class="n"><b>'+ap.dias+' dias</b></td></tr></tbody></table><p class="sub">30 dias mais 3 por ano completo de serviço, no máximo 90. '+esc(ap.fonte)+'</p>'
   +'<p><b>FGTS na rescisão (motivo '+esc(d.motivo)+'):</b> '+esc(d.texto)+'</p><p class="sub">'+esc(d.fonte)+'</p>'
   +'<div class="aviso">Depois do desligamento: imprimir o termo de rescisão, emitir e pagar o DAE rescisório do FGTS (quando houver) e fechar as folhas do mês. Tudo isso é feito no portal do eSocial Doméstico; esta tela é só um guia.</div>'}catch(e){out.innerHTML='<div class="erro">'+esc(e.message)+'</div>'}}
$('r-calc').onclick=rescisao;
})();
