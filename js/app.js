(function () {
  const ns = window.Simulador;
  const STATS_KEY = "scoredesk_stats_v1";
  const THEME_KEY = "scoredesk_theme";
  const WELCOME_HIDDEN_KEY = "scoredesk_welcome_hidden";
  const ACTIVE_EXAM_KEY = "scoredesk_active_exam_v1";
  const ONLY_IMPORTED_KEY = "scoredesk_only_imported";
  let importFormat = "omnidesk"; // "omnidesk" | "json"

  let clickMode = "guess"; // "guess" | "elim"
  let mainTimerId = null;
  let mainSecondsLeft = 0;
  let timerState = "idle"; // "idle" | "running" | "paused"
  let xrayTimerId = null;
  let xraySecondsLeft = 15;

  let examState = {
    total: 50,
    mode: "full", // "full" | "hybrid" | "xray"
    pass: 1, // 1 = Resolução Normal, 2 = Reta Final
    answerKey: [],
    questions: [],
    graded: false,
    focusIndex: 0,
    radarScope: "all",
    sheetFilter: "all",
  };

  let historyStats = loadHistory();

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      totalGuesses: 0,
      totalHits: 0,
      elimGuesses: 0,
      elimHits: 0,
      recentRates: [],
    };
  }

  function saveHistory() {
    localStorage.setItem(STATS_KEY, JSON.stringify(historyStats));
  }

  function applyTheme(themeName) {
    document.documentElement.setAttribute("data-theme", themeName);
    localStorage.setItem(THEME_KEY, themeName);
    const select = document.getElementById("themeSelect");
    if (select) select.value = themeName;
  }

  function formatTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updatePaceIndicator() {
    const paceEl = document.getElementById("paceIndicator");
    if (mainSecondsLeft <= 0 || examState.graded) {
      paceEl.textContent = "";
      return;
    }
    const remaining =
      examState.mode === "full" && examState.pass === 1
        ? examState.questions.filter((q) => !q.selected).length
        : examState.questions.filter((q) => !q.locked && !q.selected).length;

    if (remaining <= 0) {
      paceEl.textContent = "Todas preenchidas";
      return;
    }
    const secPerQ = Math.round(mainSecondsLeft / remaining);
    const m = Math.floor(secPerQ / 60);
    const s = secPerQ % 60;
    paceEl.textContent = `Ritmo: ${m > 0 ? m + "m " : ""}${s}s / questão`;
  }

  function stopTimers() {
    if (mainTimerId) {
      clearInterval(mainTimerId);
      mainTimerId = null;
    }
    if (xrayTimerId) {
      clearInterval(xrayTimerId);
      xrayTimerId = null;
    }
  }

  function updateTimerToggleUI() {
    const btn = document.getElementById("timerToggleBtn");
    if (!btn) return;

    if (examState.graded) {
      btn.disabled = true;
      btn.textContent = "Finalizada";
      return;
    }

    if (mainSecondsLeft <= 0 && parseInt(document.getElementById("timerPreset").value, 10) <= 0 && examState.mode !== "xray") {
      btn.classList.add("hidden");
      return;
    }

    btn.classList.remove("hidden");
    btn.disabled = false;

    if (timerState === "idle") {
      btn.textContent = "▶ Iniciar Prova";
    } else if (timerState === "running") {
      btn.textContent = "⏸ Pausar";
    } else {
      btn.textContent = "▶ Retomar";
    }
  }

  function prepareMainTimer(seconds) {
    stopTimers();
    timerState = "idle";
    const display = document.getElementById("timerDisplay");
    display.classList.remove("urgent");

    if (seconds <= 0) {
      mainSecondsLeft = 0;
      display.textContent = "Sem limite";
    } else {
      mainSecondsLeft = seconds;
      display.textContent = formatTime(mainSecondsLeft);
    }

    updateTimerToggleUI();
    updatePaceIndicator();
  }

  function startMainTimerTick() {
    if (mainTimerId) clearInterval(mainTimerId);
    if (mainSecondsLeft <= 0) return;

    const display = document.getElementById("timerDisplay");
    mainTimerId = setInterval(() => {
      if (examState.graded || timerState !== "running") {
        clearInterval(mainTimerId);
        return;
      }
      mainSecondsLeft--;
      display.textContent = formatTime(Math.max(0, mainSecondsLeft));
      updatePaceIndicator();

      if (mainSecondsLeft <= 300 && examState.mode === "full" && examState.pass === 1) {
        display.classList.add("urgent");
      } else if (mainSecondsLeft <= 60) {
        display.classList.add("urgent");
      }

      if (mainSecondsLeft <= 0) {
        clearInterval(mainTimerId);
        alert("Tempo esgotado! Vamos corrigir a prova agora.");
        gradeExam(true);
      }
    }, 1000);
  }

  function toggleMainTimer() {
    if (examState.graded) return;

    if (timerState === "idle" || timerState === "paused") {
      timerState = "running";
      startMainTimerTick();
      startXrayQuestionTimer();
    } else {
      timerState = "paused";
      stopTimers();
      startXrayQuestionTimer();
    }
    updateTimerToggleUI();
  }

  function startXrayQuestionTimer() {
    if (xrayTimerId) clearInterval(xrayTimerId);
    const label = document.getElementById("xrayTimerLabel");

    if (examState.mode !== "xray" || examState.graded) {
      label.classList.add("hidden");
      return;
    }

    label.classList.remove("hidden");
    if (timerState !== "running") {
      label.textContent =
        timerState === "idle"
          ? `Raio-X: ${xraySecondsLeft}s (aguardando início)`
          : `Raio-X: ${xraySecondsLeft}s (pausado)`;
      return;
    }

    xraySecondsLeft = 15;
    label.textContent = `Raio-X: ${xraySecondsLeft}s`;

    xrayTimerId = setInterval(() => {
      if (examState.graded || examState.mode !== "xray" || timerState !== "running") {
        clearInterval(xrayTimerId);
        return;
      }
      xraySecondsLeft--;
      label.textContent = `Raio-X: ${Math.max(0, xraySecondsLeft)}s`;
      if (xraySecondsLeft <= 0) {
        clearInterval(xrayTimerId);
        moveFocus(1);
      }
    }, 1000);
  }

  function syncModeHeaderControls() {
    const mode = document.getElementById("trainingMode").value;
    const isHybrid = mode === "hybrid";
    document.getElementById("certainPctGroup").classList.toggle("hidden", !isHybrid);
    document.getElementById("certainAccGroup").classList.toggle("hidden", !isHybrid);
  }

  function syncCustomTotalOption(selectCustom = false) {
    const totalSelect = document.getElementById("totalQ");
    const custom = ns.getCustomQuestions();
    let opt = totalSelect.querySelector('option[value="custom"]');

    if (custom.length > 0) {
      if (!opt) {
        opt = document.createElement("option");
        opt.value = "custom";
        totalSelect.prepend(opt);
      }
      opt.textContent = `Simulado Importado (${custom.length} questões)`;
      if (selectCustom) totalSelect.value = "custom";
    } else if (opt) {
      if (totalSelect.value === "custom") totalSelect.value = "50";
      opt.remove();
    }
  }

  function saveActiveExam() {
    if (!examState.questions || examState.questions.length === 0) return;
    try {
      const serializable = {
        ...examState,
        mainSecondsLeft,
        questions: examState.questions.map((q) => ({
          ...q,
          eliminated: Array.from(q.eliminated),
        })),
      };
      localStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(serializable));
    } catch {
      // ignore quota errors
    }
  }

  function restoreActiveExam() {
    try {
      const raw = localStorage.getItem(ACTIVE_EXAM_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.questions) || parsed.graded) return false;

      examState = {
        ...parsed,
        questions: parsed.questions.map((q) => ({
          ...q,
          eliminated: new Set(q.eliminated || []),
        })),
      };

      document.getElementById("trainingMode").value = examState.mode;
      syncModeHeaderControls();
      syncCustomTotalOption(false);
      document.getElementById("gradeBtn").disabled = false;
      document.getElementById("reportCard").classList.add("hidden");
      prepareMainTimer(parsed.mainSecondsLeft || 0);
      renderAll();
      return true;
    } catch {
      return false;
    }
  }

  function initSimulation() {
    stopTimers();
    syncModeHeaderControls();
    syncCustomTotalOption(false);

    const mode = document.getElementById("trainingMode").value;
    const custom = ns.getCustomQuestions();
    const rawTotalVal = document.getElementById("totalQ").value;
    const onlyCustom =
      rawTotalVal === "custom" ||
      (localStorage.getItem(ONLY_IMPORTED_KEY) === "1" && custom.length > 0);
    const total =
      rawTotalVal === "custom" && custom.length > 0
        ? custom.length
        : parseInt(rawTotalVal, 10) || 50;
    const certainPct = parseFloat(document.getElementById("certainPct").value);
    const certainAccuracy = parseFloat(
      document.getElementById("certainAccuracy").value
    );
    const timerSec = parseInt(document.getElementById("timerPreset").value, 10);

    const answerKey = ns.generateCesgranrioKey(total);
    const contentList = ns.buildExamContent(answerKey, { onlyCustom });

    let questions;
    if (mode === "hybrid") {
      const indices = ns.shuffleArray(Array.from({ length: total }, (_, i) => i));
      const certainCount = Math.round(total * certainPct);
      const certainSet = new Set(indices.slice(0, certainCount));

      questions = answerKey.map((correctLetter, idx) => {
        const isLocked = certainSet.has(idx);
        let lockedSelection = null;
        if (isLocked) {
          if (Math.random() <= certainAccuracy) {
            lockedSelection = correctLetter;
          } else {
            const others = ns.LETTERS.filter((l) => l !== correctLetter);
            lockedSelection = others[Math.floor(Math.random() * others.length)];
          }
        }
        const content = contentList[idx];
        return {
          id: idx + 1,
          locked: isLocked,
          confidence: isLocked ? "certain" : "doubt",
          selected: isLocked ? lockedSelection : null,
          eliminated: new Set(),
          subject: content.subject,
          block: content.block,
          category: content.category || "",
          institution: content.institution || "",
          year: content.year || "",
          stem: content.stem,
          options: content.options,
          explanation: content.explanation,
        };
      });
    } else {
      // Modo "full" (2 passadas) ou "xray": todas começam em branco
      questions = answerKey.map((_, idx) => {
        const content = contentList[idx];
        return {
          id: idx + 1,
          locked: false,
          confidence: "doubt",
          selected: null,
          eliminated: new Set(),
          subject: content.subject,
          block: content.block,
          category: content.category || "",
          institution: content.institution || "",
          year: content.year || "",
          stem: content.stem,
          options: content.options,
          explanation: content.explanation,
        };
      });
    }

    const firstPending = questions.findIndex((q) => !q.locked);

    examState = {
      total,
      mode,
      pass: mode === "full" ? 1 : 2,
      answerKey,
      questions,
      graded: false,
      focusIndex: firstPending >= 0 ? firstPending : 0,
      radarScope: "all",
      sheetFilter: "all",
    };

    setClickMode(mode === "xray" ? "elim" : "guess");

    document.getElementById("gradeBtn").disabled = false;
    document.getElementById("reportCard").classList.add("hidden");
    document.getElementById("filterWrongBtn").classList.add("hidden");
    document.getElementById("statLastRate").textContent = "—";
    document.getElementById("statLastRate").className = "stat-value";

    document.querySelectorAll(".radar-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.scope === "all");
    });
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === "all");
    });

    renderAll();
    xraySecondsLeft = 15;
    prepareMainTimer(timerSec);
    startXrayQuestionTimer();
  }

  function enterFinalStretch() {
    if (examState.mode !== "full" || examState.pass !== 1 || examState.graded) {
      return;
    }
    let lockedCount = 0;
    examState.questions.forEach((q) => {
      if (q.selected && q.confidence === "certain") {
        q.locked = true;
        lockedCount++;
      }
    });

    if (lockedCount === 0) {
      const ok = confirm(
        "Você não marcou nenhuma questão como 'Tenho Certeza'. Deseja ir para a Reta Final mesmo assim?"
      );
      if (!ok) return;
    }

    examState.pass = 2;
    const nextOpen = examState.questions.findIndex((q) => !q.locked);
    if (nextOpen >= 0) examState.focusIndex = nextOpen;
    renderAll();
  }

  function setClickMode(mode) {
    clickMode = mode;
    document
      .getElementById("modeGuessBtn")
      .classList.toggle("active-guess", mode === "guess");
    document
      .getElementById("modeElimBtn")
      .classList.toggle("active-elim", mode === "elim");
  }

  function toggleEliminate(q, letter) {
    if (examState.graded || q.locked) return;
    if (q.selected === letter) q.selected = null;
    if (q.eliminated.has(letter)) {
      q.eliminated.delete(letter);
    } else if (q.eliminated.size < 4) {
      q.eliminated.add(letter);
    }
    renderAll();
  }

  function selectGuess(q, letter) {
    if (examState.graded || q.locked) return;
    if (q.eliminated.has(letter)) q.eliminated.delete(letter);
    const wasSame = q.selected === letter;
    q.selected = wasSame ? null : letter;
    if (!wasSame && examState.mode === "full" && examState.pass === 1 && !q.confidenceSetByUser) {
      q.confidence = "certain";
    }
    renderAll();
  }

  function moveFocus(dir) {
    const candidates = examState.questions
      .map((q, i) => (!q.locked || examState.graded ? i : -1))
      .filter((i) => i !== -1);

    if (candidates.length === 0) return;

    const currentPos = candidates.indexOf(examState.focusIndex);
    let nextPos = currentPos + dir;
    if (nextPos < 0) nextPos = candidates.length - 1;
    if (nextPos >= candidates.length) nextPos = 0;

    examState.focusIndex = candidates[nextPos];
    renderFocusQuestion();
    renderSheet();
    startXrayQuestionTimer();
  }

  function renderPhaseBanner() {
    const textEl = document.getElementById("phaseBannerText");
    const btn = document.getElementById("enterFinalStretchBtn");
    const autoFillBtn = document.getElementById("autoFillBtn");

    if (examState.graded) {
      btn.classList.add("hidden");
      textEl.innerHTML =
        "<strong>Prova Corrigida:</strong> Revise os distratores nas questões abaixo e confira o diagnóstico no painel lateral.";
      return;
    }

    if (examState.mode === "full" && examState.pass === 1) {
      btn.classList.remove("hidden");
      autoFillBtn.classList.add("hidden");
      textEl.innerHTML =
        "<strong>Passada 1 — Resolução Normal:</strong> Responda no seu ritmo, risque absurdos e marque <em>Certeza</em> ou <em>Dúvida</em>. Quando quiser começar a chutar as restantes com o Radar Residual, clique em <strong>Ir para Reta Final</strong>.";
    } else if (examState.mode === "full" && examState.pass === 2) {
      btn.classList.add("hidden");
      autoFillBtn.classList.remove("hidden");
      textEl.innerHTML =
        "<strong>Passada 2 — Reta Final (Chute Estratégico):</strong> Suas certezas estão travadas. Use o <em>Radar Residual</em> e evite trincas (3+ seguidas) para fechar as dúvidas e em branco.";
    } else if (examState.mode === "hybrid") {
      btn.classList.add("hidden");
      autoFillBtn.classList.remove("hidden");
      textEl.innerHTML =
        "<strong>Modo Reta Final Direta:</strong> As certezas já foram simuladas. Elimine alternativas absurdas, confira o Radar Residual e preencha todas as pendentes sem deixar nada em branco.";
    } else {
      btn.classList.add("hidden");
      autoFillBtn.classList.add("hidden");
      textEl.innerHTML =
        "<strong>Modo Raio-X (15s por questão):</strong> Foque apenas em <strong>riscar 2 ou 3 alternativas obviamente erradas</strong> antes do tempo acabar. Não precisa escolher a certa!";
    }
  }

  function renderFocusQuestion() {
    const q = examState.questions[examState.focusIndex];
    if (!q) return;

    document.getElementById("focusTitle").textContent =
      `Questão em Foco — #${String(q.id).padStart(2, "0")}`;

    const meta = document.getElementById("focusMeta");
    meta.innerHTML = `
      <span class="tag">${escapeHTML(q.subject)}</span>
      <span class="tag detail">${q.block === "basic" ? "Conhec. Básicos" : "Conhec. Específicos"}</span>
      ${q.institution ? `<span class="tag">${escapeHTML(q.institution)}${q.year ? " · " + escapeHTML(q.year) : ""}</span>` : ""}
      ${
        q.locked
          ? '<span class="tag success">Certeza Travada</span>'
          : examState.mode === "full" && examState.pass === 1 && q.selected
            ? `<span class="tag ${q.confidence === "certain" ? "success" : "warning"}">${q.confidence === "certain" ? "Marcada: Certeza" : "Marcada: Dúvida"}</span>`
            : ""
      }
    `;

    document.getElementById("focusStem").textContent = q.stem;

    const optsDiv = document.getElementById("focusOptions");
    optsDiv.innerHTML = "";
    const realAnswer = examState.answerKey[q.id - 1];

    ns.LETTERS.forEach((letter) => {
      const item = document.createElement("div");
      item.className = "option-item";

      if (q.eliminated.has(letter)) item.classList.add("eliminated");
      if (q.selected === letter) item.classList.add("selected");

      if (examState.graded) {
        if (letter === realAnswer) item.classList.add("correct-opt");
        else if (q.selected === letter && q.selected !== realAnswer) {
          item.classList.add("wrong-opt");
        }
      }

      const letterBadge = document.createElement("span");
      letterBadge.className = "option-letter";
      letterBadge.textContent = letter;

      const textSpan = document.createElement("span");
      textSpan.className = "option-text";
      textSpan.textContent = q.options[letter];

      const actions = document.createElement("div");
      actions.className = "option-actions";

      if (!q.locked && !examState.graded) {
        const elimBtn = document.createElement("button");
        elimBtn.type = "button";
        elimBtn.className = "elim-btn";
        elimBtn.textContent = q.eliminated.has(letter) ? "Desfazer ✕" : "Riscar ✕";
        elimBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleEliminate(q, letter);
        });
        actions.appendChild(elimBtn);

        item.addEventListener("click", () => {
          if (clickMode === "elim") {
            toggleEliminate(q, letter);
          } else {
            selectGuess(q, letter);
          }
        });
      }

      item.appendChild(letterBadge);
      item.appendChild(textSpan);
      item.appendChild(actions);
      optsDiv.appendChild(item);
    });

    // Barra de confiança na Passada 1
    const confBar = document.getElementById("confidenceBar");
    if (examState.mode === "full" && examState.pass === 1 && !examState.graded) {
      confBar.classList.remove("hidden");
      document
        .getElementById("confCertainBtn")
        .classList.toggle("active-certain", q.confidence === "certain");
      document
        .getElementById("confDoubtBtn")
        .classList.toggle("active-doubt", q.confidence === "doubt");
    } else {
      confBar.classList.add("hidden");
    }

    const fb = document.getElementById("focusFeedback");
    if (examState.graded) {
      fb.classList.remove("hidden");
      fb.innerHTML = `<strong>Gabarito: ${realAnswer}.</strong> ${escapeHTML(q.explanation)}`;
    } else {
      fb.classList.add("hidden");
    }
  }

  function renderSheet() {
    const container = document.getElementById("answerSheet");
    container.innerHTML = "";

    const { streakIndices, streaks } = ns.detectStreaks(examState.questions);

    examState.questions.forEach((q, qIdx) => {
      const realAnswer = examState.answerKey[qIdx];
      const hasStreak = streakIndices.has(qIdx);
      const isPending = !q.locked;

      // Aplica filtro do cartão-resposta
      if (examState.sheetFilter === "pending" && !isPending) return;
      if (examState.sheetFilter === "certain" && !(q.locked || (examState.pass === 1 && q.selected && q.confidence === "certain"))) return;
      if (examState.sheetFilter === "streaks" && !hasStreak) return;
      if (examState.sheetFilter === "wrong" && (!examState.graded || q.selected === realAnswer)) return;

      const row = document.createElement("div");
      const isFocus = qIdx === examState.focusIndex;
      row.className = `q-row ${q.locked ? "locked" : "pending"} ${isFocus ? "active-focus" : ""} ${hasStreak ? "streak-warning" : ""}`;

      row.addEventListener("click", () => {
        examState.focusIndex = qIdx;
        renderFocusQuestion();
        renderSheet();
      });

      const num = document.createElement("span");
      num.className = "q-num";
      num.innerHTML = `${String(q.id).padStart(2, "0")}${hasStreak ? '<span title="Sequência de 3+ letras iguais">⚠</span>' : ""}`;
      row.appendChild(num);

      const bubblesDiv = document.createElement("div");
      bubblesDiv.className = "bubbles";

      ns.LETTERS.forEach((letter) => {
        const b = document.createElement("div");
        b.className = "bubble";
        b.textContent = letter;

        if (q.locked) {
          b.classList.add("locked-bubble");
          if (q.selected === letter) {
            if (examState.graded && q.selected !== realAnswer) {
              b.classList.add("certain-wrong");
            } else {
              b.classList.add("certain");
            }
          } else if (examState.graded && letter === realAnswer) {
            b.classList.add("missed-key");
          }
        } else {
          if (q.eliminated.has(letter)) b.classList.add("eliminated");
          if (q.selected === letter) b.classList.add("guessed");

          if (examState.graded) {
            if (letter === realAnswer && q.selected === letter) {
              b.classList.add("correct-result");
            } else if (letter === q.selected && q.selected !== realAnswer) {
              b.classList.add("wrong-result");
            } else if (letter === realAnswer) {
              b.classList.add("missed-key");
            }
          }

          b.addEventListener("click", (e) => {
            e.stopPropagation();
            examState.focusIndex = qIdx;
            if (clickMode === "elim" || e.shiftKey) {
              toggleEliminate(q, letter);
            } else {
              selectGuess(q, letter);
            }
          });

          b.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            e.stopPropagation();
            examState.focusIndex = qIdx;
            toggleEliminate(q, letter);
          });
        }

        bubblesDiv.appendChild(b);
      });

      row.appendChild(bubblesDiv);
      container.appendChild(row);
    });

    if (examState.mode === "full" && examState.pass === 1) {
      const answered = examState.questions.filter((q) => q.selected).length;
      const certainties = examState.questions.filter(
        (q) => q.selected && q.confidence === "certain"
      ).length;
      document.getElementById("pendingCounter").textContent =
        `Respondidas: ${answered}/${examState.total} (${certainties} certezas)`;
    } else {
      const pendingTotal = examState.questions.filter((q) => !q.locked).length;
      const pendingFilled = examState.questions.filter(
        (q) => !q.locked && q.selected
      ).length;
      document.getElementById("pendingCounter").textContent =
        `Pendentes preenchidas: ${pendingFilled} / ${pendingTotal}`;
    }

    const streakBadge = document.getElementById("streakSummaryBadge");
    if (streaks.length > 0) {
      streakBadge.textContent = `⚠ ${streaks.length} trinca(s)`;
      streakBadge.style.color = "var(--danger)";
    } else {
      streakBadge.textContent = "✓ Sem trincas";
      streakBadge.style.color = "var(--success)";
    }
  }

  function renderRadar() {
    const data = ns.computeRadarData(examState.questions, examState.radarScope);
    const formatRadarValue = (value) =>
      value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    document.getElementById("targetPerLetter").textContent =
      `Meta (${data.scopeTotal}q): ~${formatRadarValue(data.target)} por letra`;

    const radarDiv = document.getElementById("radarBars");
    radarDiv.innerHTML = "";

    data.rows.forEach((row) => {
      const certainPct = Math.min(100, (row.certain / data.target) * 100);
      const guessPct = Math.min(
        100 - certainPct,
        (row.guessed / data.target) * 100
      );
      const isDeficit = row.deficitRemaining >= 1.5;

      const el = document.createElement("div");
      el.className = "bar-row";
      el.innerHTML = `
        <span class="letter-badge">${row.letter}</span>
        <div class="bar-track">
          <div class="bar-fill-certain ${isDeficit ? "deficit" : ""}" style="width: ${certainPct}%"></div>
          <div class="bar-fill-guess" style="width: ${guessPct}%"></div>
        </div>
        <span class="bar-meta">${row.certain}+${row.guessed} / ${formatRadarValue(data.target)} (${row.deficitRemaining > 0 ? "-" + formatRadarValue(row.deficitRemaining) : "+" + formatRadarValue(Math.abs(row.deficitRemaining))})</span>
      `;
      radarDiv.appendChild(el);
    });

    const [top1, top2] = data.topDeficits;
    document.getElementById("recommendationBox").innerHTML = `
      <strong>Sugestão Dinâmica:</strong> Faltam vagas para <strong>${top1.letter}</strong> (saldo ${top1.deficitRemaining > 0 ? "-" + formatRadarValue(top1.deficitRemaining) : "0"}) e <strong>${top2.letter}</strong>. Priorize-as entre as opções que sobreviverem à eliminação.
    `;

    const { streaks } = ns.detectStreaks(examState.questions);
    const streakBox = document.getElementById("streakAlertBox");
    if (streaks.length > 0) {
      const desc = streaks
        .map((s) => `${s.length}× "${s.letter}" (Q${s.startId}–Q${s.endId})`)
        .join(", ");
      streakBox.classList.remove("hidden");
      streakBox.innerHTML = `<strong>Alerta de Sequência:</strong> Você formou ${desc}. Esse alerta reflete apenas a heurística do treino, não uma regra de provas oficiais.`;
    } else {
      streakBox.classList.add("hidden");
    }
  }

  function renderStatsUI() {
    const avgRate =
      historyStats.totalGuesses > 0
        ? Math.round((historyStats.totalHits / historyStats.totalGuesses) * 100)
        : 0;

    const elimRate =
      historyStats.elimGuesses > 0
        ? Math.round((historyStats.elimHits / historyStats.elimGuesses) * 100) +
          "%"
        : "—";

    const avgEl = document.getElementById("statAvgRate");
    avgEl.textContent = `${avgRate}%`;
    avgEl.className = `stat-value ${avgRate > 20 ? "good" : ""}`;

    document.getElementById("statTotalGuesses").textContent =
      historyStats.totalGuesses;
    document.getElementById("statEliminationBoost").textContent = elimRate;

    const chart = document.getElementById("historyChart");
    chart.innerHTML = "";
    const recent = historyStats.recentRates || [];
    recent.forEach((rate, i) => {
      const col = document.createElement("div");
      col.className = "history-bar-col";
      const bar = document.createElement("div");
      bar.className = `history-bar ${rate >= 25 ? "good" : rate < 20 ? "bad" : ""}`;
      bar.style.height = `${Math.max(10, Math.min(100, rate))}%`;
      bar.title = `Prova ${i + 1}: ${rate}%`;
      const lbl = document.createElement("span");
      lbl.className = "history-bar-label";
      lbl.textContent = `${rate}%`;
      col.appendChild(bar);
      col.appendChild(lbl);
      chart.appendChild(col);
    });
  }

  function renderAll() {
    renderPhaseBanner();
    renderFocusQuestion();
    renderSheet();
    renderRadar();
    renderStatsUI();
    updatePaceIndicator();
    saveActiveExam();
  }

  function gradeExam(forcedByTimer = false) {
    if (examState.graded) return;

    // Se estiver na Passada 1 da Prova Completa, trava certezas automaticamente ao corrigir
    if (examState.mode === "full" && examState.pass === 1) {
      examState.questions.forEach((q) => {
        if (q.selected && q.confidence === "certain") q.locked = true;
      });
      examState.pass = 2;
    }

    const pending = examState.questions.filter((q) => !q.locked);
    const unanswered = pending.filter((q) => !q.selected);

    if (!forcedByTimer && examState.mode !== "xray" && unanswered.length > 0) {
      const ok = confirm(
        `Ainda há ${unanswered.length} questão(ões) em branco. Este app não aplica penalidade por respostas em branco. Deseja corrigir agora?`
      );
      if (!ok) return;
    }

    stopTimers();
    timerState = "idle";
    examState.graded = true;
    document.getElementById("gradeBtn").disabled = true;
    updateTimerToggleUI();
    document.getElementById("filterWrongBtn").classList.remove("hidden");

    const report = ns.buildPostExamReport(examState);
    const totalHitsAll = report.certainHits + report.guessHits;
    const totalRateAll = Math.round((totalHitsAll / examState.total) * 100);

    const lastEl = document.getElementById("statLastRate");
    if (examState.mode === "full") {
      lastEl.textContent = `${totalHitsAll}/${examState.total} (${totalRateAll}%)`;
      lastEl.className = `stat-value ${totalRateAll >= 70 ? "good" : totalRateAll < 50 ? "bad" : ""}`;
    } else {
      lastEl.textContent = `${report.guessHits}/${report.pendingCount} (${report.guessRate}%)`;
      lastEl.className = `stat-value ${report.guessRate >= report.expectedBaselineRate ? "good" : report.guessRate < 20 ? "bad" : ""}`;
    }

    if (examState.mode !== "xray" && report.pendingCount > 0) {
      historyStats.totalGuesses += report.pendingCount;
      historyStats.totalHits += report.guessHits;
      historyStats.elimGuesses += report.elimUsedCount;
      historyStats.elimHits += report.elimHits;
      historyStats.recentRates = [
        ...(historyStats.recentRates || []),
        report.guessRate,
      ].slice(-10);
      saveHistory();
    }

    const reportCard = document.getElementById("reportCard");
    const reportContent = document.getElementById("reportContent");
    reportCard.classList.remove("hidden");

    let xrayStatsHtml = "";
    if (examState.mode === "xray") {
      let safeElims = 0;
      let killedCorrect = 0;
      pending.forEach((q) => {
        const real = examState.answerKey[q.id - 1];
        if (q.eliminated.has(real)) killedCorrect++;
        else safeElims += q.eliminated.size;
      });
      xrayStatsHtml = `
        <div class="report-item">
          <strong>Modo Raio-X:</strong> Você eliminou <strong>${safeElims}</strong> distratores corretos e riscou a resposta certa <strong>${killedCorrect}</strong> vez(es).
        </div>
      `;
    }

    // Resumo por matéria
    const bySubject = {};
    examState.questions.forEach((q, idx) => {
      const sub = q.subject || "Geral";
      if (!bySubject[sub]) bySubject[sub] = { total: 0, hits: 0 };
      bySubject[sub].total++;
      if (q.selected === examState.answerKey[idx]) bySubject[sub].hits++;
    });
    const subjectRowsHtml = Object.entries(bySubject)
      .map(([sub, st]) => {
        const pct = Math.round((st.hits / st.total) * 100);
        return `<div>• <strong>${escapeHTML(sub)}:</strong> ${st.hits}/${st.total} (${pct}%)</div>`;
      })
      .join("");

    reportContent.innerHTML = `
      ${xrayStatsHtml}
      <div class="report-item">
        <strong>Nota Geral da Prova:</strong> ${totalHitsAll} de ${examState.total} questões (${totalRateAll}%).
      </div>
      <div class="report-item">
        <strong>Desempenho por Matéria:</strong>
        <div style="margin-top: 4px; display: grid; gap: 2px">${subjectRowsHtml}</div>
      </div>
      <div class="report-item">
        <strong>Chutes vs Acaso Ajustado:</strong> Você acertou <strong>${report.guessHits}/${report.pendingCount} (${report.guessRate}%)</strong> nos chutes/dúvidas. Considerando suas eliminações, o acaso puro daria <strong>${report.expectedBaselineRate}%</strong>.
      </div>
      <div class="report-item">
        <strong>Precisão das Certezas:</strong> ${report.certainHits} de ${report.lockedCount} certezas estavam corretas.
      </div>
      <div class="report-item">
        <strong>Sequências:</strong> Você marcou ${report.userStreaks.length} trinca(s). O gabarito oficial sorteado tinha ${report.officialTriples} trinca(s) rara(s).
      </div>
    `;

    localStorage.removeItem(ACTIVE_EXAM_KEY);
    renderAll();
  }

  function setupEvents() {
    // Tema
    const savedTheme = localStorage.getItem(THEME_KEY) || "omnidesk";
    applyTheme(savedTheme);
    document.getElementById("themeSelect").addEventListener("change", (e) => {
      applyTheme(e.target.value);
    });

    // Troca inteligente de preset de cronômetro ao mudar modo
    document.getElementById("trainingMode").addEventListener("change", (e) => {
      const mode = e.target.value;
      const timerSelect = document.getElementById("timerPreset");
      if (mode === "full") {
        timerSelect.value = "10800";
      } else {
        timerSelect.value = "300";
      }
      syncModeHeaderControls();
    });

    document
      .getElementById("newExamBtn")
      .addEventListener("click", initSimulation);
    document
      .getElementById("timerToggleBtn")
      .addEventListener("click", toggleMainTimer);
    document
      .getElementById("enterFinalStretchBtn")
      .addEventListener("click", enterFinalStretch);
    document.getElementById("autoFillBtn").addEventListener("click", () => {
      if (examState.graded) return;
      ns.autoFillSmart(examState.questions);
      renderAll();
    });
    document
      .getElementById("gradeBtn")
      .addEventListener("click", () => gradeExam(false));

    document
      .getElementById("modeGuessBtn")
      .addEventListener("click", () => setClickMode("guess"));
    document
      .getElementById("modeElimBtn")
      .addEventListener("click", () => setClickMode("elim"));

    document
      .getElementById("prevPendingBtn")
      .addEventListener("click", () => moveFocus(-1));
    document
      .getElementById("nextPendingBtn")
      .addEventListener("click", () => moveFocus(1));

    // Botões de confiança (Passada 1)
    document.getElementById("confCertainBtn").addEventListener("click", () => {
      const q = examState.questions[examState.focusIndex];
      if (!q || q.locked || examState.graded) return;
      q.confidence = "certain";
      q.confidenceSetByUser = true;
      renderAll();
    });
    document.getElementById("confDoubtBtn").addEventListener("click", () => {
      const q = examState.questions[examState.focusIndex];
      if (!q || q.locked || examState.graded) return;
      q.confidence = "doubt";
      q.confidenceSetByUser = true;
      renderAll();
    });

    // Filtros do cartão
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".filter-pill")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        examState.sheetFilter = btn.dataset.filter;
        renderSheet();
      });
    });

    // Abas do Radar
    document.querySelectorAll(".radar-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".radar-tab")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        examState.radarScope = btn.dataset.scope;
        renderRadar();
      });
    });

    document
      .getElementById("resetHistoryBtn")
      .addEventListener("click", () => {
        historyStats = {
          totalGuesses: 0,
          totalHits: 0,
          elimGuesses: 0,
          elimHits: 0,
          recentRates: [],
        };
        localStorage.removeItem(STATS_KEY);
        renderStatsUI();
      });

    // Modal de Boas-Vindas
    const welcomeModal = document.getElementById("welcomeModal");
    if (localStorage.getItem(WELCOME_HIDDEN_KEY) !== "1") {
      welcomeModal.classList.remove("hidden");
    }
    document.getElementById("openWelcomeBtn").addEventListener("click", () => {
      welcomeModal.classList.remove("hidden");
    });
    document.getElementById("closeWelcomeBtn").addEventListener("click", () => {
      if (document.getElementById("dontShowWelcomeChk").checked) {
        localStorage.setItem(WELCOME_HIDDEN_KEY, "1");
      }
      welcomeModal.classList.add("hidden");
    });

    // Modal Importar (OmniDesk Texto Bruto / JSON)
    const importModal = document.getElementById("importModal");
    const importTextarea = document.getElementById("importTextarea");
    const importStatus = document.getElementById("importPreviewStatus");
    const importHint = document.getElementById("importFormatHint");
    const onlyImportedChk = document.getElementById("onlyImportedChk");

    function updateImportPreview() {
      const raw = importTextarea.value.trim();
      if (!raw) {
        const savedCount = ns.getCustomQuestions().length;
        importStatus.textContent =
          savedCount > 0 ? `${savedCount} questão(ões) salva(s) atualmente` : "";
        return;
      }
      if (importFormat === "omnidesk") {
        const { questions, errors } = ns.parseOmniDeskText(raw);
        importStatus.textContent = `${questions.length} questão(ões) reconhecida(s)${errors.length ? ` (${errors.length} aviso(s))` : ""}`;
      } else {
        try {
          const parsed = JSON.parse(raw);
          importStatus.textContent = Array.isArray(parsed)
            ? `${parsed.length} item(ns) JSON válido(s)`
            : "JSON precisa ser um array";
        } catch {
          importStatus.textContent = "JSON inválido";
        }
      }
    }

    document.querySelectorAll("#importFormatTabs .radar-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("#importFormatTabs .radar-tab")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        importFormat = btn.dataset.format;
        importHint.innerHTML =
          importFormat === "omnidesk"
            ? 'Cole seu simulado completo no formato do OmniDesk (<code>[MATÉRIA: ...]</code>, <code>? enunciado</code>, <code>A) ... E)</code>, <code>= A</code>, <code>&gt; Resolução:</code> separados por <code>---</code>). As alternativas serão embaralhadas para evitar decoreba.'
            : 'Cole um array JSON no formato: <code>[{"subject":"Português","block":"basic","stem":"...","correct":"Texto certa","distractors":["E1","E2","E3","E4"],"explanation":"..."}]</code>';
        updateImportPreview();
      });
    });

    importTextarea.addEventListener("input", updateImportPreview);

    document.getElementById("importFileInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importTextarea.value = String(reader.result || "");
        if (file.name.endsWith(".json")) {
          document.querySelector('#importFormatTabs [data-format="json"]').click();
        } else {
          document.querySelector('#importFormatTabs [data-format="omnidesk"]').click();
        }
        updateImportPreview();
      };
      reader.readAsText(file, "UTF-8");
    });

    document.getElementById("openImportBtn").addEventListener("click", () => {
      onlyImportedChk.checked = localStorage.getItem(ONLY_IMPORTED_KEY) !== "0";
      updateImportPreview();
      importModal.classList.remove("hidden");
    });
    document.getElementById("closeImportBtn").addEventListener("click", () => {
      importModal.classList.add("hidden");
    });
    document
      .getElementById("clearImportedBtn")
      .addEventListener("click", () => {
        ns.saveCustomQuestions([]);
        localStorage.removeItem(ONLY_IMPORTED_KEY);
        importTextarea.value = "";
        syncCustomTotalOption(false);
        updateImportPreview();
        alert("Questões importadas removidas.");
      });
    document.getElementById("saveImportBtn").addEventListener("click", () => {
      try {
        const raw = importTextarea.value.trim();
        let parsed = [];
        if (importFormat === "omnidesk") {
          const res = ns.parseOmniDeskText(raw);
          if (res.questions.length === 0) {
            throw new Error(
              res.errors[0] || "Nenhuma questão válida encontrada no texto."
            );
          }
          parsed = res.questions;
        } else {
          parsed = JSON.parse(raw);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error("O JSON deve ser um array não vazio.");
          }
          const valid = parsed.every(
            (item) =>
              item.stem &&
              item.correct &&
              Array.isArray(item.distractors) &&
              item.distractors.length >= 4
          );
          if (!valid) {
            throw new Error(
              "Cada questão precisa de stem, correct e 4 distractors."
            );
          }
        }

        ns.saveCustomQuestions(parsed);
        localStorage.setItem(ONLY_IMPORTED_KEY, onlyImportedChk.checked ? "1" : "0");
        syncCustomTotalOption(onlyImportedChk.checked);
        importModal.classList.add("hidden");
        initSimulation();
        alert(
          `${parsed.length} questão(ões) importada(s) e carregada(s) na nova prova!`
        );
      } catch (err) {
        alert("Erro ao importar: " + err.message);
      }
    });

    // Atalhos de teclado
    document.addEventListener("keydown", (e) => {
      if (
        !importModal.classList.contains("hidden") ||
        !welcomeModal.classList.contains("hidden")
      ) {
        return;
      }
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

      const key = e.key.toUpperCase();
      const mapNum = { 1: "A", 2: "B", 3: "C", 4: "D", 5: "E" };
      const letter = ns.LETTERS.includes(key) ? key : mapNum[key];

      if (letter) {
        const q = examState.questions[examState.focusIndex];
        if (!q || q.locked || examState.graded) return;
        if (e.shiftKey || clickMode === "elim") {
          toggleEliminate(q, letter);
        } else {
          selectGuess(q, letter);
        }
      } else if (e.key === "ArrowRight") {
        moveFocus(1);
      } else if (e.key === "ArrowLeft") {
        moveFocus(-1);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    if (!restoreActiveExam()) {
      initSimulation();
    }
  });
})();
