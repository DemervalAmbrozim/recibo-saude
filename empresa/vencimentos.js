// Vencimentos parametrizáveis (29/11/2026, pedido 8 do contador). Cada obrigação tem dia e regra para dia não útil; o contador edita.
// "ditado" = informado pelo contador na reunião; "conferir" = ainda sem conferência em fonte oficial. Feriados: nacionais fixos e Sexta-feira Santa; estaduais, municipais e pontos facultativos o contador acrescenta.
(function(){
const PADRAO=[
 {id:'das',nome:'DAS do Simples Nacional',dia:20,regra:'posterga',origem:'ditado',fonte:'Res. CGSN 140/2018, art. 40: sem expediente bancário, vai para o dia útil seguinte'},
 {id:'inss',nome:'INSS e IRRF (DARF da DCTFWeb)',dia:20,regra:'antecipa',origem:'conferir',fonte:'Lei 8.212/1991, art. 30, I, b (redação da Lei 13.202/2015): dia útil anterior'},
 {id:'fgts',nome:'FGTS Digital',dia:20,regra:'antecipa',origem:'conferir',fonte:'FAQ do FGTS Digital e Portaria 240/2024: dia útil anterior (não confirmado no portal)'},
 {id:'esocial',nome:'eSocial: fechamento da folha',dia:15,regra:'posterga',origem:'conferir',fonte:'MOS S-1.3 (2025): regra geral posterga para o dia útil seguinte; as versões S-1.0 e S-1.1 antecipavam. Conferir no MOS vigente'},
 {id:'dctfweb',nome:'DCTFWeb: último dia útil do mês seguinte',dia:31,regra:'antecipa',origem:'conferir',fonte:'IN RFB 2.237/2024, art. 6º, redação da IN RFB 2.248/2025 (texto lido em 03/12/2026). Dia 31 = último dia do mês, recuado para o último dia útil. Material antigo cita dia 15: superado'},
 {id:'reinf',nome:'EFD-Reinf: eventos mensais',dia:15,regra:'antecipa',origem:'conferir',fonte:'fonte1-obrigacoes.md do Domínio (dia 15, antecipa se não for dia útil); conferir a IN RFB 2.043/2021 vigente'},
 {id:'dae_domestico',nome:'DAE do empregado doméstico (eSocial Doméstico)',dia:7,regra:'antecipa',origem:'conferir',fonte:'Manual do eSocial Doméstico 13/08/2026, Perguntas e Respostas p. 17, item 08.02 (dia 7, antecipa) e LC 150/2015, art. 34. O mesmo manual cita dia 20 na p. 83: segue o dia 7. DAE do 13º e de dezembro: 20/01 (pp. 71 e 74), tratado em folha-domestica.js'},
 {id:'pis_cofins',nome:'PIS e Cofins (fora do Simples)',dia:25,regra:'antecipa',origem:'ditado'},
 {id:'icms',nome:'ICMS (ES)',dia:18,regra:'posterga',origem:'ditado'},
 {id:'icms_st',nome:'ICMS-ST (ES)',dia:9,regra:'posterga',origem:'conferir'},
 {id:'iss_vitoria',nome:'ISS Vitória',dia:10,regra:'posterga',origem:'conferir'},
 {id:'iss_viana',nome:'ISS Viana',dia:5,regra:'posterga',origem:'conferir'},
 {id:'iss_outros',nome:'ISS nos demais municípios',dia:20,regra:'posterga',origem:'conferir'}];
// Prazos legais com data fixa (não mensais). Fonte única do alerta mostrado na tela e no calendário (contab.js) e espelhado em projeto/prazos-legais.json.
const PRAZOS_FIXOS=[
 {id:'ibs_cbs_cancelar_opcao',data:'2026-12-20',critico:true,titulo:'ÚLTIMO DIA para CANCELAR a opção de IBS/CBS no regime regular (semestre de jan/2027): irretratável, de 03/11 a 20/12/2026',
  fonte:'SQL 118 do projeto; conferir a norma com o contador consultor e decidir por cliente e pelo CNPJ da Lado a Lado antes desta data'}];
const iso=d=>d.toISOString().slice(0,10),soma=(d,n)=>new Date(d.getTime()+n*864e5);
function pascoa(a){const g=a%19,c=Math.floor(a/100),h=(c-Math.floor(c/4)-Math.floor((8*c+13)/25)+19*g+15)%30,i=h-Math.floor(h/28)*(1-Math.floor(29/(h+1))*Math.floor((21-g)/11)),j=(a+Math.floor(a/4)+i+2-c+Math.floor(c/4))%7,l=i-j,m=3+Math.floor((l+40)/44),d=l+28-31*Math.floor(m/4);return new Date(Date.UTC(a,m-1,d))}
// Mesmo conjunto de regras.js (feriados): nacionais, 31/12 (sem expediente bancário), Carnaval (seg e ter), Sexta-feira Santa e Corpus Christi (pontos facultativos com os bancos fechados). O teste testes/vencimentos.test.js confere que os dois não divergem.
function feriadosNacionais(a){return ['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25','12-31'].map(x=>a+'-'+x).concat([-48,-47,-2,60].map(k=>iso(soma(pascoa(a),k))))}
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
const porId=id=>PADRAO.find(p=>p.id===id);
// vencimento de uma obrigação pelo id (usa os parâmetros padrão; a tela pode passar os ajustados do contador em ajuste)
function vencimentoDe(id,comp,extra,ajuste){const p=porId(id);if(!p)throw new Error('obrigação desconhecida: '+id);return vencimento(Object.assign({},p,ajuste||{}),comp,extra)}
// Alertas dos prazos fixos: hoje 'AAAA-MM-DD'. Devolve os que vencem dentro da janela (padrão 30 dias, inclusive hoje); nível crítico a partir de 3 dias antes.
function alertasPrazo(hoje,janela){const J=janela==null?30:janela,h=new Date(hoje+'T12:00:00Z');return PRAZOS_FIXOS.map(p=>Object.assign({},p,{dias:Math.round((new Date(p.data+'T12:00:00Z')-h)/864e5)})).filter(p=>p.dias>=0&&p.dias<=J).map(p=>Object.assign(p,{nivel:p.critico&&p.dias<=3?'critico':'atencao',texto:(p.dias===0?'HOJE: ':'Faltam '+p.dias+' dia(s): ')+p.titulo}))}
const apiVenc={VENC_PADRAO:PADRAO,PRAZOS_FIXOS,vencimento,vencimentoDe,alertasPrazo,feriadosNacionais,ehUtil};
if(typeof module!=='undefined')module.exports=apiVenc;
if(typeof window!=='undefined')Object.assign(window,apiVenc);
})();
