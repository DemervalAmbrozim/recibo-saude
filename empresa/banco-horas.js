// Banco de horas do módulo Ponto (02/12/2026). Fonte: CLT art. 59 §2º (acordo ou convenção coletiva, até 1 ano), §5º (acordo individual escrito, até 6 meses), §6º (mesmo mês, por acordo individual
// tácito ou escrito), §3º (rescisão sem compensação: pagar as horas não compensadas) e art. 59-B (horas extras habituais não descaracterizam o banco), lidos no Planalto em 02/12/2026.
// Desenho nosso: só as horas extras de 50% entram no banco (domingo e feriado a 100% continuam pagos); atraso e folga compensada abatem; vence o crédito mais antigo primeiro.
// O mês em que o crédito vence é o mês seguinte ao último do prazo (Jan com prazo 6 vence em Jul): CONFERIR COM O CONTADOR e com o texto do acordo. Minutos inteiros.
(function(g){
'use strict';
const PRAZO={individual:6,coletivo:12};
const idx=m=>+m.slice(0,4)*12+ +m.slice(5,7)-1;
// meses: [{m:'2026-03',cred:min de extra 50%,deb:min de atraso}]; comp: {'2026-03':min compensados por folga}; modo: ''|'mesmo-mes'|'individual'|'coletivo'
function banco(meses,comp,modo){const L=[],lotes=[];let divida=0;comp=comp||{};
  for(const x of meses.slice().sort((a,b)=>idx(a.m)-idx(b.m))){const cred=Math.max(0,Math.round(x.cred||0)),deb=Math.max(0,Math.round(x.deb||0)),fo=Math.max(0,Math.round(comp[x.m]||0));
    if(!modo){L.push({m:x.m,cred,deb,comp:0,pagar50:cred,descontar:deb,venc:0,saldo:0,divida:0});continue}
    if(modo==='mesmo-mes'){const liq=cred-deb;L.push({m:x.m,cred,deb,comp:0,pagar50:Math.max(liq,0),descontar:Math.max(-liq,0),venc:0,saldo:0,divida:0});continue}
    const prazo=PRAZO[modo];if(!prazo)throw new Error('Modo de banco de horas desconhecido: '+modo);
    let c=cred;const pg=Math.min(divida,c);divida-=pg;c-=pg;if(c>0)lotes.push({m:x.m,min:c});
    // o crédito que venceu neste mês é pago antes de qualquer abatimento (atraso ou folga do mês não consomem crédito já vencido)
    let venc=0;for(let i=lotes.length-1;i>=0;i--){if(idx(lotes[i].m)+prazo<=idx(x.m)){venc+=lotes[i].min;lotes.splice(i,1)}}
    let dem=deb+fo;while(dem>0&&lotes.length){const t=Math.min(dem,lotes[0].min);lotes[0].min-=t;dem-=t;if(!lotes[0].min)lotes.shift()}divida+=dem;
    L.push({m:x.m,cred,deb,comp:fo,pagar50:venc,descontar:0,venc,saldo:lotes.reduce((s,y)=>s+y.min,0)-divida,divida})}
  return L}
const api={banco,PRAZO};
if(typeof module!=='undefined')module.exports=api;else g.BANCO_HORAS=api;
})(typeof window!=='undefined'?window:globalThis);
