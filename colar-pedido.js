// "Colar pedido do WhatsApp" (Lote 3, 12/12/2026). Formato REAL (mensagem da cliente piloto, 06/12/2026 21:49; o CPF não vem na mensagem):
//   Lado a Lado Saúde - <Nome da profissional>
//   Pagamentos recebidos para emitir recibo:
//   <Nome do paciente>: 29/10/2026 - R$ 920,00
//   Total: R$ 920,00
// Função pura e testável (interpretar) + a tela (ligar). NUNCA salva sozinho: mostra a prévia e só lança no botão "Lançar os conferidos".
// Linha ambígua, ilegível, de paciente que não está no cadastro, de data futura ou duplicada vira PENDENTE e NÃO é lançada. Dinheiro em centavos inteiros (nunca float).
(function(g){
'use strict';
const sem=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
// "R$ 1.250,50" | "920" | "920,5" | "1250.50" -> centavos inteiros; null se não der para ler com certeza
function centavos(t){let s=String(t==null?'':t).replace(/R\$/gi,'').replace(/\s/g,'');if(!s)return null;
  if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s))s=s.replace(/\./g,'');           // 1.250,50 ou 1.250
  else if(/^\d+(,\d{1,2})?$/.test(s)){}                                           // 920 ou 920,5
  else if(/^\d+\.\d{1,2}$/.test(s))s=s.replace('.',',');                          // 1250.50 (ponto com 1 ou 2 casas = decimal)
  else return null;
  const [r,c='']=s.split(',');const v=Number(r)*100+Number((c+'0').slice(0,2));return Number.isSafeInteger(v)?v:null}
function dataIso(d,m,a){d=+d;m=+m;a=+a;if(a<2000||a>2100||m<1||m>12||d<1)return null;const x=new Date(Date.UTC(a,m-1,d));if(x.getUTCFullYear()!==a||x.getUTCMonth()!==m-1||x.getUTCDate()!==d)return null;return a+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
const brl=c=>'R$ '+(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
// entrada: {texto, pacientes:[{id,nome}], atendimentos:[{paciente_id,data,valor}], hoje:'aaaa-mm-dd'}
function interpretar(o){const texto=String(o.texto||'').replace(/\r/g,''),pac=o.pacientes||[],ate=o.atendimentos||[],hoje=o.hoje||new Date().toISOString().slice(0,10);
  const linhas=[],vistos=new Set();let totalDecl=null,totalLinhaOk=true;
  const jaTem=new Set(ate.map(a=>a.paciente_id+'|'+String(a.data).slice(0,10)+'|'+Math.round(Number(a.valor)*100)));
  for(const bruto of texto.split('\n')){const l=bruto.trim();if(!l)continue;
    let m=l.match(/^total\s*:?\s*(.+)$/i);if(m){const c=centavos(m[1]);if(c===null)totalLinhaOk=false;else totalDecl=c;continue}
    m=l.match(/^(.+?)\s*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*[-–—]\s*(.+)$/);
    if(!m){if(/^lado a lado|^pagamentos? recebidos?/i.test(l))continue;linhas.push({texto:l,status:'ilegivel',motivo:'não entendi esta linha; formato: Nome: dd/mm/aaaa - R$ valor'});continue}
    const nome=m[1].trim(),iso=dataIso(m[2],m[3],m[4]),c=centavos(m[5]);
    const base={texto:l,nome,data:iso,centavos:c};
    if(!iso){linhas.push({...base,status:'ilegivel',motivo:'data inválida'});continue}
    if(c===null||c<=0){linhas.push({...base,status:'ilegivel',motivo:'valor ilegível'});continue}
    if(iso>hoje){linhas.push({...base,status:'ilegivel',motivo:'pagamento com data futura'});continue}
    const ach=pac.filter(p=>sem(p.nome)===sem(nome));
    if(ach.length>1){linhas.push({...base,status:'ambigua',motivo:'há '+ach.length+' pacientes com esse nome; escolha no Lançar'});continue}
    if(!ach.length){linhas.push({...base,status:'novo',motivo:'paciente fora do cadastro; cadastre com o CPF no passo 1 e cole de novo'});continue}
    const chave=ach[0].id+'|'+iso+'|'+c;
    if(jaTem.has(chave)){linhas.push({...base,paciente_id:ach[0].id,status:'duplicado',motivo:'já existe um atendimento igual (mesmo paciente, data e valor): não será lançado de novo'});continue}
    if(vistos.has(chave)){linhas.push({...base,paciente_id:ach[0].id,status:'duplicado',motivo:'linha repetida no próprio pedido: não será lançada duas vezes'});continue}
    vistos.add(chave);linhas.push({...base,paciente_id:ach[0].id,status:'ok'})}
  const lidas=linhas.filter(x=>x.centavos>0),soma=lidas.reduce((s,x)=>s+x.centavos,0),ok=linhas.filter(x=>x.status==='ok');
  const somaOk=ok.reduce((s,x)=>s+x.centavos,0);
  let totalAviso=null;if(totalDecl!==null&&totalDecl!==soma)totalAviso='O total da mensagem ('+brl(totalDecl)+') não bate com a soma das linhas ('+brl(soma)+'). Confira antes de lançar.';
  if(!totalLinhaOk)totalAviso='não consegui ler a linha de Total da mensagem.';
  return {linhas,ok,total_declarado:totalDecl,total_somado:soma,total_conferidos:somaOk,total_aviso:totalAviso,pode_lancar:ok.length>0&&!totalAviso}}
// ---- tela: só liga se a página tiver o cartão #cp-card (lancar.html); ctx = {$, esc, avisa, D:()=>dados, sb, getTok:()=>link atual, recarrega}; o link é lido NA HORA de lançar (depois do PIN), nunca copiado na carga da página
function ligar(ctx){const $=ctx.$,esc=ctx.esc;if(!$('cp-card'))return;let R=null,LOTE=null,LTXT=null;const novoLote=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);   // 13/12/2026 (Lote 10B): a chave inclui o identificador da COLAGEM: repetir o toque na mesma colagem não duplica, mas relançar depois de excluir o atendimento (nova colagem) gera outra chave
  const rot={ok:'Conferido',duplicado:'Já existe',novo:'Fora do cadastro',ambigua:'Nome repetido',ilegivel:'Não entendi'};
  $('b-cp-ler').onclick=()=>{if(!LOTE||$('cp-txt').value!==LTXT){LOTE=novoLote();LTXT=$('cp-txt').value}const D=ctx.D();R=interpretar({texto:$('cp-txt').value,pacientes:D.pacientes||[],atendimentos:D.atendimentos||[],hoje:new Date(Date.now()-3*36e5).toISOString().slice(0,10)});
    $('cp-prev').innerHTML=R.linhas.length?'<table style="width:100%;font-size:14px"><tr><th align=left>Paciente</th><th align=left>Data</th><th align=right>Valor</th><th align=left>Situação</th></tr>'+R.linhas.map(x=>'<tr><td>'+esc(x.nome||x.texto)+'</td><td>'+(x.data?esc(x.data.split('-').reverse().join('/')):'')+'</td><td align=right>'+(x.centavos>0?esc(brl(x.centavos)):'')+'</td><td>'+esc(rot[x.status])+(x.motivo?'<div class="sub">'+esc(x.motivo)+'</div>':'')+'</td></tr>').join('')+'</table>'
      +'<p class="sub">Conferidos: '+R.ok.length+' ('+esc(brl(R.total_conferidos))+'). Soma de todas as linhas: '+esc(brl(R.total_somado))+(R.total_declarado!==null?'. Total da mensagem: '+esc(brl(R.total_declarado)):'')+'.</p>'+(R.total_aviso?'<p class="msg err">'+esc(R.total_aviso)+'</p>':''):'<p class="sub">Não achei nenhuma linha. Cole a mensagem inteira.</p>';
    $('b-cp-ok').hidden=!R.pode_lancar};
  $('b-cp-ok').onclick=async()=>{if(!R||!R.pode_lancar)return;const b=$('b-cp-ok');b.disabled=true;let feitos=0,erro=0;
    try{for(const x of R.ok){try{const args={tok:ctx.getTok(),p_paciente:x.paciente_id,p_data:x.data,p_valor:Number((x.centavos/100).toFixed(2)),p_forma:($('cp-forma')&&$('cp-forma').value||'Pix'),p_local:null,p_pago:true,p_chave:'colar-'+LOTE+'-'+x.paciente_id.slice(0,8)+'-'+x.data+'-'+x.centavos};
      // 14/12/2026 (Lote 17): passa por grava() do app (fila offline, nova tentativa e a MESMA chave); sem grava (teste isolado), chama o banco direto
      const r=await (ctx.grava?ctx.grava('link_atendimento',args,{nome:x.nome||x.paciente||''}):ctx.sb.rpc('link_atendimento',args));r.error?erro++:feitos++}catch(e){erro++}}}   // p_chave: reenviar o MESMO pedido não duplica (idempotência da 217)
    finally{b.disabled=false}
    if(!erro){b.hidden=true;$('cp-txt').value='';$('cp-prev').innerHTML='';R=null;LOTE=null;LTXT=null}   // só limpa o texto quando TUDO entrou; com erro, o pedido colado fica para tentar de novo (a chave evita duplicar o que já entrou)
    ctx.avisa(feitos+' atendimento'+(feitos===1?'':'s')+' lançado'+(feitos===1?'':'s')+(erro?'; '+erro+' com erro: o pedido continua aqui, toque de novo em "Lançar os conferidos" (o que já entrou não duplica).':'. Agora peça os recibos; se algum pagamento for antigo, o app pergunta se já teve recibo.'),!!erro);await ctx.recarrega()}}
g.ColarPedido={interpretar:interpretar,centavos:centavos,ligar:ligar};
if(typeof module!=='undefined')module.exports=g.ColarPedido;
})(typeof window!=='undefined'?window:globalThis);
