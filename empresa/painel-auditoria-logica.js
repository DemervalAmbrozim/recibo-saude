// Painel de Auditoria (Bloco 3): lógica PURA de apresentação (sem DOM, sem rede). Quem decide quem pode ver é o banco (233: só o administrador). Aqui só rótulos e formatos.
(function(g){
'use strict';
var ACOES={guia_pausado:'Guia pausada',guia_pulado:'Etapa pulada',guia_retomado:'Guia retomada',alerta_ignorado:'Alerta ignorado',etapa_tempo:'Etapa concluída (tempo)',tarefa_dispensada:'Obrigação dispensada',ia_teto_alterado:'Teto de IA alterado'};
var MODULOS={escritorio:'Escritório',fiscal:'Fiscal',folha:'Folha',contabil:'Contábil'};
function rotuloAcao(a){return ACOES[a]||'Outra ação'}
function rotuloModulo(m){return MODULOS[m]||''}
function duracao(s){if(s==null||s===''||isNaN(+s)||+s<0)return '';s=Math.round(+s);if(s<60)return s+' s';var m=Math.floor(s/60),r=s%60;if(m<60)return m+' min'+(r?' '+r+' s':'');var h=Math.floor(m/60);return h+' h'+(m%60?' '+(m%60)+' min':'')}
function competencia(c){var m=/^(\d{4})-(\d{2})-\d{2}$/.exec(String(c||''));return m?m[2]+'/'+m[1]:''}
// risco: desvio que merece olho do administrador (pular etapa crítica e ignorar alerta sempre; o resto é rotina)
function destaque(l){return l&&(l.acao==='guia_pulado'||l.acao==='alerta_ignorado'||l.acao==='tarefa_dispensada'||l.acao==='ia_teto_alterado')}
function periodoPadrao(hoje,dias){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(hoje||''));if(!m)return null;var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));var a=new Date(d.getTime()-(dias||30)*86400000),f=function(x){return x.toISOString().slice(0,10)};return {de:f(a),ate:f(d)}}
g.PainelAuditoriaLogica={rotuloAcao:rotuloAcao,rotuloModulo:rotuloModulo,duracao:duracao,competencia:competencia,destaque:destaque,periodoPadrao:periodoPadrao,ACOES:ACOES};
if(typeof module!=='undefined'&&module.exports)module.exports=g.PainelAuditoriaLogica;
})(typeof window!=='undefined'?window:globalThis);
