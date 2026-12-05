// Aba "Recorrentes" do livro (migração 142, 04/12/2026): lançamentos que se repetem (aluguel, mensalidade, honorário, provisão).
// Três modos: lança sozinho na data (agendado), avisa e espera a confirmação (lembrete) ou só quando o contador usar (manual).
// A tela só junta dados e chama o banco: quem lança é o mesmo pj_lancar do lançamento manual (livro imutável, mês fechado recusa). Mês fechado: nada é lançado e a ocorrência fica avisada.
(function(){
'use strict';
if(!window.LivroApi||!window.criaRecorrentesDB)return;
var A=window.LivroApi,L=function(){return A.ctx()};
var CALC=window.RecorrentesCalc,pad=function(n){return String(n).padStart(2,'0')};
var BR=function(d){return d?String(d).slice(0,10).split('-').reverse().join('/'):'—'},MES=function(d){return d?String(d).slice(5,7)+'/'+String(d).slice(0,4):'—'};
function soma(partidas,campo){var t=0;(partidas||[]).forEach(function(p){t+=+p[campo]||0});return Math.round(t*100)/100}
A.registra('recorrentes','Recorrentes',async function(){
  var c=L(),$=c.$,esc=c.esc,R=c.R,hj=c.hoje(),D=window.criaRecorrentesDB(c.sb,{traduz:window.traduzErroPj}),
  ms=await c.tenta(function(){return D.modelos(c.EMP)},[]),pend=await c.tenta(function(){return D.pendentes(c.EMP,hj)},[]),
  oc=await c.tenta(function(){return D.ocorrencias(c.EMP)},[]),fer=(await c.tenta(function(){return D.feriados()},[])).map(function(f){return String(f.data).slice(0,10)}),
  a=+hj.slice(0,4),m0=+hj.slice(5,7),de=hj.slice(0,7),ate=(a+2)+'-'+pad(m0),
  lanc=await c.tenta(function(){return c.DB.lancamentos(c.EMP,(a-1)+'-'+pad(m0)+'-01',hj)},[]);
  lanc=lanc.filter(function(l){return l.origem!=='estorno'&&!l.estorna_id&&(l.pj_partida||[]).length>=2}).reverse();
  var porModelo={};oc.forEach(function(o){(porModelo[o.recorrente_id]=porModelo[o.recorrente_id]||[]).push(o)});
  var nomeDe={};ms.forEach(function(x){nomeDe[x.id]=x.nome});
  function proximas(x){if(x.status!=='ativo'||x.modo==='manual')return '—';
    var fei=fer.length?fer:null,lista=CALC.calculaOcorrencias(x,de,ate,fei).filter(function(o){return o.data>=hj}).slice(0,3);
    return lista.length?lista.map(function(o){return BR(o.data)}).join(', '):'nenhuma'}
  function fim(x){return x.fim_data?'até '+BR(x.fim_data):x.fim_ocorrencias?x.fim_ocorrencias+' vez(es)':'sem fim'}
  function acoes(x){var h='';
    if(x.status==='ativo'){h+='<button class="bt" data-pa="'+esc(x.id)+'">Pausar</button> ';if(x.modo==='manual')h+='<button class="bt pri" data-us="'+esc(x.id)+'">Usar agora</button> '}
    if(x.status==='pausado')h+='<button class="bt" data-re="'+esc(x.id)+'">Ativar de novo</button> ';
    if(x.status!=='encerrado')h+='<button class="bt" data-en="'+esc(x.id)+'">Encerrar</button> ';
    return h+'<button class="bt" data-ve="'+esc(x.id)+'">Ver ocorrências</button>'}
  function pendHtml(p){return '<tr><td>'+esc(p.nome)+'</td><td>'+esc(MES(p.competencia))+'</td><td>'+esc(BR(p.data_prevista))+(p.atrasada?' <span style="color:var(--bad,#a00)">(atrasada)</span>':'')+'</td><td>'+esc(CALC.SITUACAO_OC[p.status]||p.status)+(p.motivo&&p.status!=='lembrete'?'<br><span class="sub">'+esc(p.motivo)+'</span>':'')+'</td>'
    +'<td><button class="bt pri" data-co="'+esc(p.ocorrencia_id)+'">Confirmar e lançar</button> <button class="bt" data-pu="'+esc(p.ocorrencia_id)+'">Pular</button></td></tr>'}
  var optL=lanc.map(function(l){return '<option value="'+esc(l.id)+'">'+esc(l.exercicio+'/'+l.numero+' · '+BR(l.data)+' · '+l.historico+' · '+R(soma(l.pj_partida,'debito')))+'</option>'}).join('');
  $('tela').innerHTML='<h2>Lançamentos recorrentes</h2><p class="sub">Aluguel, mensalidade, honorário, provisão: o que se repete vira um modelo. <b>Lança sozinho</b> na data, <b>avisa e espera você</b> (bom para conta de luz, que muda) ou fica <b>guardado</b> para você usar. Tudo sai pelo mesmo caminho do lançamento manual e aparece no livro como origem "recorrente". Mês fechado: nada é lançado e você é avisado.</p>'
   +'<h3>Esperando você</h3>'+(pend.length?'<div class="tw"><table><thead><tr><th>Modelo</th><th>Mês</th><th>Data</th><th>Situação</th><th></th></tr></thead><tbody>'+pend.map(pendHtml).join('')+'</tbody></table></div>'
     +'<div class="grid"><label>Valor desta vez, se mudou (R$)<input id="rc-v" inputmode="numeric" placeholder="deixe vazio para usar o valor do modelo"></label><label>Data do lançamento (se for outra)<input type="date" id="rc-d"></label><label>Motivo para pular (mínimo 10 letras)<input id="rc-m" maxlength="200"></label></div>'
     :'<p class="msg">Nada esperando você agora.</p>')
   +'<h3 style="margin-top:14px">Gerar o mês</h3><p class="sub">Roda os modelos do mês escolhido: os que lançam sozinho entram se a data já chegou; os lembretes aparecem acima. Pode rodar de novo à vontade: nada duplica.</p>'
   +'<div class="grid"><label>Mês<input type="month" id="rc-mes" value="'+esc(hj.slice(0,7))+'"></label></div><p style="margin:8px 0"><button class="bt pri" id="rc-g">Gerar este mês</button></p>'
   +'<h3 style="margin-top:14px">Criar a partir de um lançamento que já existe</h3>'+(optL?'<div class="grid"><label>Lançamento<select id="rc-l">'+optL+'</select></label><label>Nome do modelo<input id="rc-n" maxlength="80" placeholder="Ex.: Aluguel da sala"></label>'
     +'<label>Repete<select id="rc-p"><option value="mensal">Todo mês</option><option value="trimestral">A cada 3 meses</option><option value="anual">Uma vez por ano</option></select></label><label>Dia do mês (1 a 31)<input id="rc-dia" inputmode="numeric" maxlength="2" value="5"></label>'
     +'<label><input type="checkbox" id="rc-u"> Se cair em fim de semana ou feriado, usar dia útil</label><label>Começa em<input type="date" id="rc-i" value="'+esc(hj)+'"></label>'
     +'<label>Termina<select id="rc-f"><option value="nunca">Nunca</option><option value="data">Numa data</option><option value="vezes">Depois de N vezes</option></select></label><label>Data final ou número de vezes<input id="rc-fv" maxlength="10" placeholder="AAAA-MM-DD ou número"></label>'
     +'<label>Modo<select id="rc-modo"><option value="lembrete">Avisar e esperar eu confirmar</option><option value="agendado">Lançar sozinho na data</option><option value="manual">Só guardar: eu uso quando quiser</option></select></label><label>Avisar com quantos dias de antecedência (0 a 30)<input id="rc-a" inputmode="numeric" maxlength="2" value="3"></label></div><p style="margin:8px 0"><button class="bt pri" id="rc-c">Criar o modelo</button></p><p class="sub">Para mudar um modelo depois, encerre e crie outro: o que já foi lançado não muda.</p>'
     :'<p class="sub">Nenhum lançamento dos últimos 12 meses para usar de modelo. Faça o lançamento na aba Lançar e volte aqui.</p>')
   +'<h3 style="margin-top:14px">Modelos</h3>'+c.tabela(['Modelo','Repete','Dia','Modo','Fim','Próximas datas','Situação',''],ms.map(function(x){return [esc(x.nome)+'<br><span class="sub">'+esc(R(soma(x.partidas,'d')))+' · '+esc(x.historico)+'</span>',esc(CALC.PERIODOS[x.periodicidade]),esc(x.dia)+(x.dia_util?' (dia útil)':''),esc(CALC.MODOS[x.modo]),esc(fim(x)),esc(proximas(x)),esc(x.status==='ativo'?'ativo':x.status==='pausado'?'pausado':'encerrado'),acoes(x)]}))
   +'<div id="rc-det"></div>';
  if(window.Mascaras)window.Mascaras.liga($('tela'));
  var go=function(id,f){var e=$(id);if(e)e.onclick=function(){c.ok(f)}};
  function valorNovo(m){var v=$('rc-v')&&$('rc-v').value.trim()?c.N('rc-v'):0;if(!v)return null;
    var ps=(m||[]);if(ps.length!==2)throw c.avisoTela('Para mudar o valor com mais de duas partidas, confirme com o valor do modelo e ajuste depois.');
    return ps.map(function(p){return p.d>0?{conta:p.conta,d:v}:{conta:p.conta,c:v}})}
  go('rc-g',async function(){var r=await D.gerar(c.EMP,$('rc-mes').value,hj);c.aviso('Pronto: '+r.geradas+' lançada(s) sozinha(s), '+r.lembretes+' aviso(s), '+r.mes_fechado+' em mês fechado, '+r.falhas+' que não saiu(ram)'+(r.aguardando?' e '+r.aguardando+' esperando a data.':'.'));c.desenha()});
  go('rc-c',async function(){var f=$('rc-f').value,fv=$('rc-fv').value.trim(),lid=$('rc-l').value;
    if(f==='data'&&!/^\d{4}-\d{2}-\d{2}$/.test(fv))throw c.avisoTela('Escreva a data final assim: AAAA-MM-DD.');
    if(f==='vezes'&&!(+fv>=1))throw c.avisoTela('Escreva quantas vezes (um número).');
    await D.criarDeLancamento(c.EMP,lid,{nome:$('rc-n').value,periodicidade:$('rc-p').value,dia:$('rc-dia').value,diaUtil:$('rc-u').checked,inicio:$('rc-i').value,fimData:f==='data'?fv:null,fimOcorrencias:f==='vezes'?fv:null,antecedencia:$('rc-a').value,modo:$('rc-modo').value});
    c.aviso('Modelo criado.');c.desenha()});
  var each=function(sel,f){Array.prototype.forEach.call($('tela').querySelectorAll(sel),f)};
  each('button[data-pa]',function(b){b.onclick=function(){c.ok(async function(){await D.pausar(c.EMP,b.getAttribute('data-pa'));c.aviso('Modelo pausado: não gera até você ativar de novo.');c.desenha()})}});
  each('button[data-re]',function(b){b.onclick=function(){c.ok(async function(){await D.retomar(c.EMP,b.getAttribute('data-re'));c.aviso('Modelo ativo de novo.');c.desenha()})}});
  each('button[data-en]',function(b){b.onclick=function(){c.ok(async function(){var m=$('rc-m')&&$('rc-m').value||window.prompt('Por que encerrar? (mínimo 10 letras)')||'';await D.encerrar(c.EMP,b.getAttribute('data-en'),m);c.aviso('Modelo encerrado.');c.desenha()})}});
  each('button[data-us]',function(b){b.onclick=function(){c.ok(async function(){var id=b.getAttribute('data-us'),dt=window.prompt('Data do lançamento (AAAA-MM-DD)',hj)||'';var l=await D.usarManual(c.EMP,id,dt,null);c.aviso('Lançado no livro (lançamento '+l+').');c.desenha()})}});
  each('button[data-co]',function(b){b.onclick=function(){c.ok(async function(){var id=b.getAttribute('data-co'),p=pend.filter(function(y){return y.ocorrencia_id===id})[0],x=ms.filter(function(y){return y.id===p.recorrente_id})[0],
    l=await D.confirmar(c.EMP,id,$('rc-d')&&$('rc-d').value||null,valorNovo(x&&x.partidas));c.aviso('Lançado no livro (lançamento '+l+').');c.desenha()})}});
  each('button[data-pu]',function(b){b.onclick=function(){c.ok(async function(){await D.pular(c.EMP,b.getAttribute('data-pu'),$('rc-m')?$('rc-m').value:'');c.aviso('Ocorrência pulada.');c.desenha()})}});
  each('button[data-ve]',function(b){b.onclick=function(){var id=b.getAttribute('data-ve'),l=porModelo[id]||[];
    $('rc-det').innerHTML='<h3 style="margin-top:14px">Ocorrências de '+esc(nomeDe[id])+'</h3>'+c.tabela(['Mês','Data','Situação','Lançamento','Observação'],l.map(function(o){return [esc(MES(o.competencia)),esc(BR(o.data_prevista)),esc(CALC.SITUACAO_OC[o.status]||o.status),o.lancamento_id?esc(o.lancamento_id):'—',esc(o.motivo||'')]}))}});
});
})();
