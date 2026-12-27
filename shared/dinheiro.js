/* Dinheiro sem ponto flutuante (Bloco 1A, 05/12/2026; docs/ESPECIFICACAO_SPLIT_E_MOEDA.md).
   Regra: dinheiro vive como CENTAVOS INTEIROS e viaja como string decimal fixa ("1234.56").
   Fronteira (centavosDeDecimal): string com 2 casas exatas; "1.250" (milhar PT-BR sem vírgula) e 3+ casas dão ERRO, nunca arredondam.
   Digitado na tela (centavosDeDigitado): aceita 1 ou 2 casas ("12,5") porque o separador é inequívoco; 3+ casas e "1.250" dão erro.
   Cálculo interno (centavosDeCalculo, arred2): arredonda HALF AWAY FROM ZERO, igual ao round(numeric,2) do Postgres, pela representação decimal do número. */
(function(raiz){
  'use strict';
  function seguro(n){ if(!Number.isSafeInteger(n)) throw new RangeError('Estouro de precisão monetária'); return n; }
  function centavosDeInteiro(c){ if(typeof c!=='number'||!Number.isSafeInteger(c)) throw new TypeError('Esperado inteiro seguro em centavos'); return c===0?0:c; }
  // string decimal -> {sinal, reais(BigInt), frac(string só dígitos)}; PT-BR com vírgula ou ISO com ponto
  function analisa(texto){
    const t=texto.trim();
    if(!t) throw new Error('Valor monetário vazio');
    let iso;
    if(t.includes(',')){ if(!/^[+-]?\d{1,3}(\.\d{3})*,\d+$|^[+-]?\d+,\d+$/.test(t)) throw new Error('Formato monetário inválido: "'+texto+'"'); iso=t.replace(/\./g,'').replace(',','.'); }
    else iso=t;
    const m=/^([+-])?(\d+)(?:\.(\d+))?$/.exec(iso);
    if(!m) throw new Error('Formato monetário inválido: "'+texto+'"');
    if(!t.includes(',')&&m[3]&&m[3].length===3&&/^\d{1,3}\.\d{3}$/.test(t.replace(/^[+-]/,''))) throw new Error('Valor ambíguo ("'+texto+'"): escreva com 2 casas, ex.: 1250,00');
    return {neg:m[1]==='-',reais:BigInt(m[2]),frac:m[3]||''};
  }
  function monta(a,fracMax){
    if(a.frac.length>fracMax) throw new Error('Mais de '+fracMax+' casas decimais');
    const c=a.reais*100n+BigInt(a.frac.padEnd(2,'0').slice(0,2)||'0');
    const n=Number(c); seguro(n); return a.neg&&n!==0?-n:n;
  }
  // FRONTEIRA (banco, API, JSON): inteiro sem casas OU exatamente 2 casas
  function centavosDeDecimal(valor){
    if(typeof valor!=='string') throw new TypeError('centavosDeDecimal exige string (use centavosDeInteiro para centavos)');
    const a=analisa(valor);
    if(a.frac.length!==0&&a.frac.length!==2) throw new Error('Use exatamente 2 casas decimais: "'+valor+'"');
    return monta(a,2);
  }
  // DIGITADO: 1 ou 2 casas
  function centavosDeDigitado(valor){
    if(typeof valor!=='string') throw new TypeError('centavosDeDigitado exige string');
    return monta(analisa(valor),2);
  }
  // number JS -> {m (BigInt, com sinal), e}: valor = m * 10^e, pela forma decimal MAIS CURTA do número (a que a pessoa enxerga: 1.005, 0.0875)
  function decompoe(n){
    if(typeof n!=='number'||!Number.isFinite(n)) throw new TypeError('Número inválido em cálculo monetário');
    if(n===0) return {m:0n,e:0};
    const neg=n<0, mm=/^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(Math.abs(n).toExponential());
    const dig=mm[1]+(mm[2]||''), m=BigInt(dig);
    return {m:neg?-m:m,e:parseInt(mm[3],10)-(dig.length-1)};
  }
  // m*10^e (exato) -> centavos inteiros, HALF AWAY FROM ZERO
  function paraCentavos(m,e){
    const neg=m<0n; let a=neg?-m:m; const k=e+2; // centavos = a * 10^k
    if(k>=0) a=a*10n**BigInt(k);
    else { const d=10n**BigInt(-k); const q=a/d, r=a%d; a=q+(r*2n>=d?1n:0n); }
    if(a>BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Estouro de precisão monetária');
    const r=Number(a); return neg&&r!==0?-r:r;   // nunca devolve -0
  }
  // CÁLCULO INTERNO: número JS já calculado -> centavos, half away from zero
  function centavosDeCalculo(n){ const d=decompoe(n); return paraCentavos(d.m,d.e); }
  // PRODUTO EXATO (valor x taxa): multiplica as formas decimais com BigInt, sem passar por float; devolve centavos
  function centavosDeProduto(a,b){ const x=decompoe(a), y=decompoe(b); return paraCentavos(x.m*y.m,x.e+y.e); }
  function mult2(a,b){ return centavosDeProduto(a,b)/100; }
  function decimalParaPostgres(centavos){
    centavosDeInteiro(centavos);
    const sinal=centavos<0?'-':'', abs=Math.abs(centavos);
    return sinal+Math.floor(abs/100)+'.'+String(abs%100).padStart(2,'0');
  }
  function somarCentavos(lista){ return lista.reduce((a,c)=>seguro(a+centavosDeInteiro(c)),0); }
  // Substitui Math.round(x*100)/100 em valores JÁ calculados (number): devolve number com 2 casas exatas (JSON "1234.56")
  function arred2(n){ return centavosDeCalculo(n)/100; }
  // number finito de reais OU string decimal válida -> centavos (null, '', NaN, boolean etc. dão erro)
  function centavosDeReais(v){ if(typeof v==='string') return centavosDeDigitado(v); if(typeof v!=='number') throw new TypeError('Valor monetário inválido'); return centavosDeCalculo(v); }
  // MÁSCARA DE DIGITAÇÃO (27/12/2026, pedido do dono): só os dígitos contam e entram da direita para a esquerda; "18000" -> "180,00", "123456789" -> "1.234.567,89". Vazio/zeros -> "" (a tela mostra o 0,00 como dica).
  function mascaraDigitada(texto){
    const d=String(texto==null?'':texto).replace(/\D/g,'').replace(/^0+/,'').slice(0,11);
    if(!d) return '';
    const p=d.padStart(3,'0');
    return p.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+p.slice(-2);
  }
  const API={mascaraDigitada,centavosDeDecimal,centavosDeDigitado,centavosDeCalculo,centavosDeProduto,mult2,centavosDeInteiro,decimalParaPostgres,somarCentavos,arred2,centavosDeReais};
  if(typeof module!=='undefined'&&module.exports) module.exports=API; else raiz.Dinheiro=API;
})(typeof window!=='undefined'?window:globalThis);
