window.Simulador = window.Simulador || {};

(function (ns) {
  const LETTERS = ["A", "B", "C", "D", "E"];

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * Gera gabarito estilo Cesgranrio:
   * - Distribuição equilibrada (~20% por letra, com leve variação natural).
   * - Bloqueia 4+ letras iguais seguidas.
   * - Permite 3 letras iguais seguidas apenas com baixa probabilidade (~10% das provas),
   *   simulando a raridade real sem tornar artificialmente impossível.
   */
  function generateCesgranrioKey(total) {
    const base = Math.floor(total / 5);
    const counts = { A: base, B: base, C: base, D: base, E: base };
    const remainder = total % 5;

    const shuffledLetters = shuffleArray(LETTERS);
    for (let i = 0; i < remainder; i++) {
      counts[shuffledLetters[i]]++;
    }
    if (total >= 30) {
      counts[shuffledLetters[0]]++;
      counts[shuffledLetters[4]]--;
    }

    const pool = [];
    for (const l of LETTERS) {
      for (let i = 0; i < counts[l]; i++) pool.push(l);
    }

    const allowRareTriple = Math.random() < 0.1;
    let bestCandidate = null;

    for (let attempt = 0; attempt < 600; attempt++) {
      const key = shuffleArray(pool);
      let hasQuad = false;
      let tripleCount = 0;

      for (let i = 2; i < key.length; i++) {
        if (key[i] === key[i - 1] && key[i] === key[i - 2]) {
          tripleCount++;
          if (i >= 3 && key[i] === key[i - 3]) {
            hasQuad = true;
            break;
          }
        }
      }

      if (hasQuad) continue;
      if (!bestCandidate) bestCandidate = key;

      if (tripleCount === 0) {
        if (!allowRareTriple || attempt > 50) return key;
      } else if (allowRareTriple && tripleCount === 1) {
        return key;
      }
    }

    return bestCandidate || shuffleArray(pool);
  }

  /**
   * Calcula o radar de certezas + chutes atuais para o escopo selecionado.
   */
  function computeRadarData(questions, scope = "all") {
    const scoped =
      scope === "all"
        ? questions
        : questions.filter((q) => q.block === scope);

    const certainCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    const guessCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };

    scoped.forEach((q) => {
      if (!q.selected) return;
      if (q.locked) {
        certainCounts[q.selected]++;
      } else {
        guessCounts[q.selected]++;
      }
    });

    const target = scoped.length / 5;
    const rows = LETTERS.map((letter) => {
      const certain = certainCounts[letter];
      const guessed = guessCounts[letter];
      const combined = certain + guessed;
      const deficitCertain = +(target - certain).toFixed(1);
      const deficitRemaining = +(target - combined).toFixed(1);

      return {
        letter,
        certain,
        guessed,
        combined,
        deficitCertain,
        deficitRemaining,
      };
    });

    const priorityByRemaining = [...rows].sort(
      (a, b) => b.deficitRemaining - a.deficitRemaining
    );

    return {
      scopeTotal: scoped.length,
      target,
      rows,
      priorityLetters: priorityByRemaining.map((r) => r.letter),
      topDeficits: priorityByRemaining.slice(0, 2),
    };
  }

  /**
   * Detecta sequências de 3+ letras iguais seguidas (combinando certezas e chutes).
   */
  function detectStreaks(questions) {
    const streakIndices = new Set();
    const streaks = [];

    let runStart = 0;
    for (let i = 1; i <= questions.length; i++) {
      const prev = questions[i - 1]?.selected;
      const curr = i < questions.length ? questions[i]?.selected : null;

      if (curr && prev && curr === prev) {
        continue;
      }

      const runLength = i - runStart;
      if (prev && runLength >= 3) {
        for (let k = runStart; k < i; k++) {
          streakIndices.add(k);
        }
        streaks.push({
          letter: prev,
          startId: questions[runStart].id,
          endId: questions[i - 1].id,
          length: runLength,
        });
      }
      runStart = i;
    }

    return { streakIndices, streaks };
  }

  function wouldCreateStreak(questions, index, letter) {
    const at = (i) =>
      i >= 0 && i < questions.length ? questions[i].selected : null;
    const l1 = at(index - 1);
    const l2 = at(index - 2);
    const r1 = at(index + 1);
    const r2 = at(index + 2);

    if (l1 === letter && l2 === letter) return true;
    if (l1 === letter && r1 === letter) return true;
    if (r1 === letter && r2 === letter) return true;
    return false;
  }

  /**
   * Preenche questões pendentes distribuindo pelas letras mais deficitárias,
   * respeitando eliminações e evitando criar trincas com vizinhos.
   */
  function autoFillSmart(questions) {
    questions.forEach((q, idx) => {
      if (q.locked || q.selected) return;

      const radar = computeRadarData(questions, "all");
      const candidates = radar.priorityLetters.filter(
        (l) => !q.eliminated.has(l)
      );
      const pool = candidates.length > 0 ? candidates : radar.priorityLetters;

      const noStreakChoice = pool.find((l) => !wouldCreateStreak(questions, idx, l));
      q.selected = noStreakChoice || pool[0];
    });
  }

  /**
   * Gera diagnóstico completo após a correção da prova.
   */
  function buildPostExamReport(examState) {
    const pending = examState.questions.filter((q) => !q.locked);
    const locked = examState.questions.filter((q) => q.locked);

    let guessHits = 0;
    let expectedRandomSum = 0;
    let elimUsedCount = 0;
    let elimHits = 0;

    pending.forEach((q) => {
      const real = examState.answerKey[q.id - 1];
      const surviving = Math.max(1, 5 - q.eliminated.size);
      expectedRandomSum += 1 / surviving;

      if (q.selected === real) {
        guessHits++;
        if (q.eliminated.size > 0) elimHits++;
      }
      if (q.eliminated.size > 0 && q.selected) {
        elimUsedCount++;
      }
    });

    let certainHits = 0;
    locked.forEach((q) => {
      if (q.selected === examState.answerKey[q.id - 1]) certainHits++;
    });

    const guessRate =
      pending.length > 0 ? Math.round((guessHits / pending.length) * 100) : 0;
    const expectedBaselineRate =
      pending.length > 0
        ? Math.round((expectedRandomSum / pending.length) * 100)
        : 20;

    const userStreaks = detectStreaks(examState.questions).streaks;

    // Checa se o gabarito oficial tinha alguma trinca rara
    let officialTriples = 0;
    for (let i = 2; i < examState.answerKey.length; i++) {
      if (
        examState.answerKey[i] === examState.answerKey[i - 1] &&
        examState.answerKey[i] === examState.answerKey[i - 2]
      ) {
        officialTriples++;
      }
    }

    return {
      pendingCount: pending.length,
      guessHits,
      guessRate,
      expectedBaselineRate,
      elimUsedCount,
      elimHits,
      lockedCount: locked.length,
      certainHits,
      userStreaks,
      officialTriples,
    };
  }

  ns.LETTERS = LETTERS;
  ns.shuffleArray = shuffleArray;
  ns.generateCesgranrioKey = generateCesgranrioKey;
  ns.computeRadarData = computeRadarData;
  ns.detectStreaks = detectStreaks;
  ns.wouldCreateStreak = wouldCreateStreak;
  ns.autoFillSmart = autoFillSmart;
  ns.buildPostExamReport = buildPostExamReport;
})(window.Simulador);
