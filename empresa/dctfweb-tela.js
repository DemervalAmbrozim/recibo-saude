// Tela "Conferência da DCTFWeb" (03/12/2026): o contador digita o que o sistema/eSocial apurou e o que foi informado na DCTFWeb; o módulo
// dctfweb-conferencia.js aponta divergência por linha. Nada é transmitido, nada usa certificado, nada vai ao banco.
(function(){
  var $=function(i){return document.getElementById(i)};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var ST={confere:'confere',divergente:'DIVERGENTE',faltou_informar:'faltou informar',informado_a_mais:'informado a mais',sem_referencia:'sem referência',informado_sem_linha:'sem linha no sistema'};
  var BRL=function(v){return v==null?'-':Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})};
  var num=function(id){var v=String($(id).value||'').trim();return v===''?0:v};
  function lerInformado(){var out=[];String($('dw-inf').value||'').split('\n').forEach(function(l){l=l.trim();if(!l)return;var m=l.match(/^(\d{4}-?\d{0,2})\s+(.+)$/);out.push(m?{cr:m[1],valor:m[2]}:{cr:l,valor:''})});return out}
  function monta(){
    var c=$('dw-card');if(!c)return;
    c.innerHTML='<h2>Conferência da DCTFWeb</h2><p class="sub">Compara o que a folha e a EFD-Reinf deveriam gerar de débito com o que foi informado na DCTFWeb, por código de receita. É conferência local: <b>não transmite nada e não usa certificado</b>. Códigos e fórmulas vêm do manual oficial da DCTFWeb; o que o manual não define fica como NÃO CONFIRMADO em projeto/dctfweb-conferencia.md.</p>'
     +'<div class="grid"><label>Competência<input type="month" id="dw-comp"></label><label>Categoria<select id="dw-cat"><option value="geral">Mensal</option><option value="13">13º salário</option></select></label>'
     +'<label>Classificação tributária (Tabela 8 do eSocial)<select id="dw-ct"><option value="01">01 Simples (substituída)</option><option value="02">02 Não substituída</option><option value="03">03 Substituída e não substituída</option><option value="99">99 Em geral</option></select></label>'
     +'<label>RAT (1, 2 ou 3 %)<select id="dw-rat"><option value="">não informar</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label><label>FAP (multiplicador)<input id="dw-fap" inputmode="decimal" placeholder="ex.: 1,0"></label></div>'
     +'<h3>Da folha do mês (R$)</h3><div class="grid"><label>INSS dos empregados<input id="dw-ie" inputmode="decimal"></label><label>INSS de sócios/pró-labore<input id="dw-is" inputmode="decimal"></label><label>IRRF dos empregados<input id="dw-re" inputmode="decimal"></label><label>IRRF de sócios<input id="dw-rs" inputmode="decimal"></label><label>Bruto da folha<input id="dw-br" inputmode="decimal"></label><label>Salário-família (crédito)<input id="dw-sf" inputmode="decimal"></label></div>'
     +'<h3>Da EFD-Reinf do mês (R$)</h3><div class="grid"><label>INSS retido (R-2010)<input id="dw-ri" inputmode="decimal"></label><label>IRRF (R-4020)<input id="dw-rr" inputmode="decimal"></label><label>CSRF (R-4020)<input id="dw-rc" inputmode="decimal"></label></div>'
     +'<h3>Informado na DCTFWeb</h3><label>Uma linha por débito: código de receita e valor (ex.: <code>1082-01 1234,56</code>)<textarea id="dw-inf" rows="5"></textarea></label>'
     +'<p style="margin-top:10px"><button class="p" id="dw-ok">Conferir</button></p><div id="dw-out" role="status" aria-live="polite" class="sub"></div><div id="dw-res" style="overflow:auto"></div>';
    $('dw-ok').onclick=conferir;
  }
  function conferir(){
    var o=$('dw-out'),r=$('dw-res');o.textContent='';r.innerHTML='';
    if(!window.DCTFWebConf&&!(window.conferirDCTFWeb)){o.textContent='Módulo de conferência não carregou.';return}
    var f=window.conferirDCTFWeb||window.DCTFWebConf.conferirDCTFWeb;
    if(!$('dw-comp').value){o.textContent='Escolha a competência.';return}
    var par={};if($('dw-rat').value)par.rat=+$('dw-rat').value;if($('dw-fap').value)par.fap=String($('dw-fap').value).replace(',','.');
    var res;try{res=f({competencia:$('dw-comp').value,categoria:$('dw-cat').value,empresa:{classTrib:$('dw-ct').value},
      folha:{inssEmpregados:num('dw-ie'),inssSocios:num('dw-is'),irrfEmpregados:num('dw-re'),irrfSocios:num('dw-rs'),bruto:num('dw-br'),salarioFamilia:num('dw-sf')},
      reinf:{totais:{inss:num('dw-ri'),ir:num('dw-rr'),csrf:num('dw-rc')}},parametros:par,informado:lerInformado(),
      informadoCreditos:$('dw-sf').value?{salarioFamilia:num('dw-sf')}:undefined})}catch(e){o.textContent='Não consegui conferir: '+(e&&e.message||'dados inválidos');return}
    if(!res.ok){o.textContent=(res.erros||['dados inválidos']).join(' | ');return}
    o.innerHTML='<b>Resultado: '+esc(res.resultado)+'</b>'+((res.avisos||[]).length?'<br>'+res.avisos.map(esc).join('<br>'):'');
    r.innerHTML='<table><tr><th>Débito</th><th>Códigos</th><th>Esperado</th><th>Informado</th><th>Diferença</th><th>Situação</th></tr>'+res.linhas.map(function(l){return '<tr><td>'+esc(l.descricao)+'<div class="sub">'+esc(l.nota||'')+'</div></td><td>'+esc(l.codigos)+'</td><td>'+BRL(l.esperado)+'</td><td>'+BRL(l.informado)+'</td><td>'+BRL(l.diferenca)+'</td><td><b>'+esc(ST[l.status]||l.status)+'</b></td></tr>'}).join('')+'</table>'
      +((res.informadoSemLinha||[]).length?'<h3>Códigos informados sem linha no sistema</h3><ul>'+res.informadoSemLinha.map(function(x){return '<li>'+esc(x.codigo)+' '+BRL(x.valor)+': '+esc(x.nota||'')+'</li>'}).join('')+'</ul>':'');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monta);else monta();
})();
