// Painel da equipe: homologação de procuração (supabase/167). Aprovar exige as 4 conferências + validade; recusar gera o texto pronto para o WhatsApp.
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dbr=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:''};
const ST={aguardando_validacao:'Aguardando validação',correcao_solicitada:'Correção solicitada',vencida:'Vencida',aprovada:'Aprovada',nao_informada:'Não informada'};
const MOTIVOS=[['outorgada_cpf','Outorgada à pessoa errada (PF: CPF do responsável; empresa: CNPJ do escritório contábil parceiro com CRC, nunca o da Assessoria)'],['servico_nao_marcado','Serviço obrigatório não marcado'],['pendente_assinatura','Pendente de assinatura no e-CAC']];
const iso=d=>d.toISOString().slice(0,10);
const amanha=()=>{const d=new Date();d.setDate(d.getDate()+1);return iso(d)};
const max5=()=>{const d=new Date();d.setFullYear(d.getFullYear()+5);return iso(d)};
let LISTA=[];
const msg=t=>{const e=$('adm-proc-msg');if(e)e.textContent=t||''};

function linha(x,i){
  const alvo=`data-i="${i}"`;
  const alerta=x.alerta==='vencida'?'<span class="meta" style="color:var(--bad);font-weight:700"> · VENCIDA</span>':x.alerta==='vence_em_60_dias'?`<span class="meta" style="color:var(--warn);font-weight:700"> · vence em ${esc(x.dias_para_vencer)} dias (${esc(dbr(x.validade))})</span>`:'';
  const abre=x.status==='aguardando_validacao'||x.status==='correcao_solicitada'||x.status==='vencida'||x.alerta;
  const form=!abre?'':`<details ${x.status==='aguardando_validacao'?'open':''} style="margin-top:8px"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">Conferir e decidir</summary>
    <div style="display:grid;gap:8px;padding:8px 0">
      <label class="chk"><input type="checkbox" data-c="outorgado" ${alvo}> ${x.tipo==='pj'?'Outorgado é o CNPJ do escritório contábil parceiro (com CRC), nunca o da Assessoria Lado a Lado':'Procurador é o CPF do responsável pela Assessoria Lado a Lado'}</label>
      <label class="chk"><input type="checkbox" data-c="ativa" ${alvo}> Situação Ativa no e-CAC</label>
      <label class="chk"><input type="checkbox" data-c="servicos" ${alvo}> Serviços obrigatórios habilitados (${x.tipo==='pj'?'Declarações e Demonstrativos, Pagamentos, eSocial e EFD-Reinf':'IRPF – Carnê Leão Web'})</label>
      <label class="chk"><input type="checkbox" data-c="validade_ok" ${alvo}> Data de validade registrada</label>
      <label>Validade da procuração (obrigatória) <input type="date" data-c="validade" ${alvo} min="${amanha()}" max="${max5()}"></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pri" data-a="aprovar" ${alvo}>Aprovar</button></div>
      <label>Recusar / Solicitar nova procuração <select data-c="motivo" ${alvo}><option value="">Escolha o motivo</option>${MOTIVOS.map(m=>`<option value="${m[0]}">${esc(m[1])}</option>`).join('')}</select></label>
      <button type="button" data-a="recusar" ${alvo}>Recusar e gerar texto para o WhatsApp</button>
      <div data-t="${i}" hidden><textarea readonly rows="9" style="width:100%" data-tx="${i}"></textarea><button type="button" data-a="copiar" ${alvo}>Copiar texto</button></div>
    </div></details>`;
  return `<div class="item"><div><b>${esc(x.nome)}</b> <span class="meta">${x.tipo==='pj'?'empresa':'autônoma'} · ${esc(ST[x.status]||x.status)}${x.informado_em?' · avisou em '+esc(dbr(x.informado_em)):''}</span>${alerta}${x.motivo_codigo&&x.status==='correcao_solicitada'?`<div class="meta">Motivo: ${esc((MOTIVOS.find(m=>m[0]===x.motivo_codigo)||[0,x.motivo_codigo])[1])}</div>`:''}${form}</div></div>`;
}
function desenha(){
  const box=$('adm-proc');if(!box)return;
  box.innerHTML=LISTA.length?LISTA.map(linha).join(''):'<div class="sub">Nenhuma procuração para conferir agora.</div>';
}
async function carrega(){
  const r=await sb.rpc('proc_pendentes');
  const card=$('adm-proc-card');if(!card)return;
  if(r.error){card.hidden=true;return}   // não é da equipe, ou a 167 ainda não foi aplicada: o cartão não aparece
  card.hidden=false;LISTA=r.data||[];desenha();
}
function q(i,c){return document.querySelector(`[data-c="${c}"][data-i="${i}"]`)}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||!$('adm-proc')||!$('adm-proc').contains(b))return;
  const i=+b.dataset.i,x=LISTA[i],a=b.dataset.a;if(!x)return;
  if(a==='copiar'){const t=document.querySelector(`[data-tx="${i}"]`);try{await navigator.clipboard.writeText(t.value);msg('Texto copiado. Cole no WhatsApp da cliente (seg a sex, 8h às 18h; assinatura já incluída).')}catch(err){t.select();msg('Selecione e copie o texto manualmente.')}return}
  b.disabled=true;msg('');
  try{
    if(a==='aprovar'){
      const v=q(i,'validade').value;
      const r=await sb.rpc('proc_homologar',{p_tipo:x.tipo,p_id:x.alvo_id,p_outorgado:q(i,'outorgado').checked,p_ativa:q(i,'ativa').checked,p_servicos:q(i,'servicos').checked,p_validade_ok:q(i,'validade_ok').checked,p_validade:v||null});
      if(r.error){msg(r.error.message);return}
      msg('Procuração aprovada até '+dbr(v)+'.');await carrega();
    }else if(a==='recusar'){
      const mot=q(i,'motivo').value;if(!mot){msg('Escolha o motivo da recusa.');return}
      const r=await sb.rpc('proc_recusar',{p_tipo:x.tipo,p_id:x.alvo_id,p_motivo:mot});
      if(r.error){msg(r.error.message);return}
      await carrega();const j=LISTA.findIndex(y=>y.alvo_id===x.alvo_id);
      if(j>=0){const d=document.querySelector(`[data-t="${j}"]`);const t=document.querySelector(`[data-tx="${j}"]`);if(d&&t){t.value=r.data.texto;d.hidden=false;const det=d.closest('details');if(det)det.open=true}}
      msg('Recusada: '+r.data.motivo+'. Texto pronto abaixo para copiar e enviar à cliente.');
    }
  }finally{b.disabled=false}
});
document.addEventListener('DOMContentLoaded',()=>{const b=$('adm-proc-atualiza');if(b)b.onclick=carrega;setTimeout(carrega,800)});
})();
