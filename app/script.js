const roundTarget = 10;

const difficulties = {
  easy: {
    count: [1, 6],
    add: [1, 4],
    subtract: [1, 6],
    groupSizes: [3, 4],
    groups: [2, 3],
  },
  medium: {
    count: [2, 9],
    add: [1, 6],
    subtract: [3, 10],
    groupSizes: [5, 6],
    groups: [2, 3],
  },
  hard: {
    count: [4, 12],
    add: [2, 8],
    subtract: [5, 14],
    groupSizes: [6],
    groups: [2, 4],
  },
};

const modes = {
  counting: {
    makeQuestion() {
      const [min, max] = difficulties[state.difficulty].count;
      const answer = randomInt(min, max);
      const item = sample(Object.keys(itemNames));
      return {
        prompt: `有幾個${itemNames[item]}？`,
        answer,
        visual: { type: "items", item, count: answer },
        choices: makeNumberChoices(answer, Math.max(1, min - 2), max + 2),
      };
    },
  },
  addition: {
    makeQuestion() {
      const [min, max] = difficulties[state.difficulty].add;
      const left = randomInt(min, max);
      const right = randomInt(min, max);
      const answer = left + right;
      return {
        prompt: "算一算等於多少？",
        answer,
        visual: { type: "equation", left, operator: "+", right },
        choices: makeNumberChoices(answer, Math.max(1, answer - 4), answer + 4),
      };
    },
  },
  subtraction: {
    makeQuestion() {
      const [min, max] = difficulties[state.difficulty].subtract;
      const left = randomInt(min + 1, max);
      const right = randomInt(min, left);
      const answer = left - right;
      return {
        prompt: "拿走一些後還剩多少？",
        answer,
        visual: { type: "equation", left, operator: "-", right },
        choices: makeNumberChoices(answer, 0, Math.max(6, answer + 4)),
      };
    },
  },
  groups: {
    makeQuestion() {
      const difficulty = difficulties[state.difficulty];
      const groupSize = sample(difficulty.groupSizes);
      const [minGroups, maxGroups] = difficulty.groups;
      const groupCount = randomInt(minGroups, maxGroups);
      const answer = groupSize * groupCount;
      return {
        prompt: `每 ${groupSize} 個一籃，畫 ${groupCount} 籃，共幾個圈圈？`,
        answer,
        visual: { type: "groups", groupSize, groupCount, drawn: 0 },
        choices: makeNumberChoices(answer, Math.max(1, answer - groupSize), answer + groupSize),
      };
    },
  },
  shapes: {
    makeQuestion() {
      const shapePool = shapeSets[state.difficulty];
      const shape = sample(shapePool);
      return {
        prompt: "這是什麼形狀？",
        answer: shapeNames[shape],
        visual: { type: "shape", shape },
        choices: makeShapeChoices(shapeNames[shape], shapePool),
      };
    },
  },
};

const itemNames = {
  apple: "蘋果",
  strawberry: "草莓",
  fish: "小魚",
  flower: "小花",
  balloon: "氣球",
};

const shapeNames = {
  circle: "圓形",
  triangle: "三角形",
  square: "正方形",
  star: "星形",
  rectangle: "長方形",
  diamond: "菱形",
};

const shapeSets = {
  easy: ["circle", "triangle", "square", "star"],
  medium: ["circle", "triangle", "square", "star", "rectangle"],
  hard: ["circle", "triangle", "square", "star", "rectangle", "diamond"],
};

const state = {
  mode: "counting",
  difficulty: "easy",
  score: 0,
  level: 1,
  progress: 0,
  streak: 0,
  answered: false,
  completed: false,
  sound: true,
  current: null,
};

const scoreEl = document.querySelector("#score");
const streakEl = document.querySelector("#streak");
const progressTextEl = document.querySelector("#progress-text");
const progressBarEl = document.querySelector("#progress-bar");
const levelEl = document.querySelector("#level-label");
const questionEl = document.querySelector("#question");
const boardEl = document.querySelector("#visual-board");
const answersEl = document.querySelector("#answers");
const feedbackEl = document.querySelector("#feedback");
const nextButton = document.querySelector("#next-button");
const resetButton = document.querySelector("#reset-button");
const soundToggle = document.querySelector("#sound-toggle");
const modeButtons = [...document.querySelectorAll(".mode-tab")];
const difficultyButtons = [...document.querySelectorAll(".difficulty-tab")];

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => setDifficulty(button.dataset.difficulty));
});

nextButton.addEventListener("click", () => {
  if (state.completed) {
    startRound();
    return;
  }
  nextQuestion();
});

resetButton.addEventListener("click", resetGame);
soundToggle.addEventListener("click", () => {
  state.sound = !state.sound;
  soundToggle.classList.toggle("active", state.sound);
  soundToggle.setAttribute("aria-label", state.sound ? "關閉聲音" : "開啟聲音");
});

resetGame();

function setMode(mode) {
  state.mode = mode;
  modeButtons.forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  startRound();
}

function setDifficulty(difficulty) {
  state.difficulty = difficulty;
  difficultyButtons.forEach((button) => {
    const active = button.dataset.difficulty === difficulty;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  startRound();
}

function resetGame() {
  state.score = 0;
  state.streak = 0;
  startRound();
}

function startRound() {
  state.level = 1;
  state.progress = 0;
  state.completed = false;
  nextButton.textContent = "下一題";
  updateStats();
  nextQuestion();
}

function nextQuestion() {
  state.answered = false;
  state.completed = false;
  state.current = modes[state.mode].makeQuestion();
  levelEl.textContent = `第 ${state.level} 題`;
  questionEl.textContent = state.current.prompt;
  feedbackEl.textContent = "選一個答案開始吧";
  feedbackEl.className = "feedback";
  nextButton.textContent = "下一題";
  renderVisual(state.current.visual);
  renderAnswers(state.current.choices);
}

function renderVisual(visual) {
  boardEl.innerHTML = "";
  boardEl.className = "visual-board";
  if (visual.type === "items") {
    for (let index = 0; index < visual.count; index += 1) {
      boardEl.insertAdjacentHTML("beforeend", itemSvg(visual.item));
    }
  }

  if (visual.type === "equation") {
    boardEl.innerHTML = `
      <div class="equation" aria-label="${visual.left} ${visual.operator} ${visual.right}">
        <span>${visual.left}</span>
        <span>${visual.operator}</span>
        <span>${visual.right}</span>
        <span>=</span>
        <span>?</span>
      </div>
    `;
  }

  if (visual.type === "shape") {
    boardEl.innerHTML = shapeSvg(visual.shape);
  }

  if (visual.type === "groups") {
    renderGroupDrawing(visual);
  }
}

function renderGroupDrawing(visual) {
  boardEl.className = "visual-board group-board";
  const total = visual.groupSize * visual.groupCount;
  boardEl.innerHTML = `
    <div class="group-helper">
      <span>已畫</span>
      <strong id="draw-count">0 / ${total}</strong>
    </div>
    <div class="circle-group-grid" aria-label="圈圈籃子"></div>
  `;

  const grid = boardEl.querySelector(".circle-group-grid");
  for (let groupIndex = 0; groupIndex < visual.groupCount; groupIndex += 1) {
    const basket = document.createElement("section");
    basket.className = "basket";
    basket.setAttribute("aria-label", `第 ${groupIndex + 1} 籃`);
    basket.innerHTML = `<p class="basket-label">第 ${groupIndex + 1} 籃</p>`;

    const slots = document.createElement("div");
    slots.className = "circle-slots";
    for (let slotIndex = 0; slotIndex < visual.groupSize; slotIndex += 1) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "circle-slot";
      slot.setAttribute("aria-label", `畫第 ${groupIndex + 1} 籃第 ${slotIndex + 1} 個圈圈`);
      slot.addEventListener("click", () => drawCircle(slot, total));
      slots.append(slot);
    }

    basket.append(slots);
    grid.append(basket);
  }
}

function drawCircle(slot, total) {
  if (slot.classList.contains("filled") || state.answered || state.completed) return;
  slot.classList.add("filled");
  slot.textContent = "○";
  state.current.visual.drawn += 1;
  boardEl.querySelector("#draw-count").textContent = `${state.current.visual.drawn} / ${total}`;
  feedbackEl.className = "feedback";
  feedbackEl.textContent =
    state.current.visual.drawn === total ? "圈圈畫好了，選總數吧" : "很好，繼續把圈圈畫滿";
  playTone(520, 0.06);
}

function renderAnswers(choices) {
  answersEl.innerHTML = "";
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `answer-button ${typeof choice === "string" ? "shape-name" : ""}`;
    button.textContent = choice;
    button.addEventListener("click", () => checkAnswer(button, choice));
    answersEl.append(button);
  });
}

function checkAnswer(button, choice) {
  if (state.answered || state.completed) return;
  if (state.current.visual.type === "groups" && state.current.visual.drawn < state.current.answer) {
    feedbackEl.className = "feedback try";
    feedbackEl.textContent = "先把每一籃的圈圈畫滿，再選答案";
    playTone(220, 0.1);
    return;
  }
  state.answered = true;

  const correct = choice === state.current.answer;
  button.classList.add(correct ? "correct" : "wrong");
  feedbackEl.className = `feedback ${correct ? "good" : "try"}`;

  if (correct) {
    state.score += 1;
    state.streak += 1;
    state.progress += 1;
    state.level += 1;
    feedbackEl.textContent = state.streak >= 3 ? "連續答對，皇冠發光了" : "答對了，皇冠星星加一顆";
    updateStats();
    playTone(660, 0.12);

    if (state.progress >= roundTarget) {
      window.setTimeout(showCelebration, 650);
      return;
    }

    window.setTimeout(nextQuestion, 900);
    return;
  }

  state.streak = 0;
  feedbackEl.textContent = `再試一次，答案是 ${state.current.answer}`;
  updateStats();
  playTone(220, 0.16);
  window.setTimeout(nextQuestion, 1200);
}

function showCelebration() {
  state.completed = true;
  state.answered = true;
  levelEl.textContent = "完成一輪";
  questionEl.textContent = "你是今天的數學王";
  feedbackEl.className = "feedback good";
  feedbackEl.textContent = `得到 ${roundTarget} 顆皇冠星星，連續答對 ${state.streak} 題`;
  answersEl.innerHTML = "";
  nextButton.textContent = "再玩一輪";
  boardEl.innerHTML = `
    <div class="celebration">
      <svg class="celebration-crown" viewBox="0 0 140 110" role="img" aria-label="皇冠">
        <path d="M18 84 29 32l29 30 12-45 18 45 29-30 11 52z" fill="#f8be3c" stroke="#8b6514" stroke-width="7" stroke-linejoin="round"/>
        <rect x="22" y="78" width="96" height="20" rx="6" fill="#ffcf66" stroke="#8b6514" stroke-width="7"/>
        <circle cx="70" cy="18" r="8" fill="#ff7d65"/>
      </svg>
      <div>
        <p class="celebration-title">皇冠完成</p>
        <p class="celebration-subtitle">按「再玩一輪」繼續挑戰</p>
      </div>
    </div>
  `;
  playTone(880, 0.14);
  window.setTimeout(() => playTone(990, 0.14), 140);
}

function updateStats() {
  scoreEl.textContent = state.score;
  streakEl.textContent = state.streak;
  progressTextEl.textContent = `${state.progress} / ${roundTarget}`;
  progressBarEl.style.width = `${(state.progress / roundTarget) * 100}%`;
}

function makeNumberChoices(answer, min, max) {
  const choices = new Set([answer]);
  while (choices.size < 4) {
    choices.add(randomInt(min, max));
  }
  return shuffle([...choices]);
}

function makeShapeChoices(answer, pool) {
  const choices = new Set([answer]);
  const names = pool.map((shape) => shapeNames[shape]);
  while (choices.size < 4) {
    choices.add(sample(names));
  }
  return shuffle([...choices]);
}

function itemSvg(type) {
  const svgs = {
    apple: `
      <svg class="item-svg" viewBox="0 0 80 80" role="img" aria-label="蘋果">
        <path d="M42 20c8-8 15-7 21-1 10 10 4 37-15 50-4 3-12 3-16 0C13 56 7 29 17 19c6-6 13-7 21 1z" fill="#f06454" stroke="#8e3128" stroke-width="4"/>
        <path d="M40 20c2-10 8-15 17-15" fill="none" stroke="#2f8a5e" stroke-width="5" stroke-linecap="round"/>
      </svg>`,
    strawberry: `
      <svg class="item-svg" viewBox="0 0 80 80" role="img" aria-label="草莓">
        <path d="M40 72C22 55 13 38 22 26c7-9 17-5 18 0 1-5 11-9 18 0 9 12 0 29-18 46z" fill="#ef4d58" stroke="#8f2730" stroke-width="4"/>
        <path d="M27 24 40 10l13 14M40 10v17" fill="none" stroke="#2f8a5e" stroke-width="5" stroke-linecap="round"/>
        <circle cx="34" cy="39" r="2.5" fill="#ffe09c"/><circle cx="48" cy="44" r="2.5" fill="#ffe09c"/><circle cx="39" cy="55" r="2.5" fill="#ffe09c"/>
      </svg>`,
    fish: `
      <svg class="item-svg" viewBox="0 0 80 80" role="img" aria-label="小魚">
        <path d="M14 40 4 25v30z" fill="#ffb24a" stroke="#80521d" stroke-width="4"/>
        <path d="M12 40c12-18 39-21 58 0-19 21-46 18-58 0z" fill="#64a8ff" stroke="#284e85" stroke-width="4"/>
        <circle cx="54" cy="35" r="4" fill="#253041"/>
      </svg>`,
    flower: `
      <svg class="item-svg" viewBox="0 0 80 80" role="img" aria-label="小花">
        <circle cx="40" cy="40" r="10" fill="#f8be3c" stroke="#80521d" stroke-width="4"/>
        <g fill="#ff8fb1" stroke="#8f3c59" stroke-width="4">
          <circle cx="40" cy="18" r="12"/><circle cx="40" cy="62" r="12"/><circle cx="18" cy="40" r="12"/><circle cx="62" cy="40" r="12"/>
        </g>
      </svg>`,
    balloon: `
      <svg class="item-svg" viewBox="0 0 80 80" role="img" aria-label="氣球">
        <path d="M40 8c15 0 25 12 25 27 0 17-14 29-25 29S15 52 15 35C15 20 25 8 40 8z" fill="#8d6bd8" stroke="#4b367d" stroke-width="4"/>
        <path d="M40 64c-4 6-8 9-14 11" fill="none" stroke="#4b367d" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
  };
  return svgs[type];
}

function shapeSvg(shape) {
  const svgs = {
    circle: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="圓形"><circle cx="50" cy="50" r="35" fill="#5fc9a8" stroke="#1f7760" stroke-width="7"/></svg>`,
    triangle: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="三角形"><path d="M50 14 88 82H12z" fill="#ff7d65" stroke="#963d30" stroke-width="7" stroke-linejoin="round"/></svg>`,
    square: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="正方形"><rect x="18" y="18" width="64" height="64" rx="5" fill="#64a8ff" stroke="#2c609f" stroke-width="7"/></svg>`,
    star: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="星形"><path d="M50 10 61 37l29 2-22 19 7 29-25-16-25 16 7-29-22-19 29-2z" fill="#f8be3c" stroke="#8b6514" stroke-width="6" stroke-linejoin="round"/></svg>`,
    rectangle: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="長方形"><rect x="10" y="28" width="80" height="44" rx="5" fill="#ffb24a" stroke="#80521d" stroke-width="7"/></svg>`,
    diamond: `<svg class="shape-svg" viewBox="0 0 100 100" role="img" aria-label="菱形"><path d="M50 9 91 50 50 91 9 50z" fill="#8d6bd8" stroke="#4b367d" stroke-width="7" stroke-linejoin="round"/></svg>`,
  };
  return svgs[shape];
}

function playTone(frequency, duration) {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!state.sound || !AudioEngine) return;
  const audio = new AudioEngine();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  gain.gain.setValueAtTime(0.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
  oscillator.addEventListener("ended", () => audio.close());
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sample(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  return items
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);
}
