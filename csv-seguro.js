/* CSV sem injeção de fórmula (SEC-03). ÚNICA regra do projeto: célula que começa com = + - @ tab ou CR ganha ' na frente, para o Excel/Planilhas tratar como texto.
   Número puro (-12,30; -5) fica intacto. Todo exportador CSV usa csvCell (uma célula) ou csvNeutro (texto CSV inteiro, campos entre aspas inclusive). */
const csvCell=v=>{const s=v==null?'':String(v);return (/^[\t\r\n]/.test(s)||/^\s*[=+\-@]/.test(s))&&!/^-?\d+([.,]\d+)*$/.test(s)?"'"+s:s};
// Texto CSV inteiro (sep ';'): lê campos entre aspas ("" , ; e quebra de linha dentro), aceita \r\n e \n (textarea do navegador troca \r\n por \n) e neutraliza cada célula.
const csvNeutro=t=>{const s=String(t==null?'':t),L=[];let l=[],c='',q=false,asp=false,i=0;
  const fim=()=>{if(asp){c=csvCell(c);c='"'+c.replace(/"/g,'""')+'"'}else c=csvCell(c);l.push(c);c='';asp=false};
  for(;i<s.length;i++){const x=s[i];
    if(q){if(x==='"'){if(s[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
    else if(x==='"'&&c===''&&!asp){q=true;asp=true}
    else if(x===';')fim();
    else if(x==='\r'||x==='\n'){if(x==='\r'&&s[i+1]==='\n')i++;fim();L.push(l);l=[]}
    else c+=x}
  if(c!==''||l.length||asp){fim();L.push(l)}
  return L.map(r=>r.join(';')).join('\r\n')};
if(typeof module!=='undefined')module.exports={csvCell,csvNeutro};
