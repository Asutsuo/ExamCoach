window.Simulador = window.Simulador || {};

(function (ns) {
  const CUSTOM_STORAGE_KEY = "cesgranrio_custom_questions";

  const CURATED_BANK = [
    // --- BLOCO BÁSICO (Português, Atualidades, Informática, Lógica) ---
    {
      subject: "Língua Portuguesa",
      block: "basic",
      stem: "Na organização de textos dissertativos formais, o uso de conectivos como 'contudo', 'todavia' e 'entretanto' estabelece entre as orações uma relação lógico-semântica de:",
      correct: "Oposição ou ressalva em relação à ideia apresentada anteriormente.",
      distractors: [
        "Conclusão obrigatória e definitiva de todos os argumentos.",
        "Explicação causal exclusiva de eventos passados.",
        "Adição simples sem qualquer contraste de sentido.",
        "Condição irrealizável no tempo futuro.",
      ],
      explanation:
        "Eliminação: palavras absolutas como 'obrigatória' e 'exclusiva' costumam denunciar distratores na Cesgranrio.",
    },
    {
      subject: "Língua Portuguesa",
      block: "basic",
      stem: "Em relação à concordância verbal na norma-padrão da língua portuguesa, assinale a afirmação correta sobre o verbo 'haver' no sentido de 'existir':",
      correct:
        "É impessoal e deve permanecer obrigatoriamente na terceira pessoa do singular.",
      distractors: [
        "Concorda sempre com o substantivo plural que o sucede na frase.",
        "Pode ser flexionado livremente no plural em textos oficiais.",
        "Exige preposição 'de' antes de qualquer objeto direto.",
        "Deve ser substituído pelo verbo 'ter' em redações formais.",
      ],
      explanation:
        "Eliminação: 'concorda sempre' e 'flexionado livremente' contradizem a regra básica de impessoalidade.",
    },
    {
      subject: "Língua Portuguesa",
      block: "basic",
      stem: "O emprego do acento indicativo de crase é facultativo diante de:",
      correct: "Pronomes possessivos femininos no singular seguidos de substantivo.",
      distractors: [
        "Verbos no infinitivo que indicam ação contínua.",
        "Pronomes pessoais do caso reto em início de período.",
        "Substantivos masculinos acompanhados de artigo definido.",
        "Palavras repetidas em expressões idiomáticas.",
      ],
      explanation:
        "Eliminação: crase nunca ocorre antes de verbo, pronome pessoal reto ou palavra masculina; sobra apenas a opção correta.",
    },
    {
      subject: "Informática e Segurança",
      block: "basic",
      stem: "Um ataque de engenharia social em que criminosos enviam e-mails ou mensagens falsas simulando instituições legítimas para capturar senhas e dados bancários é denominado:",
      correct: "Phishing.",
      distractors: [
        "Backup incremental.",
        "Desfragmentação de disco.",
        "Criptografia assimétrica.",
        "Balanceamento de carga.",
      ],
      explanation:
        "Eliminação: todas as outras opções são conceitos legítimos de infraestrutura/operação de TI, não ataques.",
    },
    {
      subject: "Informática e Segurança",
      block: "basic",
      stem: "Qual mecanismo de segurança garante que apenas o remetente possuidor da chave privada possa ter assinado determinado documento digital, assegurando autenticidade e não repúdio?",
      correct: "Assinatura digital baseada em criptografia assimétrica.",
      distractors: [
        "Armazenamento em cache local do navegador sem senha.",
        "Compactação simples em formato ZIP sem proteção.",
        "Protocolo HTTP sem camada de transporte segura.",
        "Uso exclusivo de cookies de sessão não criptografados.",
      ],
      explanation:
        "Eliminação: 'sem senha', 'sem proteção', 'HTTP sem camada segura' são claramente inseguros e podem ser riscados imediatamente.",
    },
    {
      subject: "Atualidades e ESG",
      block: "basic",
      stem: "Na sigla ESG, amplamente adotada por instituições financeiras para avaliar sustentabilidade corporativa, a letra 'G' refere-se diretamente a:",
      correct:
        "Práticas de governança corporativa, transparência, ética e gestão de riscos.",
      distractors: [
        "Gastos governamentais exclusivos com infraestrutura viária.",
        "Garantia estatal ilimitada para investimentos de alto risco.",
        "Geração de energia fóssil em áreas de preservação permanente.",
        "Gestão informal de contas sem prestação de contas aos acionistas.",
      ],
      explanation:
        "Eliminação: 'exclusivos', 'ilimitada', 'energia fóssil em preservação' e 'gestão informal' são absurdos típicos de distratores.",
    },
    {
      subject: "Raciocínio Lógico",
      block: "basic",
      stem: "De acordo com as leis de De Morgan na lógica proposicional, a negação da proposição composta 'O cliente pagou a fatura E atualizou o cadastro' é logicamente equivalente a:",
      correct:
        "O cliente não pagou a fatura OU não atualizou o cadastro.",
      distractors: [
        "O cliente não pagou a fatura E não atualizou o cadastro.",
        "O cliente pagou a fatura SE, E SOMENTE SE, atualizou o cadastro.",
        "Se o cliente pagou a fatura, então atualizou o cadastro.",
        "O cliente pagou a fatura e certamente atualizou o cadastro.",
      ],
      explanation:
        "Eliminação: negar 'A e B' exige trocar o conectivo 'E' por 'OU'. Quem mantém 'E' ou usa 'se e somente se' é eliminado na hora.",
    },
    {
      subject: "Ética e Compliance",
      block: "basic",
      stem: "A Lei Geral de Proteção de Dados (LGPD) estabelece que o tratamento de dados pessoais deve observar princípios específicos. O princípio que limita a coleta ao mínimo necessário para a finalidade informada é o da:",
      correct: "Necessidade.",
      distractors: [
        "Irrevogabilidade perpétua do consentimento.",
        "Publicidade irrestrita de dados sensíveis.",
        "Onerosidade obrigatória ao titular.",
        "Discricionariedade absoluta do controlador.",
      ],
      explanation:
        "Eliminação: 'perpétua', 'irrestrita', 'obrigatória' e 'absoluta' são termos extremos incompatíveis com a LGPD.",
    },

    // --- BLOCO ESPECÍFICO (Conhecimentos Bancários, Mercado Financeiro, Atendimento) ---
    {
      subject: "Conhecimentos Bancários",
      block: "specific",
      stem: "No Sistema Financeiro Nacional (SFN), qual órgão é o principal responsável por formular a política da moeda e do crédito, atuando como instância normativa máxima?",
      correct: "Conselho Monetário Nacional (CMN).",
      distractors: [
        "Superintendência de Seguros Privados (SUSEP).",
        "Bolsa de Valores do Brasil (B3).",
        "Secretaria da Receita Federal exclusivamente.",
        "Fundo Garantidor de Créditos (FGC).",
      ],
      explanation:
        "Eliminação: SUSEP (seguros), B3 (bolsa privada) e FGC (entidade privada garantidora) não formulam política monetária.",
    },
    {
      subject: "Conhecimentos Bancários",
      block: "specific",
      stem: "Quando o Banco Central do Brasil eleva a taxa básica de juros (Selic) em suas reuniões do COPOM, o objetivo principal de política monetária costuma ser:",
      correct:
        "Conter pressões inflacionárias desaquecendo a demanda agregada e encarecendo o crédito.",
      distractors: [
        "Estimular o consumo imediato tornando todos os empréstimos gratuitos.",
        "Eliminar completamente a arrecadação tributária federal.",
        "Substituir a moeda nacional por ativos digitais privados.",
        "Aumentar artificialmente a inflação acima do teto da meta.",
      ],
      explanation:
        "Eliminação: 'empréstimos gratuitos', 'eliminar arrecadação' e 'aumentar inflação' são absurdos econômicos.",
    },
    {
      subject: "Conhecimentos Bancários",
      block: "specific",
      stem: "Sobre o Fundo Garantidor de Créditos (FGC), qual característica protege o pequeno e médio depositante em caso de intervenção ou liquidação extrajudicial de um banco associado?",
      correct:
        "Cobertura limitada por CPF/CNPJ e por instituição financeira, respeitando o teto vigente.",
      distractors: [
        "Cobertura ilimitada para qualquer valor em ações negociadas em bolsa.",
        "Garantia exclusiva para moedas estrangeiras em espécie no exterior.",
        "Ressarcimento apenas para instituições financeiras internacionais.",
        "Isenção total de risco para criptoativos sem custódia regulada.",
      ],
      explanation:
        "Eliminação: FGC não cobre ações, criptoativos nem valores ilimitados.",
    },
    {
      subject: "Mercado Financeiro",
      block: "specific",
      stem: "O Certificado de Depósito Bancário (CDB) é um título de renda fixa emitido por bancos comerciais ou múltiplos com a finalidade principal de:",
      correct: "Captar recursos de investidores para financiar as atividades da instituição.",
      distractors: [
        "Conceder direito de voto ao aplicador nas assembleias de acionistas.",
        "Substituir o recolhimento do Imposto sobre Operações Financeiras.",
        "Garantir rentabilidade variável vinculada apenas ao preço do ouro.",
        "Eliminar a necessidade de reserva legal do Banco Central.",
      ],
      explanation:
        "Eliminação: título de dívida (renda fixa) nunca dá direito a voto (isso é ação ordinária).",
    },
    {
      subject: "Prevenção à Lavagem de Dinheiro",
      block: "specific",
      stem: "No processo de Prevenção à Lavagem de Dinheiro (PLD), a etapa em que o dinheiro ilícito é introduzido pela primeira vez no sistema financeiro formal — muitas vezes por meio de depósitos fracionados — é chamada de:",
      correct: "Colocação.",
      distractors: [
        "Consolidação tributária.",
        "Amortização constante.",
        "Securitização imobiliária.",
        "Compensação interbancária.",
      ],
      explanation:
        "Eliminação: as 3 etapas da lavagem são Colocação, Ocultação e Integração; as demais opções são operações bancárias comuns.",
    },
    {
      subject: "Atendimento e Vendas",
      block: "specific",
      stem: "No relacionamento bancário consultivo, a prática de oferecer produtos adequados ao perfil de risco, objetivos e capacidade financeira do cliente denomina-se:",
      correct: "Suitability (adequação do produto ao perfil do cliente).",
      distractors: [
        "Venda casada compulsória de seguros.",
        "Omissão deliberada de taxas administrativas.",
        "Endividamento cruzado sem análise de crédito.",
        "Transferência unilateral de risco ao consumidor.",
      ],
      explanation:
        "Eliminação: todas as outras 4 opções descrevem práticas abusivas ou ilegais.",
    },
    {
      subject: "Conhecimentos Bancários",
      block: "specific",
      stem: "Em operações de câmbio e comércio exterior, o documento que representa a ordem de pagamento emitida por um banco a pedido do importador, garantindo pagamento ao exportador mediante cumprimento de termos, é:",
      correct: "Carta de Crédito (Letter of Credit).",
      distractors: [
        "Cheque especial rotativo doméstico.",
        "Boleto de cobrança simples sem registro.",
        "Nota promissória verbal sem assinatura.",
        "Fatura de cartão de crédito pré-pago nacional.",
      ],
      explanation:
        "Eliminação: opções 'doméstico', 'verbal sem assinatura' e 'nacional' não se aplicam ao comércio exterior.",
    },
    {
      subject: "Mercado Financeiro",
      block: "specific",
      stem: "Qual é a principal diferença entre os títulos públicos Tesouro Selic (LFT) e Tesouro Prefixado (LTN)?",
      correct:
        "O Tesouro Selic tem rentabilidade pós-fixada atrelada à taxa básica de juros, enquanto o Prefixado define a taxa exata no momento da compra.",
      distractors: [
        "O Tesouro Selic é emitido apenas por bancos privados regionais.",
        "O Tesouro Prefixado nunca sofre marcação a mercado antes do vencimento.",
        "Ambos têm rentabilidade idêntica independentemente do cenário econômico.",
        "Nenhum dos dois possui garantia do Tesouro Nacional.",
      ],
      explanation:
        "Eliminação: títulos públicos são emitidos pelo Tesouro Nacional (não bancos privados) e o Prefixado sofre marcação a mercado.",
    },
    {
      subject: "Conhecimentos Bancários",
      block: "specific",
      stem: "O Pix, arranjo de pagamentos instantâneos instituído pelo Banco Central do Brasil, destaca-se operacionalmente por permitir liquidação:",
      correct: "Em tempo real, 24 horas por dia e 7 dias por semana, inclusive feriados.",
      distractors: [
        "Apenas em dias úteis bancários entre 10h e 16h.",
        "Exclusivamente entre contas do mesmo banco emissor.",
        "Com compensação mínima obrigatória de 3 dias úteis.",
        "Somente para valores superiores a dez mil reais.",
      ],
      explanation:
        "Eliminação: as restrições de horário, mesmo banco, 3 dias ou valor mínimo contrariam a natureza do pagamento instantâneo.",
    },
    {
      subject: "Atendimento e Vendas",
      block: "specific",
      stem: "A prática proibida pelo Código de Defesa do Consumidor de condicionar a aprovação de um financiamento imobiliário à contratação obrigatória de um título de capitalização da mesma instituição é:",
      correct: "Venda casada.",
      distractors: [
        "Portabilidade de crédito.",
        "Fidelização transparente.",
        "Renegociação amigável.",
        "Educação financeira ativa.",
      ],
      explanation:
        "Eliminação: todas as outras 4 alternativas têm conotação positiva/lícita, enquanto o enunciado pede uma prática proibida.",
    },
  ];

  function getCustomQuestions() {
    try {
      const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomQuestions(list) {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list));
  }

  /**
   * Mapeia uma questão para as letras A-E colocando a resposta certa
   * exatamente na letra exigida pelo gabarito Cesgranrio (anti-decoreba).
   */
  function mapQuestionToAnswerLetter(qTemplate, targetLetter) {
    const distractors = ns.shuffleArray(qTemplate.distractors).slice(0, 4);
    const options = {};
    let dIdx = 0;

    ns.LETTERS.forEach((letter) => {
      if (letter === targetLetter) {
        options[letter] = qTemplate.correct;
      } else {
        options[letter] = distractors[dIdx++];
      }
    });

    return {
      subject: qTemplate.subject || "Geral",
      block: qTemplate.block === "specific" ? "specific" : "basic",
      category: qTemplate.category || "",
      institution: qTemplate.institution || "",
      year: qTemplate.year || "",
      collection: qTemplate.collection || "",
      stem: qTemplate.stem,
      options,
      explanation:
        qTemplate.explanation ||
        "Observe termos absolutos, contradições e valores fora de escala para eliminar distratores.",
    };
  }

  function inferBlockFromSubject(subject) {
    const s = (subject || "").toLowerCase();
    const basicKeywords = [
      "portugu",
      "inglês",
      "ingles",
      "atualidade",
      "raciocínio",
      "raciocinio",
      "lógica",
      "logica",
      "matemática",
      "matematica",
      "informática",
      "informatica",
      "ética",
      "etica",
      "básico",
      "basico",
    ];
    return basicKeywords.some((kw) => s.includes(kw)) ? "basic" : "specific";
  }

  /**
   * Faz o parse de texto bruto no formato OmniDesk:
   * [COLEÇÃO: ...], [MATÉRIA: ...], [CATEGORIA: ...], [INSTITUIÇÃO: ...], [ANO: ...]
   * ? Enunciado
   * A) ... E) ...
   * = A
   * > Resolução: ...
   * Separados por ---
   */
  function parseOmniDeskText(rawText) {
    const text = (rawText || "").replace(/\r\n/g, "\n").trim();
    if (!text) return { questions: [], errors: ["Texto vazio."] };

    const rawBlocks = text
      .split(/^\s*---+\s*$/m)
      .map((b) => b.trim())
      .filter(Boolean);

    const questions = [];
    const errors = [];

    rawBlocks.forEach((blockText, idx) => {
      const lines = blockText.split("\n");
      const meta = {
        collection: "",
        subject: "",
        category: "",
        institution: "",
        year: "",
        block: "",
      };

      let stemLines = [];
      const opts = {};
      let currentOpt = null;
      let correctLetter = null;
      let explanationLines = [];
      let state = "meta"; // meta | stem | options | answer | explanation

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        const tagMatch = trimmed.match(/^\[([A-ZÀ-ÚÇ_]+)\s*:\s*(.+?)\]$/i);
        if (tagMatch && state === "meta") {
          const key = tagMatch[1].toUpperCase();
          const val = tagMatch[2].trim();
          if (key === "COLEÇÃO" || key === "COLECAO") meta.collection = val;
          else if (key === "MATÉRIA" || key === "MATERIA") meta.subject = val;
          else if (key === "CATEGORIA") meta.category = val;
          else if (key === "INSTITUIÇÃO" || key === "INSTITUICAO" || key === "BANCA")
            meta.institution = val;
          else if (key === "ANO") meta.year = val;
          else if (key === "BLOCO") meta.block = val.toLowerCase();
          continue;
        }

        if (trimmed.startsWith("?") && (state === "meta" || state === "stem")) {
          state = "stem";
          stemLines.push(trimmed.replace(/^\?\s*/, ""));
          continue;
        }

        const optMatch = trimmed.match(/^([A-E])[)\.]\s*(.+)$/i);
        if (optMatch && (state === "stem" || state === "options")) {
          state = "options";
          currentOpt = optMatch[1].toUpperCase();
          opts[currentOpt] = optMatch[2].trim();
          continue;
        }

        const ansMatch = trimmed.match(/^=\s*([A-E])\b/i);
        if (ansMatch) {
          state = "answer";
          currentOpt = null;
          correctLetter = ansMatch[1].toUpperCase();
          continue;
        }

        if (trimmed.startsWith(">")) {
          state = "explanation";
          currentOpt = null;
          explanationLines.push(
            trimmed.replace(/^>\s*(?:Resolu[cç][aã]o\s*:\s*)?/i, "")
          );
          continue;
        }

        // Continuação de linha
        if (!trimmed) continue;
        if (state === "stem") {
          stemLines.push(trimmed);
        } else if (state === "options" && currentOpt) {
          opts[currentOpt] = `${opts[currentOpt]} ${trimmed}`;
        } else if (state === "explanation") {
          explanationLines.push(trimmed);
        }
      }

      const stem = stemLines.join("\n").trim();
      const hasAllOpts = ns.LETTERS.every((l) => Boolean(opts[l]));

      if (!stem || !hasAllOpts || !correctLetter || !opts[correctLetter]) {
        errors.push(`Bloco #${idx + 1}: formato incompleto (verifique ?, A-E e = Letra).`);
        return;
      }

      const correct = opts[correctLetter];
      const distractors = ns.LETTERS.filter((l) => l !== correctLetter).map(
        (l) => opts[l]
      );

      let blockType = inferBlockFromSubject(meta.subject);
      if (meta.block.includes("espec")) blockType = "specific";
      else if (meta.block.includes("bás") || meta.block.includes("bas"))
        blockType = "basic";

      questions.push({
        subject: meta.subject || "Geral",
        block: blockType,
        category: meta.category,
        institution: meta.institution,
        year: meta.year,
        collection: meta.collection,
        stem,
        correct,
        distractors,
        explanation: explanationLines.join(" ").trim(),
      });
    });

    return { questions, errors };
  }

  /**
   * Constrói a lista completa de questões da prova (40% básicos, 60% específicos),
   * combinando banco curado, questões importadas e gerador procedural.
   */
  function buildExamContent(answerKey, config = {}) {
    const total = answerKey.length;
    const basicLimit = Math.round(total * 0.4);
    const custom = getCustomQuestions();

    if (config.onlyCustom && custom.length > 0) {
      const pool = config.shuffleCustom === false ? [...custom] : ns.shuffleArray(custom);
      return answerKey.map((correctLetter, i) => {
        const template = pool[i % pool.length];
        return mapQuestionToAnswerLetter(template, correctLetter);
      });
    }

    const allStatic = ns.shuffleArray([...custom, ...CURATED_BANK]);
    const staticBasic = allStatic.filter((q) => q.block !== "specific");
    const staticSpecific = allStatic.filter((q) => q.block === "specific");

    let bIdx = 0;
    let sIdx = 0;

    return answerKey.map((correctLetter, i) => {
      const desiredBlock = i < basicLimit ? "basic" : "specific";
      let template = null;

      if (desiredBlock === "basic" && bIdx < staticBasic.length) {
        template = staticBasic[bIdx++];
      } else if (desiredBlock === "specific" && sIdx < staticSpecific.length) {
        template = staticSpecific[sIdx++];
      }

      if (!template) {
        // Completa com gerador procedural garantindo variedade infinita
        const proc = ns.generateProceduralQuestion();
        template = { ...proc, block: desiredBlock };
      }

      return mapQuestionToAnswerLetter(template, correctLetter);
    });
  }

  ns.getCustomQuestions = getCustomQuestions;
  ns.saveCustomQuestions = saveCustomQuestions;
  ns.parseOmniDeskText = parseOmniDeskText;
  ns.buildExamContent = buildExamContent;
})(window.Simulador);
