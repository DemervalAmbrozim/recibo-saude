/* Tela do simulador da Reforma (30/12/2026). Só liga os campos à função pura ReformaSimulador.simulaReforma; não guarda nem envia nada. */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i)};
  var BRL=function(c){return (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})};
  var PCT=function(bp){return (bp/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%'};
  var TITULO={
    'contribuinte':'Neste cenário você seria contribuinte do IBS e da CBS',
    'nao-contribuinte':'Neste cenário você não é contribuinte do IBS e da CBS',
    'dispensado-2026':'Em 2026 não há recolhimento neste cenário',
    'perguntar-contador':'Este caso precisa do seu contador'
  };
  function mostra(r){
    $('res').hidden=false;$('res-titulo').textContent=TITULO[r.status]||'Resultado';
    var n=$('res-num');n.textContent='';n.hidden=true;
    if(r.status==='contribuinte'){
      n.hidden=false;
      [[BRL(r.cbsMensalCentavos),'CBS por mês ('+PCT(r.cbsBp)+')'],[BRL(r.ibsMensalCentavos),'IBS por mês ('+PCT(r.ibsBp)+')']].forEach(function(x){
        var d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=x[0];s.textContent=x[1];d.appendChild(b);d.appendChild(s);n.appendChild(d)});
    }
    var a=$('res-avisos');a.textContent='';
    // Texto aprovado pelo dono em 30/12: o aviso técnico da função (Anexo III/NBS e arredondamento) vira uma frase simples na tela.
    var avisos=r.avisos;
    if(r.status==='contribuinte')avisos=avisos.filter(function(t){return !/Anexo III|arredondados cada um/.test(t)}).concat(['Vale só para serviços de saúde da lista da lei (Anexo III). Confirme com o seu contador antes de usar o valor.']);
    avisos.forEach(function(t){var p=document.createElement('p');p.className='aviso';p.textContent=t;a.appendChild(p)});
    $('res-rodape').textContent=r.rodape;
    var calmo=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('res').scrollIntoView({behavior:calmo?'auto':'smooth',block:'start'});$('res-titulo').focus({preventScroll:true});
  }
  $('rec').addEventListener('input',function(){this.value=Dinheiro.mascaraDigitada(this.value)});
  $('f').addEventListener('submit',function(ev){
    ev.preventDefault();var er=$('rec-erro');er.hidden=true;$('rec').removeAttribute('aria-invalid');
    var c;try{c=Dinheiro.centavosDeDigitado($('rec').value)}catch(e){c=-1}
    if(!($('rec').value&&c>0)){er.textContent='Digite quanto você recebe por mês, maior que zero.';er.hidden=false;$('rec').setAttribute('aria-invalid','true');$('rec').focus();return}
    try{mostra(ReformaSimulador.simulaReforma({ano:+$('ano').value,regime:$('regime').value,profissao:$('profissao').value,receitaMensalCentavos:c}))}
    catch(e){er.textContent='Não consegui calcular com esses dados.';er.hidden=false}
  });
})();
