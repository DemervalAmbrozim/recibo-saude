// Ligação da Folha da empresa com o banco (29/11/2026, SQL 117): um estado por empresa, com versão. Sem login, a tela segue no ensaio local.
(function(){
async function ligar(){
  const sb=window.__SB_MOCK||(typeof supabase!=='undefined'&&typeof CONFIG!=='undefined'&&CONFIG.empresa!==false?supabase.createClient(CONFIG.url,CONFIG.chave,{auth:{storage:CONFIG.armazenamento}}):null);
  if(!sb)return {modo:'sem-conexao'};
  const s=await sb.auth.getSession(),sessao=s.data&&s.data.session;
  if(!sessao)return {modo:'sem-login'};
  if(sb.auth.mfa&&sb.auth.mfa.getAuthenticatorAssuranceLevel){const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(a.data&&a.data.nextLevel==='aal2'&&a.data.currentLevel!=='aal2')return {modo:'sem-2fator'}}
  const ok=r=>{if(r.error)throw new Error(r.error.message||'banco');return r.data};
  const empresas=(ok(await sb.rpc('pj_minhas_empresas'))||[]).filter(e=>e.situacao!=='cancelada');
  return {modo:empresas.length?'ok':'sem-empresa',empresas,usuario:sessao.user&&sessao.user.id,
    ler:async emp=>ok(await sb.from('pj_folha_estado').select('versao,estado,atualizado_por,atualizado_em').eq('empresa_id',emp).maybeSingle()),
    versao:async emp=>ok(await sb.from('pj_folha_estado').select('versao,atualizado_por').eq('empresa_id',emp).maybeSingle()),
    oficial:async(emp,comp)=>({oficiais:ok(await sb.from('pj_folha_mes').select('empregado_id,status,resultado').eq('empresa_id',emp).eq('competencia',comp.slice(0,7)+'-01'))||[],empregados:ok(await sb.from('pj_empregado').select('id,nome,cpf').eq('empresa_id',emp))||[]}),
    gravar:async(emp,versao,estado)=>ok(await sb.rpc('pj_salvar_folha',{emp,p_versao:versao,p_estado:estado}))}}
window.folhaBanco={ligar};
})();
