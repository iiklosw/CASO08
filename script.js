const INITIAL_GOALS = [
    { id: 1, title: "Fone Gamer Sem Fio", target: 250, saved: 100 },
    { id: 2, title: "Reserva de Emergência Jovem", target: 500, saved: 150 }
  ];
  
  const QUIZ_QUESTIONS = [
    {
      id: "q1",
      question: "Qual é a regra de ouro antes de comprar algo caro por impulso?",
      options: [
        "Esperar 48h para avaliar se é necessidade real",
        "Parcelar no maior número de vezes possível"
      ],
      answerIdx: 0
    },
    {
      id: "q2",
      question: "O que são juros compostos nos investimentos?",
      options: [
        "Taxa cobrada apenas em contas correntes",
        "Rendimento calculado sobre o valor inicial + lucros acumulados"
      ],
      answerIdx: 1
    },
    {
      id: "q3",
      question: "Na regra 50-30-20, os 20% devem ir para:",
      options: [
        "Lanches e jogos online",
        "Poupança, metas e investimentos"
      ],
      answerIdx: 1
    }
  ];
  
  const BADGES = [
    { id: "b1", code: "01", title: "Primeiro Depósito", rule: "Guarde dinheiro em um cofrinho", check: (s) => s.depositsCount >= 1 },
    { id: "b2", code: "MT", title: "Meta Conquistada", rule: "Complete 100% de um cofrinho", check: (s) => s.goals.some(g => g.saved >= g.target) },
    { id: "b3", code: "JC", title: "Mente Investidora", rule: "Use o simulador de juros compostos", check: (s) => s.simUsed },
    { id: "b4", code: "QZ", title: "Mestre das Finanças", rule: "Acerte todas as perguntas do Quiz", check: (s) => s.solvedQuizzes.length >= 3 }
  ];
  
  const defaultState = {
    balance: 250,
    score: 100,
    goals: INITIAL_GOALS,
    depositsCount: 0,
    simUsed: false,
    solvedQuizzes: []
  };
  
  let state = JSON.parse(localStorage.getItem("finteen_state")) || defaultState;
  
  function saveState() {
    localStorage.setItem("finteen_state", JSON.stringify(state));
  }
  
  function formatBRL(val) {
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  
  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    updateSimulatorValues(25);
    renderAll();
  });
  
  function bindEvents() {
    document.getElementById("btn-start").addEventListener("click", () => {
      document.getElementById("splash-screen").classList.add("dismissed");
    });
  
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        navigateTo(btn.dataset.screen, btn.dataset.title);
      });
    });
  
    document.getElementById("btn-add-allowance").addEventListener("click", () => {
      state.balance += 100;
      saveState();
      renderAll();
      showToast("+R$ 100,00 de mesada adicionados ao saldo!");
    });
  
    document.getElementById("btn-toggle-goal-form").addEventListener("click", () => {
      document.getElementById("new-goal-form").classList.toggle("hidden");
    });
  
    document.getElementById("new-goal-form").addEventListener("submit", handleCreateGoal);
  
    const slider = document.getElementById("sim-weekly-slider");
    slider.addEventListener("input", (e) => {
      updateSimulatorValues(Number(e.target.value));
    });
  
    document.getElementById("btn-commit-saving").addEventListener("click", () => {
      const weekly = Number(slider.value);
      state.balance += weekly;
      state.score += 25;
      state.simUsed = true;
      saveState();
      renderAll();
      showToast(`Economia semanal de ${formatBRL(weekly)} aplicada! +25 pts`);
    });
  }
  
  function navigateTo(screenId, title) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  
    document.getElementById(screenId).classList.add("active");
    const nav = document.querySelector(`.nav-btn[data-screen="${screenId}"]`);
    if (nav) {
      nav.classList.add("active");
      document.getElementById("header-title").textContent = title || nav.dataset.title;
    }
  }
  
  function renderAll() {
    document.getElementById("hud-score").textContent = state.score;
    document.getElementById("wallet-balance").textContent = formatBRL(state.balance);
    renderGoals();
    renderQuiz();
    renderAchievements();
  }
  
  function renderGoals() {
    const list = document.getElementById("goals-list");
    list.innerHTML = state.goals.map(goal => {
      const pct = Math.min(Math.round((goal.saved / goal.target) * 100), 100);
      const isDone = goal.saved >= goal.target;
  
      return `
        <article class="goal-card ${isDone ? "completed" : ""}">
          <div class="goal-top">
            <h4>${goal.title}</h4>
            <span class="goal-pct">${isDone ? "META BATIDA ✓" : `${pct}%`}</span>
          </div>
          <p class="goal-amounts">${formatBRL(goal.saved)} guardados de ${formatBRL(goal.target)}</p>
          <div class="goal-track">
            <div class="goal-fill" style="width: ${pct}%"></div>
          </div>
          <div class="goal-actions">
            <button class="btn-deposit" onclick="depositToGoal(${goal.id}, 25)" ${isDone ? "disabled" : ""}>
              + R$ 25,00
            </button>
            <button class="btn-deposit" onclick="depositToGoal(${goal.id}, 50)" ${isDone ? "disabled" : ""}>
              + R$ 50,00
            </button>
          </div>
        </article>
      `;
    }).join("");
  }
  
  function depositToGoal(goalId, amount) {
    if (state.balance < amount) {
      return showToast("Saldo insuficiente! Receba sua mesada ou complete missões.");
    }
  
    const goal = state.goals.find(g => g.id === goalId);
    if (!goal || goal.saved >= goal.target) return;
  
    state.balance -= amount;
    goal.saved = Math.min(goal.target, goal.saved + amount);
    state.depositsCount += 1;
    state.score += 15;
  
    if (goal.saved >= goal.target) {
      state.score += 50;
      showToast(`PARABÉNS! Meta "${goal.title}" concluída! (+50 pts)`);
    } else {
      showToast(`${formatBRL(amount)} guardados em "${goal.title}"! (+15 pts)`);
    }
  
    saveState();
    renderAll();
  }
  
  function handleCreateGoal(e) {
    e.preventDefault();
    const title = document.getElementById("goal-name-input").value.trim();
    const target = Number(document.getElementById("goal-target-input").value);
  
    if (!title || target < 20) return;
  
    state.goals.unshift({
      id: Date.now(),
      title,
      target,
      saved: 0
    });
  
    e.target.reset();
    e.target.classList.add("hidden");
    saveState();
    renderGoals();
    showToast(`Cofrinho "${title}" criado com sucesso!`);
  }
  
  function updateSimulatorValues(weeklyAmount) {
    document.getElementById("sim-weekly-val").textContent = `${formatBRL(weeklyAmount)} / semana`;
  
    const weeks = 52;
    const totalSpent = weeklyAmount * weeks;
    const monthlyRate = 0.01;
    const monthlyContribution = weeklyAmount * 4.333;
    const investedTotal = monthlyContribution * ((Math.pow(1 + monthlyRate, 12) - 1) / monthlyRate);
    const yieldBonus = Math.max(0, investedTotal - totalSpent);
  
    document.getElementById("sim-spent-total").textContent = formatBRL(totalSpent);
    document.getElementById("sim-invested-total").textContent = formatBRL(investedTotal);
    document.getElementById("sim-yield-bonus").textContent = `+${formatBRL(yieldBonus)} de rendimento`;
  }
  
  function renderQuiz() {
    const list = document.getElementById("quiz-list");
    list.innerHTML = QUIZ_QUESTIONS.map(q => {
      const isSolved = state.solvedQuizzes.includes(q.id);
      return `
        <div class="quiz-card">
          <h4>${q.question}</h4>
          <div class="quiz-options">
            ${q.options.map((opt, idx) => `
              <button
                class="quiz-opt-btn ${isSolved && idx === q.answerIdx ? "correct" : ""}"
                onclick="answerQuiz('${q.id}', ${idx}, ${q.answerIdx})"
                ${isSolved ? "disabled" : ""}
              >
                ${opt}
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }).join("");
  }
  
  function answerQuiz(qId, selectedIdx, correctIdx) {
    if (state.solvedQuizzes.includes(qId)) return;
  
    if (selectedIdx === correctIdx) {
      state.solvedQuizzes.push(qId);
      state.balance += 50;
      state.score += 30;
      saveState();
      renderAll();
      showToast("Resposta certa! +R$ 50,00 na carteira e +30 pts!");
    } else {
      showToast("Quase lá! Tente analisar a outra alternativa.");
    }
  }
  
  function renderAchievements() {
    let badge = "NÍVEL 1 • POUPADOR INICIANTE";
    let title = "Guardião da Mesada";
    let hint = `Faltam ${Math.max(200 - state.score, 0)} pts para o Nível 2.`;
    let pct = Math.min((state.score / 200) * 100, 100);
  
    if (state.score >= 200 && state.score < 350) {
      badge = "NÍVEL 2 • ESTRATEGISTA FINANCEIRO";
      title = "Investidor Consciente";
      hint = `Faltam ${350 - state.score} pts para o Nível Máximo.`;
      pct = ((state.score - 200) / 150) * 100;
    } else if (state.score >= 350) {
      badge = "NÍVEL 3 • MESTRE FINTEEN";
      title = "Magnata dos Cofrinhos";
      hint = "Você dominou todas as habilidades financeiras!";
      pct = 100;
    }
  
    document.getElementById("investor-tier-badge").textContent = badge;
    document.getElementById("investor-tier-title").textContent = title;
    document.getElementById("investor-tier-hint").textContent = hint;
    document.getElementById("investor-tier-bar").style.width = `${pct}%`;
  
    const totalSaved = state.goals.reduce((acc, g) => acc + g.saved, 0);
    const goalsDone = state.goals.filter(g => g.saved >= g.target).length;
  
    document.getElementById("stat-total-saved").textContent = formatBRL(totalSaved);
    document.getElementById("stat-goals-done").textContent = goalsDone;
    document.getElementById("stat-quiz-done").textContent = `${state.solvedQuizzes.length}/${QUIZ_QUESTIONS.length}`;
  
    document.getElementById("badges-grid").innerHTML = BADGES.map(b => {
      const unlocked = b.check(state);
      return `
        <div class="badge-card ${unlocked ? "unlocked" : "locked"}">
          <div class="badge-code">${unlocked ? b.code : "—"}</div>
          <h4>${b.title}</h4>
          <p>${b.rule}</p>
        </div>
      `;
    }).join("");
  }
  
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("visible");
    setTimeout(() => toast.classList.remove("visible"), 2400);
  }