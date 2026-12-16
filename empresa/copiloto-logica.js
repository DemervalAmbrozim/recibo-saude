// Copiloto Itinerante (Bloco 3, 16/12/2026): lógica PURA da saudação e da orientação (sem DOM, sem rede, SEM IA). Tudo vem do GPS (pj_gps_carteira) e do nome de exibição (pj_meu_nome).
// Regra do Demerval (15/12): o que bloqueia e o que é pendente são regras determinísticas do banco; a IA, quando existir, só orienta, explica e aponta anomalia, e só depois de reservar a chamada
// no teto mensal (pj_ia_reservar). Aqui não há chamada de IA: o texto é montado por regra, e nunca inventa nome nem número.
(function(g){
'use strict';
function horaBrasilia(d){try{var p=new Intl.DateTimeFormat('pt-BR',{hour:'numeric',hour12:false,timeZone:'America/Sao_Paulo'}).formatToParts(d||new Date());for(var i=0;i<p.length;i++)if(p[i].type==='hour')return (+p[i].value)%24}catch(e){console.warn('[copiloto] hora',e&&e.message)}return null}
function saudacao(h){if(h==null||isNaN(h))return 'Olá';return h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite'}
// só o primeiro nome, sem sinais perigosos; nome vazio ou estranho não vira saudação com nome
function primeiroNome(n){var t=String(n==null?'':n).trim().split(/\s+/)[0]||'';t=t.replace(/[<>&"'@]/g,'');return t.length>=2&&t.length<=30?t:null}
function plural(n,u,p){return n+' '+(n===1?u:p)}
// linhas = o que o GPS devolveu (já ordenado pelo banco: mais bloqueios primeiro); total = empresas que a pessoa opera
function mensagem(o){o=o||{};var ls=Array.isArray(o.linhas)?o.linhas:[],total=+o.total>=ls.length?+o.total:ls.length,nome=primeiroNome(o.nome),s=saudacao(o.hora);
  var titulo=nome?s+', '+nome+'.':s+'.';
  if(!ls.length)return {titulo:titulo,corpo:['Você ainda não tem empresas para operar neste mês.'],foco:null,nivel:'vazio'};
  var comBloq=ls.filter(function(l){return +l.bloqueantes>0}),comPend=ls.filter(function(l){return +l.pendentes>0}),parcial=total>ls.length;
  var foco=ls.find(function(l){return +l.bloqueantes>0&&l.etapa})||ls.find(function(l){return +l.pendentes>0&&l.etapa})||null;
  if(!comPend.length&&!comBloq.length)return {titulo:titulo,corpo:['Tudo em dia neste mês'+(parcial?' nas '+ls.length+' primeiras empresas carregadas.':'.')],foco:null,nivel:'ok'};
  var corpo=[];
  if(comBloq.length)corpo.push((parcial?'Pelo menos ':'')+plural(comBloq.length,'empresa tem','empresas têm')+' etapa crítica travando o mês.');
  else corpo.push(plural(comPend.length,'empresa tem','empresas têm')+' pendência neste mês, sem etapa crítica travando.');
  if(foco)corpo.push('Comece por '+foco.razao_social+': '+foco.titulo+'.');
  return {titulo:titulo,corpo:corpo,foco:foco?{empresa_id:foco.empresa_id,razao_social:foco.razao_social,titulo:foco.titulo,tela_pag:foco.tela_pag,tela_chave:foco.tela_chave}:null,nivel:comBloq.length?'bloqueio':'pendente'}}
// Copiloto dentro do LIVRO: orientação para UMA empresa (a que está aberta). linha = o que pj_gps_empresa devolveu (ou null: sem acesso de operação, o Copiloto não aparece).
function mensagemEmpresa(o){o=o||{};var l=o.linha;if(!l||!l.empresa_id)return null;var nome=primeiroNome(o.nome),s=saudacao(o.hora),titulo=nome?s+', '+nome+'.':s+'.',b=+l.bloqueantes||0,p=+l.pendentes||0;
  if(!b&&!p)return {titulo:titulo,corpo:['Esta empresa está em dia neste mês.'],foco:null,nivel:'ok'};
  var corpo=[(b?plural(b,'etapa crítica travando','etapas críticas travando')+' o mês · ':'')+plural(p,'pendência','pendências')+' nesta empresa.'];
  if(l.etapa)corpo.push('Próximo passo: '+l.titulo+'.');
  return {titulo:titulo,corpo:corpo,foco:l.etapa?{empresa_id:l.empresa_id,titulo:l.titulo,tela_pag:l.tela_pag,tela_chave:l.tela_chave}:null,nivel:b?'bloqueio':'pendente'}}
g.CopilotoLogica={horaBrasilia:horaBrasilia,saudacao:saudacao,primeiroNome:primeiroNome,mensagem:mensagem,mensagemEmpresa:mensagemEmpresa};
if(typeof module!=='undefined'&&module.exports)module.exports=g.CopilotoLogica;
})(typeof window!=='undefined'?window:globalThis);
