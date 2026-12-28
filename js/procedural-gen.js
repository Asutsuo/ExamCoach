window.Simulador = window.Simulador || {};

(function (ns) {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function fmtBRL(val) {
    return val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function fmtPct(val) {
    return `${val.toFixed(2).replace(".", ",")}%`;
  }

  const TEMPLATES = [
    // 1. Aumentos e Descontos Sucessivos
    function () {
      const p1 = pick([10, 15, 20, 25, 30]);
      const p2 = pick([10, 20, 30]);
      const base = pick([200, 400, 500, 800, 1000]);
      const finalVal = base * (1 + p1 / 100) * (1 - p2 / 100);
      const trapSum = base * (1 + (p1 - p2) / 100); // Erro clássico: somar/subtrair taxas direto
      const trapBothAdd = base * (1 + (p1 + p2) / 100);
      const trapOrder = base * (1 - p2 / 100) * (1 - p1 / 100);
      const trapScale = finalVal * 0.1;

      return {
        subject: "Matemática Financeira",
        block: "basic",
        stem: `Um ativo financeiro cotado inicialmente a ${fmtBRL(base)} sofreu uma valorização de ${p1}% em janeiro e, em seguida, uma desvalorização de ${p2}% em fevereiro. Qual o valor aproximado desse ativo ao final de fevereiro?`,
        correct: fmtBRL(finalVal),
        distractors: [
          fmtBRL(trapSum),
          fmtBRL(trapBothAdd),
          fmtBRL(trapOrder),
          fmtBRL(trapScale),
        ],
        explanation: `Eliminação rápida: taxas sucessivas não se somam diretamente (descarta ${fmtBRL(trapSum)}). ${fmtBRL(trapScale)} é absurdo de escala e ${fmtBRL(trapBothAdd)} ignora a queda.`,
      };
    },

    // 2. Juros Compostos vs Simples
    function () {
      const c = pick([1000, 2000, 5000, 10000]);
      const i = pick([2, 3, 4, 5, 10]);
      const t = pick([2, 3]);
      const comp = c * Math.pow(1 + i / 100, t);
      const simple = c * (1 + (i / 100) * t); // Armadilha clássica: juros simples
      const onlyInterest = comp - c;
      const wrongExp = c * Math.pow(1 + i / 100, t + 1);
      const absurdLow = c * (1 + i / 100);

      return {
        subject: "Matemática Financeira",
        block: "specific",
        stem: `Um capital de ${fmtBRL(c)} foi aplicado a juros compostos à taxa de ${i}% ao mês durante ${t} meses. Qual o montante acumulado ao final do período?`,
        correct: fmtBRL(comp),
        distractors: [
          fmtBRL(simple),
          fmtBRL(onlyInterest),
          fmtBRL(wrongExp),
          fmtBRL(absurdLow),
        ],
        explanation: `Eliminação rápida: em juros compostos o montante é sempre maior que o capital (${fmtBRL(onlyInterest)} é menor) e maior que os juros simples (${fmtBRL(simple)}).`,
      };
    },

    // 3. Probabilidade em Seleção
    function () {
      const a = randInt(4, 9);
      const b = randInt(5, 11);
      const total = a + b;
      const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));
      const g = gcd(a, total);
      const num = a / g;
      const den = total / g;

      const correct = `${num}/${den}`;
      const d1 = `${a}/${b}`; // Erro clássico: razão parte/parte
      const d2 = `${b}/${total}`; // Complemento
      const d3 = `1/${total}`;
      const d4 = `${num}/${den + 1}`;

      return {
        subject: "Probabilidade e Estatística",
        block: "basic",
        stem: `Em uma agência bancária, uma fila possui ${a} clientes prioritários e ${b} clientes convencionais. Escolhendo-se um cliente ao acaso, qual a probabilidade de ele ser prioritário?`,
        correct,
        distractors: [d1, d2, d3, d4],
        explanation: `Eliminação rápida: probabilidade nunca pode usar apenas a outra parte como denominador (${d1} se ${a}>${b} pode até passar de 1, ou ignora o total ${total}).`,
      };
    },

    // 4. Regra de Três Inversa (Produtividade)
    function () {
      const workers1 = pick([4, 6, 8, 10, 12]);
      const days1 = pick([6, 9, 12, 15]);
      const factor = pick([2, 3]);
      const workers2 = workers1 * factor;
      const days2 = (workers1 * days1) / workers2;

      const trapDirect = days1 * factor; // Erro clássico: tratar como diretamente proporcional
      const d2 = days1 + factor;
      const d3 = Math.max(1, days2 - 1);
      const d4 = workers1 + days1;

      return {
        subject: "Raciocínio Lógico",
        block: "basic",
        stem: `Uma equipe de ${workers1} analistas conclui uma auditoria em ${days1} dias. Mantendo o mesmo ritmo de trabalho, em quantos dias uma equipe com ${workers2} analistas concluiria a mesma auditoria?`,
        correct: `${days2} dias`,
        distractors: [
          `${trapDirect} dias`,
          `${d2} dias`,
          `${d3} dias`,
          `${d4} dias`,
        ],
        explanation: `Eliminação rápida: mais analistas = menos dias! Tudo que for maior ou igual a ${days1} dias (${trapDirect}, ${d2}, ${d4}) é eliminado instantaneamente.`,
      };
    },

    // 5. Média Aritmética Ponderada / Meta
    function () {
      const n1 = randInt(60, 78);
      const n2 = randInt(62, 82);
      const targetAvg = pick([75, 80, 82]);
      const needed = 3 * targetAvg - (n1 + n2);
      const simpleAvg = Math.round((n1 + n2) / 2);

      return {
        subject: "Matemática Básica",
        block: "basic",
        stem: `Um candidato obteve ${n1} pontos na 1ª etapa e ${n2} pontos na 2ª etapa de um processo seletivo. Para atingir média aritmética exata de ${targetAvg} pontos nas 3 etapas, quanto ele precisa tirar na 3ª etapa?`,
        correct: `${needed} pontos`,
        distractors: [
          `${simpleAvg} pontos`,
          `${targetAvg} pontos`,
          `${needed + 10} pontos`,
          `${Math.max(10, needed - 8)} pontos`,
        ],
        explanation: `Eliminação rápida: como as duas primeiras notas estão abaixo de ${targetAvg}, a terceira nota obrigatoriamente precisa ser maior que ${targetAvg} (descarta ${simpleAvg} e ${targetAvg}).`,
      };
    },

    // 6. Desconto Racional / Comercial Simples
    function () {
      const nom = pick([2000, 4000, 5000, 10000]);
      const d = pick([2, 3, 4]);
      const m = pick([2, 3, 4]);
      const discount = nom * (d / 100) * m;
      const net = nom - discount;

      return {
        subject: "Matemática Financeira",
        block: "specific",
        stem: `Um título com valor nominal de ${fmtBRL(nom)} foi descontado ${m} meses antes do vencimento, à taxa de desconto comercial simples de ${d}% ao mês. Qual o valor líquido recebido pelo portador?`,
        correct: fmtBRL(net),
        distractors: [
          fmtBRL(discount), // Erro: confundir desconto com valor líquido
          fmtBRL(nom + discount), // Erro: somar em vez de subtrair
          fmtBRL(nom * (1 - d / 100)), // Erro: esquecer os meses
          fmtBRL(net - 250),
        ],
        explanation: `Eliminação rápida: valor líquido em desconto é menor que o nominal (descarta ${fmtBRL(nom + discount)}) e próximo de ${fmtBRL(nom)} (descarta ${fmtBRL(discount)}, que é só o desconto).`,
      };
    },

    // 7. Variação Percentual (Lucro sobre Venda vs Custo)
    function () {
      const cost = pick([100, 200, 400, 500]);
      const markup = pick([25, 50, 60]);
      const price = cost * (1 + markup / 100);
      const marginOnSale = ((price - cost) / price) * 100;

      return {
        subject: "Matemática Financeira",
        block: "specific",
        stem: `Uma mercadoria comprada por ${fmtBRL(cost)} foi vendida por ${fmtBRL(price)}. Qual foi a margem de lucro percentual calculada sobre o PREÇO DE VENDA?`,
        correct: fmtPct(marginOnSale),
        distractors: [
          fmtPct(markup), // Armadilha clássica: calcular sobre o custo
          fmtPct(100 - marginOnSale),
          fmtPct(markup / 2),
          fmtPct(marginOnSale + 12),
        ],
        explanation: `Eliminação rápida: lucro sobre o preço de venda é sempre menor que o lucro sobre o custo (${fmtPct(markup)} já cai fora de cara).`,
      };
    },

    // 8. Sequência Lógica (PA / PG)
    function () {
      const a1 = randInt(3, 9);
      const r = randInt(4, 8);
      const seq = [a1, a1 + r, a1 + 2 * r, a1 + 3 * r];
      const targetPos = pick([10, 12, 15]);
      const ans = a1 + (targetPos - 1) * r;

      return {
        subject: "Raciocínio Lógico",
        block: "basic",
        stem: `Considere a sequência numérica (${seq.join(", ")}, ...), que mantém sempre a mesma razão de crescimento. Qual é o ${targetPos}º termo dessa sequência?`,
        correct: String(ans),
        distractors: [
          String(a1 + targetPos * r), // Erro clássico: esquecer o (n - 1)
          String(ans - r),
          String(ans + r * 2),
          String(a1 * targetPos),
        ],
        explanation: `Eliminação rápida: verifique a paridade ou o último dígito! Como a₁=${a1} e razão=${r}, você descarta rapidamente valores fora do padrão.`,
      };
    },
  ];

  function generateProceduralQuestion() {
    const tpl = pick(TEMPLATES);
    return tpl();
  }

  ns.generateProceduralQuestion = generateProceduralQuestion;
})(window.Simulador);
