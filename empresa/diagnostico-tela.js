// Aba 12: espelho da situação fiscal e orçamento por item. Preços ficam só neste navegador; nenhum vem preenchido.
(function(){
  var Q=function(i){return document.getElementById(i)};if(!Q('d-orc'))return;
  var ESC=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var BR=function(v){return v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})};
  var NUM=function(v){var s=String(v||'').trim();if(!s)return 0;var n=Number(s.indexOf(',')>=0?s.replace(/\./g,'').replace(',','.'):s);return isNaN(n)||n<0?0:n};
  var INT=function(i){return Math.min(120,Math.floor(NUM(Q(i).value)))};
  var CH='precosRegularizacao:v1',P={};try{P=JSON.parse(localStorage.getItem(CH)||'{}')||{}}catch(e){P={}}
  var ACH=[];
  function orc(){var o=orcamentoPorItem(ACH,P);Q('d-orc').innerHTML=o.linhas.length?'<table><tr><th>Serviço</th><th class="n">Qtd.</th><th>Preço por item (R$)</th><th class="n">Total</th></tr>'+o.linhas.map(function(l){return '<tr><td>'+ESC(l.nome)+'</td><td class="n">'+l.qtd+'</td><td><input data-preco="'+ESC(l.tipo)+'" value="'+(l.preco==null?'':String(l.preco).replace('.',','))+'" inputmode="decimal" placeholder="informar" style="width:110px" aria-label="Preço de '+ESC(l.nome)+'"></td><td class="n">'+(l.total==null?'-':BR(l.total))+'</td></tr>'}).join('')+'</table><p>Orçamento: <span class="big">'+BR(o.total)+'</span>'+(o.semPreco?' <span class="sub">('+o.semPreco+' item(ns) ainda sem preço)</span>':'')+'</p>':'<p class="sub">Nada a orçar.</p>'}
  function tela(){var n=INT('d-das'),v=NUM(Q('d-dasv').value),das=[];for(var i=0;i<n;i++)das.push({comp:'m'+i,valor:v});
    var parc=INT('d-parc');
    var r=diagnosticoFiscal({dasAtrasados:das,defisPendentes:Array.from({length:INT('d-def')},function(_,i){return 2025-i}).reverse(),parcelamentos:parc?[{ativo:true,parcelasAtrasadas:parc}]:[],esocialPendencias:INT('d-es'),
      certidoes:{federal:Q('d-cf').value,fgts:Q('d-fgts').value,trabalhista:Q('d-trab').value,municipal:Q('d-mun').value},caixaPostalNaoLida:INT('d-cp'),mesesDeHistoricoDisponivel:INT('d-hist'),regime:Q('d-reg').value,procuracaoAtiva:Q('d-pr').checked,certificadoValido:Q('d-ce').checked,cnaeImpeditivo:Q('d-cnae').checked,contadorAnteriorColabora:Q('d-colab').checked});
    ACH=r.achados;var cor={verde:'',amarelo:'at',vermelho:'ruim'},vol={verde:'pouco',amarelo:'médio',vermelho:'muito'};
    Q('d-out').innerHTML='<p>Serviço a fazer: <span class="tag '+cor[r.nivel]+'">'+vol[r.nivel]+'</span> · recomendação: <b>'+ESC(r.recomendacao.replace(/_/g,' '))+'</b></p><p>'+ESC(r.mensagem)+'</p>'+(r.achados.length?'<div class="tbl"><table><tr><th>Gravidade</th><th>Achado</th><th>O que fazer</th></tr>'+r.achados.map(function(a){return '<tr><td><span class="tag '+(a.gravidade==='alta'?'ruim':a.gravidade==='media'?'at':'')+'">'+a.gravidade+'</span></td><td>'+ESC(a.texto)+'</td><td>'+ESC(a.acao)+'</td></tr>'}).join('')+'</table></div>':'<p class="sub">Sem achados.</p>')
      +(n&&v?'<p>DAS em atraso informado: <b>'+BR(r.totalDasAtrasado)+'</b> (sem multa e juros)</p>':'')+'<p>Horas estimadas de regularização: <b>'+r.orcamentoRegularizacao.horasEstimadas+'</b></p><p class="sub">'+ESC(r.aviso)+'</p>';
    orc()}
  Q('d-orc').addEventListener('change',function(e){var t=e.target.getAttribute('data-preco');if(!t)return;var v=NUM(e.target.value);if(v>0)P[t]=v;else delete P[t];try{localStorage.setItem(CH,JSON.stringify(P))}catch(x){e.target.title='este navegador não guardou o preço'}
    setTimeout(function(){var a=document.activeElement,k=a&&a.getAttribute&&a.getAttribute('data-preco');orc();var n=k&&Q('d-orc').querySelector('[data-preco="'+k+'"]');if(n)n.focus()},0)});
  ['d-das','d-def','d-es','d-cp','d-hist','d-cf','d-reg','d-pr','d-ce','d-dasv','d-parc','d-fgts','d-trab','d-mun','d-cnae','d-colab'].forEach(function(i){var e=Q(i);e.addEventListener(e.tagName==='SELECT'||e.type==='checkbox'?'change':'input',tela)});
  tela();
})();
