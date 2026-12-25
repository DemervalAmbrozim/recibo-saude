// 04/12/2026: a capa repassa a origem da visita (?o=ig|li|fb|zap...) aos links de entrada e de venda, como a venda.html já faz.
// Sem isso, quem chega do Instagram pela capa entrava no cadastro sem origem. Só letras, números, _ e -, até 20 caracteres.
// 25/12/2026: também leva a indicação (?ind=, só A-Z0-9 em maiúsculas) e é carregado por empresa/index.html (Q1 da campanha de jan/2027).
(function(){
  var q=new URLSearchParams(location.search);
  var o=(q.get('o')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);
  var ind=(q.get('ind')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!o&&!ind)return;
  document.querySelectorAll('a[href]').forEach(function(a){
    var h=a.getAttribute('href');
    if(!/^(\.\.\/)?(entrar|venda)\.html/.test(h))return;
    var i=h.indexOf('#'),base=i<0?h:h.slice(0,i),hash=i<0?'':h.slice(i);
    if(o&&!/[?&]o=/.test(base))base+=(base.indexOf('?')<0?'?':'&')+'o='+o;
    if(ind&&!/[?&]ind=/.test(base))base+=(base.indexOf('?')<0?'?':'&')+'ind='+ind;
    a.setAttribute('href',base+hash);
  });
})();
