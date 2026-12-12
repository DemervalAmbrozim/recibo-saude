// S-36 (12/12/2026): cruza a folha calculada na tela "Folha da empresa" (estado compartilhado, NÃO oficial) com a folha oficial guardada em pj_folha_mes.
// Função pura. Casa a pessoa pelo nome (a tela não tem o id do cadastro oficial); nome repetido ou sem par vira "sem par" e é dito, nunca adivinhado.
(function(G){
const cent=x=>Math.round((+x||0)*100); // verificar-rapido: ok (centavos inteiros)
const soD=s=>String(s||'').replace(/\D/g,'');
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const brl=c=>(c/100).toFixed(2).replace('.',','); // verificar-rapido: ok (texto de tela)
function cruzaFolhaOficial(o){
  o=o||{};const itens=o.itens||[],oficiais=o.oficiais||[],emp=o.empregados||[];
  // chave de casamento: CPF (11 dígitos) quando a tela e o cadastro têm; senão o nome. CPF repetido ou nome repetido nunca é adivinhado.
  const chaveEmp=e=>soD(e.cpf).length===11?'c:'+soD(e.cpf):'n:'+norm(e.nome),chaveIt=i=>soD(i.cpf).length===11?'c:'+soD(i.cpf):'n:'+norm(i.nome);
  const nomeDe={};emp.forEach(e=>{nomeDe[e.id]=chaveEmp(e)});
  const contaNome={};emp.forEach(e=>{const k=chaveEmp(e);contaNome[k]=(contaNome[k]||0)+1});
  const porNome={};oficiais.forEach(f=>{const n=nomeDe[f.empregado_id];if(n)(porNome[n]=porNome[n]||[]).push(f)});
  const usados=new Set(),linhas=[];
  itens.forEach(i=>{const k=chaveIt(i),of=porNome[k];
    if(!of||contaNome[k]>1||of.length!==1){linhas.push({nome:i.nome,chave:k,situacao:contaNome[k]>1?'nome_repetido':'so_tela',liquidoTela:cent(i.r&&i.r.liquido)/100});return}
    const f=of[0];usados.add(f.empregado_id);const lt=cent(i.r&&i.r.liquido),lo=cent(f.resultado&&f.resultado.liquido),bt=cent(i.r&&i.r.bruto),bo=cent(f.resultado&&f.resultado.bruto);
    const igual=lt===lo&&bt===bo;
    linhas.push({nome:i.nome,situacao:igual?'igual':'diferente',statusOficial:f.status,liquidoTela:lt/100,liquidoOficial:lo/100,diferencaLiquido:(lt-lo)/100,brutoTela:bt/100,brutoOficial:bo/100})});
  oficiais.forEach(f=>{if(!usados.has(f.empregado_id)&&!linhas.some(l=>l.situacao==='nome_repetido'&&l.chave===nomeDe[f.empregado_id]))linhas.push({nome:(emp.find(e=>e.id===f.empregado_id)||{}).nome||'(sem nome)',situacao:'so_oficial',statusOficial:f.status,liquidoOficial:cent(f.resultado&&f.resultado.liquido)/100})});
  const dif=linhas.filter(l=>l.situacao!=='igual');
  let aviso;
  if(!oficiais.length)aviso='Não há folha oficial gravada para este mês. O que a tela mostra é só prévia compartilhada: ninguém deve pagar ou enviar ao eSocial por ela.';
  else if(!dif.length)aviso='A prévia confere com a folha oficial deste mês (líquido e bruto de cada pessoa).';
  else aviso='A prévia NÃO confere com a folha oficial: '+dif.map(l=>l.nome+(l.situacao==='diferente'?' (líquido '+brl(cent(l.liquidoTela))+' na tela e '+brl(cent(l.liquidoOficial))+' na oficial)':l.situacao==='so_tela'?' (só na tela)':l.situacao==='so_oficial'?' (só na oficial)':' (CPF ou nome repetido, não dá para casar)')).join('; ')+'. Vale a oficial; peça ao contador para conferir antes de pagar.';
  return {linhas,confere:!!oficiais.length&&!dif.length,temOficial:!!oficiais.length,aviso};
}
const api={cruzaFolhaOficial};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')Object.assign(window,api);
})(typeof window!=='undefined'?window:globalThis);
