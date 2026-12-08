/* Regras de PUBLICIDADE dos conselhos, só as marcadas "Confirmado (texto oficial lido)" em projeto/conselhos-regras-2026-11-28.md (03/12/2026).
   Serve para CONFERIR texto de material antes de publicar (regra 8 do método). É alerta para revisão humana, NÃO é parecer jurídico nem aprova texto:
   conselho sem regra aqui = NÃO verificado (Cofen, CFF, CFN, CFP, COFFITO ainda não têm regra codificada: a fonte não estava como texto oficial lido). */
(function (raiz) {
  var GERAIS = [ // termos barrados pelo método do projeto (garantia, sem risco, 100%), valem para qualquer conselho
    { id: 'geral-garantia', gravidade: 'alta', regra: 'Termo barrado pelo projeto: promessa de garantia ou ausência de risco.', fonte: 'método do projeto (regra 8)', rx: /\b(garantia|garantimos|garantido|garantida|sem risco)\b/i },
    { id: 'geral-100', gravidade: 'media', regra: 'Termo barrado pelo projeto: "100%".', fonte: 'método do projeto (regra 8)', rx: /100 ?%/ }
  ];
  var POR = {
    cfm: [
      { id: 'cfm-resultado', gravidade: 'alta', regra: 'Vedado garantir, prometer ou insinuar bons resultados do tratamento; vedado sensacionalismo.', fonte: 'Res. CFM 2.336/2023, art. 11, XII e XVI', rx: /\b(resultado[s]? (garantido|certo|comprovado)|cura garantida|milagr\w+|sem dor|garant\w+ (o )?resultado)\b/i },
      { id: 'cfm-gratuito', gravidade: 'media', regra: 'Vedado anunciar serviço médico gratuito em consultório privado.', fonte: 'Res. CFM 2.336/2023, art. 11, §4º, c', rx: /\b(gr[aá]tis|gratuit[oa]s?)\b/i },
      { id: 'cfm-premiacao', gravidade: 'media', regra: 'Descontos em campanha são permitidos; proibido vincular a vendas casadas e premiações.', fonte: 'Res. CFM 2.336/2023, art. 9º, VIII', rx: /\b(sorteio|brinde|pr[eê]mio|premia[cç][aã]o)\b/i },
      { id: 'cfm-antes-depois', gravidade: 'media', regra: 'Antes e depois só com finalidade educativa, com texto educativo e sem edição da imagem.', fonte: 'Res. CFM 2.336/2023, art. 14, II', rx: /antes e depois/i },
      { id: 'cfm-identificacao', gravidade: 'alta', regra: 'Publicidade deve conter nome, nº do CRM (com UF) e a palavra MÉDICO.', fonte: 'Res. CFM 2.336/2023, art. 4º, I e II; CEM art. 117', ausente: /CRM[\s\-/]*[A-Z]{2}[\s\-:nº]*\d+/i, rx: null }
    ],
    cfo: [
      { id: 'cfo-sorteio', gravidade: 'alta', regra: 'Vedado oferecer serviços como brinde, premiação e sorteios; vale-presente e atividades mercantilistas.', fonte: 'Res. CFO-SEC 271/2025, arts. 1º a 3º (art. 20, VIII e X)', rx: /\b(sorteio|brinde|vale[\s-]presente|pr[eê]mio)\b/i },
      { id: 'cfo-aliciamento', gravidade: 'media', regra: 'Vedada divulgação com finalidade de aliciamento (telemarketing ativo, caixas de som, plaqueteiros).', fonte: 'Res. CFO-SEC 271/2025, art. 4º (art. 44, XIV)', rx: /\b(telemarketing|plaqueteiro|caixa de som)\b/i }
    ],
    cffa: [
      { id: 'cffa-preco', gravidade: 'alta', regra: 'Infração ética: anunciar preços, descontos e sorteios (exceto cursos, palestras, seminários e afins).', fonte: 'Código de Ética CFFa (Res. 640/2021), art. 37, I', rx: /(R\$ ?\d|\bpre[çc]os?\b|\bdesconto[s]?\b|\bsorteio[s]?\b|\bpromo[cç][aã]o\b)/i, excecao: /\b(curso|palestra|semin[aá]rio|workshop|congresso)\b/i },
      { id: 'cffa-identificacao', gravidade: 'alta', regra: 'Anúncios devem trazer nome, profissão e nº de inscrição no CRFa.', fonte: 'Código de Ética CFFa (Res. 640/2021), art. 36, I', ausente: /CRFa[\s\-/:nº]*\d+/i, rx: null }
    ]
  };
  var CONFERIDOS = Object.keys(POR);
  function conferir(conselho, texto) {
    var t = String(texto || ''), achados = [], c = String(conselho || '').toLowerCase();
    var regras = GERAIS.concat(POR[c] || []);
    regras.forEach(function (r) {
      if (r.rx) {
        var m = t.match(r.rx);
        if (m && !(r.excecao && r.excecao.test(t))) achados.push({ id: r.id, gravidade: r.gravidade, regra: r.regra, fonte: r.fonte, trecho: m[0] });
      } else if (r.ausente && !r.ausente.test(t)) {
        achados.push({ id: r.id, gravidade: r.gravidade, regra: r.regra, fonte: r.fonte, trecho: '(não encontrado no texto)' });
      }
    });
    if (!POR[c]) achados.push({ id: 'sem-regra', gravidade: 'aviso', regra: 'Este conselho ainda NÃO tem regra codificada (fonte não estava como texto oficial lido). Conferir à mão em projeto/conselhos-regras-2026-11-28.md.', fonte: 'projeto/conselhos-regras-2026-11-28.md', trecho: '' });
    return achados;
  }
  var API = { conferir: conferir, conferidos: CONFERIDOS, gerais: GERAIS.length };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ConselhosRegras = API;
})(typeof window !== 'undefined' ? window : this);
