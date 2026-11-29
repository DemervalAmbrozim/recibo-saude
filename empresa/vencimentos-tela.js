// Cartão "Vencimentos parametrizáveis" (aba 8). Guarda os ajustes só neste navegador.
(function(){
  var Q=function(i){return document.getElementById(i)};if(!Q('vc-out'))return;
  var CH='vencimentos:v1',E={p:{},fer:''};try{var x=JSON.parse(localStorage.getItem(CH)||'null');if(x&&x.p)E=x}catch(e){E={p:{},fer:''}}
  var grava=function(){try{localStorage.setItem(CH,JSON.stringify(E))}catch(e){Q('vc-out').setAttribute('data-sem-guardar','1')}};
  var BR=function(d){return d.split('-').reverse().join('/')};
  Q('vc-comp').value=new Date().toISOString().slice(0,7);Q('vc-fer').value=E.fer||'';
  function tela(){var c=Q('vc-comp').value;if(!c){Q('vc-out').textContent='Escolha a competência.';return}
    var extra=(E.fer||'').split(/[,; ]+/).filter(function(d){return /^\d{4}-\d{2}-\d{2}$/.test(d)});
    Q('vc-out').innerHTML='<table><tr><th>Obrigação</th><th>Vence em</th><th>Dia</th><th>Se não for útil</th><th>Origem</th></tr>'+VENC_PADRAO.map(function(p){var q=Object.assign({},p,E.p[p.id]||{}),r=vencimento(q,c,extra),aj=!!E.p[p.id];
      return '<tr><td>'+p.nome+'</td><td>'+BR(r.data)+(r.moveu?' <span class="mini">(movido)</span>':'')+'</td><td><input data-vd="'+p.id+'" value="'+q.dia+'" inputmode="numeric" style="width:64px" aria-label="Dia de '+p.nome+'"></td><td><select data-vr="'+p.id+'" aria-label="Regra de '+p.nome+'">'+['antecipa','posterga'].map(function(o){return '<option'+(q.regra===o?' selected':'')+'>'+o+'</option>'}).join('')+'</select></td><td><span class="tag'+(!aj&&p.origem==='conferir'?' at':'')+'">'+(aj?'ajustado':p.origem==='ditado'?'informado pelo contador':'conferir')+'</span></td></tr>'}).join('')+'</table>'}
  Q('vc-out').addEventListener('change',function(e){var d=e.target.getAttribute('data-vd'),r=e.target.getAttribute('data-vr'),id=d||r;if(!id)return;var p=VENC_PADRAO.filter(function(k){return k.id===id})[0],q=Object.assign({dia:p.dia,regra:p.regra},E.p[id]||{});
    if(d){var n=Math.floor(+e.target.value);if(!(n>=1&&n<=31)){e.target.value=q.dia;return}q.dia=n}else q.regra=e.target.value;E.p[id]=q;grava();
    setTimeout(function(){var a=document.activeElement,k=a&&a.getAttribute&&['data-vd','data-vr'].filter(function(x){return a.hasAttribute(x)})[0],val=k&&a.getAttribute(k);tela();var f=k&&Q('vc-out').querySelector('['+k+'="'+val+'"]');if(f)f.focus()},0)});
  Q('vc-comp').addEventListener('change',tela);Q('vc-fer').addEventListener('change',function(){E.fer=this.value;grava();tela()});tela();
})();
