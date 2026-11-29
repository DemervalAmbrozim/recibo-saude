// Vencimentos parametrizáveis (29/11/2026, pedido 8 do contador). Cada obrigação tem dia e regra para dia não útil; o contador edita.
// "ditado" = informado pelo contador na reunião; "conferir" = ainda sem conferência em fonte oficial. Feriados: nacionais fixos e Sexta-feira Santa; estaduais, municipais e pontos facultativos o contador acrescenta.
(function(){
const PADRAO=[
 {id:'das',nome:'DAS do Simples Nacional',dia:20,regra:'posterga',origem:'ditado'},
 {id:'inss',nome:'INSS e IRRF (DARF da DCTFWeb)',dia:20,regra:'antecipa',origem:'conferir'},
 {id:'fgts',nome:'FGTS Digital',dia:20,regra:'antecipa',origem:'conferir'},
 {id:'esocial',nome:'eSocial: fechamento da folha',dia:15,regra:'antecipa',origem:'conferir'},
 {id:'pis_cofins',nome:'PIS e Cofins (fora do Simples)',dia:25,regra:'antecipa',origem:'ditado'},
 {id:'icms',nome:'ICMS (ES)',dia:18,regra:'posterga',origem:'ditado'},
 {id:'icms_st',nome:'ICMS-ST (ES)',dia:9,regra:'posterga',origem:'conferir'},
 {id:'iss_vitoria',nome:'ISS Vitória',dia:10,regra:'posterga',origem:'conferir'},
 {id:'iss_viana',nome:'ISS Viana',dia:5,regra:'posterga',origem:'conferir'},
 {id:'iss_outros',nome:'ISS nos demais municípios',dia:20,regra:'posterga',origem:'conferir'}];
const iso=d=>d.toISOString().slice(0,10),soma=(d,n)=>new Date(d.getTime()+n*864e5);
function pascoa(a){const g=a%19,c=Math.floor(a/100),h=(c-Math.floor(c/4)-Math.floor((8*c+13)/25)+19*g+15)%30,i=h-Math.floor(h/28)*(1-Math.floor(29/(h+1))*Math.floor((21-g)/11)),j=(a+Math.floor(a/4)+i+2-c+Math.floor(c/4))%7,l=i-j,m=3+Math.floor((l+40)/44),d=l+28-31*Math.floor(m/4);return new Date(Date.UTC(a,m-1,d))}
function feriadosNacionais(a){return ['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25'].map(x=>a+'-'+x).concat(iso(soma(pascoa(a),-2)))}
function ehUtil(d,extra){const x=iso(d);return d.getUTCDay()!==0&&d.getUTCDay()!==6&&!feriadosNacionais(d.getUTCFullYear()).includes(x)&&!(extra||[]).includes(x)}
// competência 'AAAA-MM' -> vence no mês seguinte, no dia do parâmetro, movendo conforme a regra
function vencimento(p,comp,extra){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(comp||''))throw new Error('competência inválida');
  const dia=Math.floor(+p.dia);if(!(dia>=1&&dia<=31))throw new Error('dia inválido em '+p.nome);
  if(!['antecipa','posterga'].includes(p.regra))throw new Error('regra inválida em '+p.nome);
  const a=+comp.slice(0,4),m=+comp.slice(5,7),ult=new Date(Date.UTC(a,m+1,0)).getUTCDate();
  let d=new Date(Date.UTC(a,m,Math.min(dia,ult)));const original=iso(d),passo=p.regra==='antecipa'?-1:1;
  while(!ehUtil(d,extra))d=soma(d,passo);
  return {id:p.id,nome:p.nome,data:iso(d),original,moveu:iso(d)!==original,regra:p.regra,origem:p.origem||'ajustado'}}
const apiVenc={VENC_PADRAO:PADRAO,vencimento,feriadosNacionais,ehUtil};
if(typeof module!=='undefined')module.exports=apiVenc;
if(typeof window!=='undefined')Object.assign(window,apiVenc);
})();
