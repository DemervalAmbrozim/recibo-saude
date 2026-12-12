// Fila do dia com dados REAIS (S-02, 12/12/2026). A "fila de prioridades" do ensaio (painel.js, telas.html) usa 4 clientes de exemplo e data fixa; esta junta o que o banco já tem:
// tarefas com prazo (pj_fila_tarefas), contrato e envio do mês (ciclo do cliente, 182), pendências do mês (por exceção, 096) e a situação da empresa. Só LÊ e ordena: nada grava.
// Pesos copiados da fila do ensaio (painel.js): prazo legal 90-100, contrato 80, bloqueio de fechamento 85, envio 60, extrato sem classificação 40-50. Teste vencido 70 (S-20: cliente em teste não escapa).
// Limitação honesta: o 5º dia útil ignora feriados (só fins de semana).
(function(root){
'use strict';
const dia=s=>String(s||'').slice(0,10),dif=(a,b)=>Math.round((Date.parse(dia(b))-Date.parse(dia(a)))/864e5);
function quintoUtil(hoje){const a=dia(hoje).slice(0,7);let n=0;for(let d=1;d<=31;d++){const x=new Date(a+'-'+String(d).padStart(2,'0')+'T12:00:00Z');if(x.getUTCDate()!==d)break;const w=x.getUTCDay();if(w!==0&&w!==6&&++n===5)return a+'-'+String(d).padStart(2,'0')}return a+'-07'}
function filaReal(d,hoje){hoje=dia(hoje);const out=[],emp=new Map((d.empresas||[]).map(e=>[e.id,e])),
  add=(e,tipo,pri,texto,prazo)=>out.push({empresaId:e.id,cliente:e.razao_social||String(e.id).slice(0,8),tipo,prioridade:pri,texto,prazo:prazo||null});
  for(const t of d.tarefas||[]){const e=emp.get(t.empresa_id)||{id:t.empresa_id,razao_social:t.razao_social};if(e.situacao==='pausa'||e.situacao==='cancelada')continue;
    if(['concluida','dispensada'].includes(t.situacao))continue;const lim=dia(t.data_limite_legal||t.data_meta),k=dif(hoje,lim);
    if(k<0)add(e,'tarefa',100,'ATRASADA há '+(-k)+' dia(s): '+t.titulo+' (prazo '+lim+')',lim);else if(k<=1)add(e,'tarefa',95,t.titulo+' vence '+(k===0?'hoje':'amanhã')+' ('+lim+')',lim);
    else if(k<=3)add(e,'tarefa',90,t.titulo+' vence em '+k+' dia(s) ('+lim+')',lim);else if(k<=7)add(e,'tarefa',60,t.titulo+' vence em '+k+' dia(s) ('+lim+')',lim)}
  const ciclo=new Map((d.ciclo||[]).map(c=>[c.empresa_id,c])),q5=quintoUtil(hoje);
  for(const e of d.empresas||[]){if(e.situacao==='ativa'||e.situacao==='teste'){const c=ciclo.get(e.id);   // D-05 (Demerval, 12/12): cliente em teste é cliente normal; só a cobrança espera o fim do teste
      if(!c||!c.contrato_em)add(e,'contrato',80,'Contrato sem registro de assinatura: nada pode ser transmitido à Receita');
      if(c&&!c.enviou&&hoje>q5)add(e,'envio',60,'Cliente não enviou o extrato e as notas do mês (prazo: '+q5+')',q5)}
    if(e.situacao==='teste'&&e.teste_ate&&dia(e.teste_ate)<hoje)add(e,'teste',70,'Teste grátis venceu em '+dia(e.teste_ate)+': a cobrança começa agora. Ativar (pelo seletor de situação) ou cancelar',dia(e.teste_ate))}
  for(const x of d.excecoes||[]){const e=emp.get(x.empresa_id);if(!e||e.situacao==='pausa'||e.situacao==='cancelada')continue;
    if(+x.bloqueios>0)add(e,'fechamento',85,x.bloqueios+' bloqueio(s) para fechar o mês conferido');
    if(+x.extrato_pendente>0)add(e,'conciliacao',40+Math.min(+x.extrato_pendente,10),x.extrato_pendente+' lançamento(s) do extrato sem classificação')}
  for(const a of d.aberturas||[]){const e=emp.get(a.empresa_id)||{id:a.empresa_id,razao_social:a.razao_social};const k=a.dias_ate_prazo==null?null:+a.dias_ate_prazo;
    if(a.situacao_prazo==='perdido')add(e,'opcao-simples',100,'PRAZO PERDIDO da opção pelo Simples ('+dia(a.prazo_opcao)+'): só em janeiro, confirme com o contador',dia(a.prazo_opcao));
    else if(a.situacao_prazo==='urgente')add(e,'opcao-simples',k<=7?100-Math.max(0,k):75,'Opção pelo Simples vence em '+k+' dia(s) ('+dia(a.prazo_opcao)+'): prazo mais largo, pode ser menor pelo deferimento',dia(a.prazo_opcao));
    else if(+a.passos_total===0)add(e,'abertura',30,'Abertura sem passos criados: abra o acompanhamento');}
  return out.sort((a,b)=>b.prioridade-a.prioridade||String(a.prazo||'9').localeCompare(String(b.prazo||'9'))||String(a.cliente).localeCompare(String(b.cliente)))}
const api={filaReal,quintoUtil};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FilaReal=api;
})(typeof window!=='undefined'?window:globalThis);
