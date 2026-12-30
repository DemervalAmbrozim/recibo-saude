/* Parâmetros da Reforma Tributária para o simulador (30/12/2026). Cada valor tem a norma, o artigo e a data da leitura do TEXTO LITERAL
   (guardado em referencias/leis-2027-2026-12-30/). Trocar um valor aqui não exige mexer na conta. Taxas em pontos-base de ponto percentual
   (centésimos de %): 1040 = 10,40%. Nada aqui é projeção: onde não há norma lida, o ano fica de fora e o simulador manda perguntar ao contador. */
(function(raiz){
  'use strict';
  const P={
    lido:'2026-12-30',
    // Resolução do Senado nº 61/2026, art. 1º (DOU 11/12/2026): CBS de referência de 10,5% em 2027. 2028 NÃO lido.
    cbsReferenciaBp:{2027:1050},
    // LC 214/2025, art. 347: de 2027 a 2028 a CBS fica 0,1 ponto percentual abaixo da referência (proporcional à redução, §1º, I).
    cbsAbatimentoBp:{2027:10,2028:10},
    // LC 214/2025, art. 344: IBS 0,05% estadual + 0,05% municipal em 2027 e 2028.
    ibsBp:{2027:10,2028:10},
    // LC 214/2025, art. 130 e Anexo III: redução de 60% para os serviços de saúde listados. art. 127: 30% para profissões regulamentadas listadas (fora da v1).
    reducaoSaudeBp:6000,
    // Anexo III da LC 214/2025 (itens lidos): clínica médica e especializados (7 e 8), odontológicos (9), enfermagem (10), fisioterapia (11),
    // psicologia (17), fonoaudiologia (21), nutrição (22). Terapia ocupacional NÃO aparece nos 30 itens lidos: fica fora e vai ao contador.
    profissoesAnexoIII:['medicina','odontologia','enfermagem','fisioterapia','psicologia','fonoaudiologia','nutricao'],
    profissoesFora:['terapia_ocupacional','outra'],
    // LC 238/2026, art. 2º e art. 1º (art. 18-A, §1º da LC 123): limite do MEI de R$ 110.000 em 2027 (art. 2º) e R$ 140.000 em 2028 (efeitos a partir de 01/01/2028, art. 10, I, da LC 238); nanoempreendedor = menos de 50% (Decreto 12.955, art. 25, IV; o decreto também remete ao art. 18-A, §4º e §4º-B, e a quem não aderiu ao MEI: o simulador só trata o MEI pelo campo regime).
    limiteMeiCentavos:{2027:11000000,2028:14000000},
    nanoPercentual:50,
    // Decreto 12.955/2026, art. 464, caput (só CBS; §1º: apuração meramente informativa) e LC 214/2025, art. 348, §1º: 2026 sem recolhimento para quem cumprir as obrigações acessórias.
    anoDispensado:2026
  };
  if(typeof module!=='undefined'&&module.exports)module.exports=P;else raiz.ReformaParametros=P;
})(typeof self!=='undefined'?self:this);
