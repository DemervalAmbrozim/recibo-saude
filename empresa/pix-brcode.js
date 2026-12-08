// Pix "copia e cola" estático com valor (BR Code, EMV QRCPS), para a cobrança de honorários. Fonte: Manual de Padrões para Iniciação do Pix (Banco Central): campos 00, 26 (GUI br.gov.bcb.pix + chave),
// 52, 53 (986), 54, 58, 59 (até 25), 60 (até 15), 62 (05 = identificador, até 25) e 63 (CRC16 CCITT-FALSE, polinômio 0x1021, início 0xFFFF). Não consulta nem movimenta nada: só monta o texto.
// Conferido pelo exemplo do próprio manual (CRC 1D3D) e pelo valor de verificação padrão do CRC ('123456789' = 29B1): testes/pix-brcode.test.js.
(function(g){
'use strict';
const crc16=s=>{let c=0xFFFF;for(const b of Buffer_(s)){c^=b<<8;for(let i=0;i<8;i++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
const Buffer_=s=>typeof TextEncoder!=='undefined'?new TextEncoder().encode(s):Array.from(unescape(encodeURIComponent(s))).map(x=>x.charCodeAt(0));
const tlv=(id,v)=>{const n=String(v.length).padStart(2,'0');if(v.length>99)throw new Error('Campo '+id+' passou de 99 caracteres.');return id+n+v};
const limpa=(t,max)=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,'').replace(/\s+/g,' ').trim().slice(0,max);
// chave Pix nos formatos aceitos pelo Banco Central: CPF e CNPJ só com dígitos (e dígitos verificadores válidos), telefone +55DDD..., e-mail e chave aleatória (UUID)
const cpfOk=t=>{if(!/^\d{11}$/.test(t)||/^(\d)\1+$/.test(t))return false;for(const k of [9,10]){let s=0;for(let i=0;i<k;i++)s+=+t[i]*(k+1-i);if((s*10%11)%10!==+t[k])return false}return true};
const cnpjOk=t=>{if(!/^\d{14}$/.test(t)||/^(\d)\1+$/.test(t))return false;for(const k of [12,13]){let s=0,p=k-7;for(let i=0;i<k;i++){s+=+t[i]*p--;if(p<2)p=9}if((s%11<2?0:11-s%11)!==+t[k])return false}return true};
const chaveOk=t=>cpfOk(t)||cnpjOk(t)||/^\+55\d{10,11}$/.test(t)||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t)||/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
function brcode({chave,nome,cidade,valor,txid}){
  chave=String(chave||'').trim();if(!chave||/\s/.test(chave)||chave.length>77)throw new Error('Informe a chave Pix, sem espaços (até 77 caracteres).');
  if(!chaveOk(chave))throw new Error('Chave Pix fora do padrão: CPF ou CNPJ só com os números (válidos), telefone com +55 e DDD (ex.: +5527999890322), e-mail ou chave aleatória.');
  const n=limpa(nome,25),c=limpa(cidade,15);if(!n)throw new Error('Informe o nome do recebedor.');if(!c)throw new Error('Informe a cidade do recebedor.');
  let t=String(txid==null||txid===''?'***':txid).replace(/[^A-Za-z0-9]/g,'').slice(0,25);if(!t)t='***';
  let v='';if(valor!=null&&valor!==''){const vn=typeof valor==='string'&&valor.includes(',')?valor.replace(/\./g,'').replace(',','.'):valor,x=Math.round((Number(vn)+1e-9)*100);if(!(x>0)||x>99999999999)throw new Error('Valor inválido para o Pix.');v=(x/100).toFixed(2)}
  const corpo=tlv('00','01')+tlv('26',tlv('00','br.gov.bcb.pix')+tlv('01',chave))+tlv('52','0000')+tlv('53','986')+(v?tlv('54',v):'')+tlv('58','BR')+tlv('59',n)+tlv('60',c)+tlv('62',tlv('05',t))+'6304';
  return corpo+crc16(corpo)}
const api={brcode,crc16};
if(typeof module!=='undefined')module.exports=api;else g.PIX_BRCODE=api;
})(typeof window!=='undefined'?window:globalThis);
