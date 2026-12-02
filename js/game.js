/**
 * Game Logic Module - 快樂學繁體字 (Happy Learn Traditional Chinese)
 * Handles all game state, audio, speech, UI rendering, and keyboard interaction.
 *
 * Imports vocabulary data, categories, and question generation from ./js/vocabulary.js.
 */

import {
  loadVocabulary,
  getVocabulary,
  getCategories,
  getStickerRewards,
  shuffleArray,
  generateQuestion,
} from "./vocabulary.js";

/**
 * =========================================================================
 * 1. VOCABULARY RESOURCE LOADING
 * Loads data/vocabulary.json into memory via the vocabulary module.
 * Falls back to embedded defaults if network/file fetch is unavailable.
 * =========================================================================
 */
let VOCABULARY_DATA = [];
let CATEGORIES_DATA = [];
let STICKER_REWARDS = [];

loadVocabulary("data/vocabulary.json").then((data) => {
  VOCABULARY_DATA = data.vocabulary;
  CATEGORIES_DATA = data.categories;
  STICKER_REWARDS = data.rewards;
});

/**
 * =========================================================================
 * 2. APPLICATION STATE
 * =========================================================================
 */
const state = {
  screen: "welcome",
  selectedCategory: "all",
  score: 0,
  streak: 0,
  earnedStickers: [],
  slowSpeech: false,
  currentWord: null,
  currentChoices: [],
  focusedChoiceIndex: -1,
  wrongChoiceIds: new Set(),
  hintLevel: 0,
  questionSolved: false,
  recentWordIds: [],
  preferredVoice: null,
};

/**
 * =========================================================================
 * 3. WEB AUDIO API SOUND SYNTHESIZER
 * =========================================================================
 */
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playCorrectSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.36);
    });
  } catch (e) {}
}

function playWrongSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.28);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  } catch (e) {}
}

function playHintSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [880, 1174.66];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.18, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.26);
    });
  } catch (e) {}
}

function playPopSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(850, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch (e) {}
}

/**
 * =========================================================================
 * 4. SPEECH SYNTHESIS (Traditional Chinese zh-TW)
 * =========================================================================
 */
function loadBestChineseVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return;
  state.preferredVoice =
    voices.find(v => v.lang === "zh-TW" && (v.name.includes("Google") || v.name.includes("Mei-Jia") || v.name.includes("Yating") || v.name.includes("HsiaoChen"))) ||
    voices.find(v => v.lang === "zh-TW") ||
    voices.find(v => v.lang.toLowerCase().startsWith("zh-hant")) ||
    voices.find(v => v.lang === "zh-HK") ||
    voices.find(v => v.lang.toLowerCase().startsWith("zh")) ||
    null;
}

if ("speechSynthesis" in window) {
  loadBestChineseVoice();
  window.speechSynthesis.onvoiceschanged = loadBestChineseVoice;
}

function speakText(text, customRate = null) {
  if (!("speechSynthesis" in window)) {
    showToast("⚠️ 您的瀏覽器不支援語音朗讀功能");
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-TW";
    if (state.preferredVoice) {
      utterance.voice = state.preferredVoice;
    }
    utterance.rate = customRate !== null ? customRate : (state.slowSpeech ? 0.62 : 0.88);
    utterance.pitch = 1.12;
    const speakBtn = document.getElementById("speakBtn");
    const speakerEmoji = document.getElementById("speakerEmoji");
    utterance.onstart = () => {
      if (speakBtn) speakBtn.classList.add("speaking-pulse");
      if (speakerEmoji) speakerEmoji.textContent = "🗣️";
    };
    utterance.onend = () => {
      if (speakBtn) speakBtn.classList.remove("speaking-pulse");
      if (speakerEmoji) speakerEmoji.textContent = "🔊";
    };
    utterance.onerror = () => {
      if (speakBtn) speakBtn.classList.remove("speaking-pulse");
      if (speakerEmoji) speakerEmoji.textContent = "🔊";
    };
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn("Speech synthesis issue:", err);
  }
}

function speakCurrentWord() {
  getAudioContext();
  if (state.currentWord) {
    speakText(state.currentWord.word);
  }
}

/**
 * =========================================================================
 * 5. CONFETTI CELEBRATION ENGINE
 * =========================================================================
 */
const confettiCanvas = document.getElementById("confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");
let confettiParticles = [];
let confettiAnimating = false;

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeConfettiCanvas);
resizeConfettiCanvas();

function launchConfetti() {
  const colors = ["#FF6B6B", "#FFD93D", "#6BCB77", "#4D96FF", "#FF922B", "#CC5DE8"];
  for (let i = 0; i < 65; i++) {
    confettiParticles.push({
      x: window.innerWidth * (0.2 + Math.random() * 0.6),
      y: window.innerHeight * 0.45,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 14 - 4,
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 14,
      shape: Math.random() > 0.4 ? "rect" : "circle"
    });
  }
  if (!confettiAnimating) {
    confettiAnimating = true;
    requestAnimationFrame(updateConfetti);
  }
}

function updateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.42;
    p.vx *= 0.98;
    p.rotation += p.vRot;
    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate((p.rotation * Math.PI) / 180);
    confettiCtx.fillStyle = p.color;
    if (p.shape === "rect") {
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
    } else {
      confettiCtx.beginPath();
      confettiCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      confettiCtx.fill();
    }
    confettiCtx.restore();
  });
  confettiParticles = confettiParticles.filter(p => p.y < confettiCanvas.height + 30);
  if (confettiParticles.length > 0) {
    requestAnimationFrame(updateConfetti);
  } else {
    confettiAnimating = false;
  }
}

/**
 * =========================================================================
 * 6. GAME LOGIC & UI RENDERING
 * =========================================================================
 */
function initCategoryButtons() {
  const container = document.getElementById("categoryButtons");
  container.innerHTML = "";
  CATEGORIES_DATA.forEach(cat => {
    const isSelected = state.selectedCategory === cat.id;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.onclick = () => {
      playPopSound();
      state.selectedCategory = cat.id;
      initCategoryButtons();
    };
    btn.className = `btn-3d bg-gradient-to-b ${cat.color} border-4 rounded-2xl p-3 flex flex-col items-center justify-center gap-1 transition-all ${isSelected ? "ring-4 ring-pink-500 scale-105 font-black" : "opacity-85 hover:opacity-100 font-bold"}`;
    btn.innerHTML = `
      <span class="text-2xl sm:text-3xl">${cat.emoji}</span>
      <span class="tc-font text-sm sm:text-base">${cat.label}</span>
    `;
    container.appendChild(btn);
  });
}

function startGame() {
  getAudioContext();
  playPopSound();
  loadBestChineseVoice();
  state.screen = "game";
  document.getElementById("welcomeScreen").classList.add("hidden");
  document.getElementById("gameScreen").classList.remove("hidden");
  const activeCat = CATEGORIES_DATA.find(c => c.id === state.selectedCategory) || CATEGORIES_DATA[0];
  document.getElementById("categoryBadge").textContent = `${activeCat.emoji} ${activeCat.label}`;
  nextQuestion();
}

function returnToMenu() {
  playPopSound();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  state.screen = "welcome";
  document.getElementById("gameScreen").classList.add("hidden");
  document.getElementById("welcomeScreen").classList.remove("hidden");
}

function getFilteredPool() {
  return getVocabulary(state.selectedCategory);
}

function nextQuestion() {
  const question = generateQuestion(state.selectedCategory, state.recentWordIds, 5);
  state.currentWord = question.target;
  state.currentChoices = question.choices;
  state.recentWordIds.push(state.currentWord.id);
  if (state.recentWordIds.length > Math.min(8, getVocabulary("all").length - 1)) {
    state.recentWordIds.shift();
  }
  state.focusedChoiceIndex = -1;
  state.wrongChoiceIds = new Set();
  state.hintLevel = 0;
  state.questionSolved = false;
  renderQuestionUI();
  setTimeout(() => {
    if (state.screen === "game" && state.currentWord) {
      speakCurrentWord();
    }
  }, 280);
}

function renderQuestionUI() {
  const banner = document.getElementById("feedbackBanner");
  if (!state.questionSolved && state.wrongChoiceIds.size === 0) {
    banner.className = "tc-font text-lg sm:text-2xl font-black text-sky-700 mb-3 text-center min-h-[2rem] flex items-center justify-center gap-2";
    banner.innerHTML = `<span>👂 請聽聲音，選出正確的繁體字！</span>`;
  }

  const hintBtn = document.getElementById("hintBtn");
  const hintBtnIcon = document.getElementById("hintBtnIcon");
  const hintBtnTitle = document.getElementById("hintBtnTitle");
  const hintBtnSub = document.getElementById("hintBtnSub");
  const revealedHintBox = document.getElementById("revealedHintBox");
  const solvedWordInfo = document.getElementById("solvedWordInfo");

  if (state.hintLevel >= 1 || state.questionSolved) {
    revealedHintBox.classList.remove("hidden");
    document.getElementById("hintEmojiDisplay").textContent = state.currentWord.emoji;
  } else {
    revealedHintBox.classList.add("hidden");
  }

  if (state.questionSolved) {
    hintBtn.classList.add("hidden");
    solvedWordInfo.classList.remove("hidden");
    document.getElementById("solvedWordText").textContent = state.currentWord.word;
    document.getElementById("nextActionRow").classList.remove("hidden");
  } else {
    hintBtn.classList.remove("hidden");
    solvedWordInfo.classList.add("hidden");
    document.getElementById("nextActionRow").classList.add("hidden");

    if (state.hintLevel === 0) {
      hintBtn.disabled = false;
      hintBtn.className = "btn-3d bg-gradient-to-b from-amber-300 to-yellow-400 border-4 border-amber-600 text-amber-950 rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-2.5 shadow-lg";
      hintBtnIcon.textContent = "💡";
      hintBtnTitle.textContent = "提示 1：顯示題目圖案";
      hintBtnSub.textContent = "按 H 鍵看提示 (1/2)";
    } else if (state.hintLevel === 1) {
      hintBtn.disabled = false;
      hintBtn.className = "btn-3d bg-gradient-to-b from-orange-300 to-amber-400 border-4 border-orange-600 text-orange-950 rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-2.5 shadow-lg";
      hintBtnIcon.textContent = "🔍";
      hintBtnTitle.textContent = "提示 2：選項顯示圖案";
      hintBtnSub.textContent = "再按 H 鍵顯示卡片圖案 (2/2)";
    } else {
      hintBtn.disabled = true;
      hintBtn.className = "bg-slate-100 border-4 border-slate-300 text-slate-500 rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-2.5 opacity-80 cursor-default";
      hintBtnIcon.textContent = "✨";
      hintBtnTitle.textContent = "已顯示全部提示";
      hintBtnSub.textContent = "對照圖案選出正確的字！";
    }
  }

  const grid = document.getElementById("choicesGrid");
  grid.innerHTML = "";
  const showCardEmojis = state.hintLevel >= 2 || state.questionSolved;

  state.currentChoices.forEach((choice, index) => {
    const isWrong = state.wrongChoiceIds.has(choice.id);
    const isCorrectAndSolved = state.questionSolved && choice.id === state.currentWord.id;
    const isDimmedOther = state.questionSolved && choice.id !== state.currentWord.id;
    const isFocused = !state.questionSolved && !isWrong && state.focusedChoiceIndex === index;

    const card = document.createElement("button");
    card.type = "button";
    card.id = `choice-card-${index}`;
    card.disabled = isWrong || state.questionSolved;
    card.onclick = () => {
      state.focusedChoiceIndex = index;
      handleChoiceSelect(index);
    };

    let stateClass = `choice-theme-${index}`;
    if (isCorrectAndSolved) {
      stateClass = "choice-correct";
    } else if (isWrong) {
      stateClass = "choice-wrong";
    } else if (isDimmedOther) {
      stateClass = `choice-theme-${index} opacity-45`;
    }

    const focusClass = isFocused ? "choice-focused" : "";

    const charLen = choice.word.length;
    const fontSizeClass =
      charLen === 1 ? "text-6xl sm:text-7xl" :
      charLen === 2 ? "text-4xl sm:text-5xl" :
      "text-3xl sm:text-4xl";

    card.className = `btn-3d ${stateClass} ${focusClass} relative rounded-3xl p-4 sm:p-5 min-h-[145px] sm:min-h-[178px] flex flex-col items-center justify-center cursor-pointer focus:outline-none`;

    card.innerHTML = `
      ${isFocused ? `<span class="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-xs font-black px-3 py-0.5 rounded-full shadow-md whitespace-nowrap">👆 按 Enter</span>` : ""}
      ${isCorrectAndSolved ? `<span class="absolute top-2 right-2.5 text-2xl sm:text-3xl">🌟</span>` : ""}
      ${isWrong ? `<span class="absolute top-2 right-2.5 text-xl sm:text-2xl">❌</span>` : ""}
      ${showCardEmojis ? `<div class="text-4xl sm:text-5xl mb-1.5 animate-pop-in select-none">${choice.emoji}</div>` : ""}
      <div class="tc-font ${fontSizeClass} font-black tracking-wide leading-tight my-1">
        ${choice.word}
      </div>
    `;
    grid.appendChild(card);
  });
}

function advanceHintLevel() {
  if (state.questionSolved || state.hintLevel >= 2) return;
  getAudioContext();
  playHintSound();
  state.hintLevel += 1;
  renderQuestionUI();
  speakCurrentWord();
}

function moveCardFocus(step) {
  if (state.questionSolved || state.currentChoices.length === 0) return;
  const total = state.currentChoices.length;
  const availableIndices = state.currentChoices
    .map((c, idx) => (!state.wrongChoiceIds.has(c.id) ? idx : -1))
    .filter(idx => idx !== -1);
  if (availableIndices.length === 0) return;
  playPopSound();
  if (state.focusedChoiceIndex === -1) {
    state.focusedChoiceIndex = step > 0 ? availableIndices[0] : availableIndices[availableIndices.length - 1];
  } else {
    let nextIdx = state.focusedChoiceIndex;
    for (let i = 0; i < total; i++) {
      nextIdx = (nextIdx + step + total) % total;
      if (!state.wrongChoiceIds.has(state.currentChoices[nextIdx].id)) {
        state.focusedChoiceIndex = nextIdx;
        break;
      }
    }
  }
  renderQuestionUI();
}

function handleChoiceSelect(index) {
  if (state.questionSolved) return;
  const chosen = state.currentChoices[index];
  if (!chosen || state.wrongChoiceIds.has(chosen.id)) return;
  getAudioContext();
  if (chosen.id === state.currentWord.id) {
    state.questionSolved = true;
    state.score += 1;
    state.streak += 1;
    updateScoreAndStickers();
    playCorrectSound();
    launchConfetti();
    const banner = document.getElementById("feedbackBanner");
    banner.className = "tc-font text-xl sm:text-3xl font-black text-emerald-600 mb-3 text-center min-h-[2rem] flex items-center justify-center gap-2 animate-pop-in";
    banner.innerHTML = `<span>🎉 太棒了！答對了：「${state.currentWord.word}」</span>`;
    renderQuestionUI();
    setTimeout(() => {
      speakText(state.currentWord.word);
    }, 350);
  } else {
    state.wrongChoiceIds.add(chosen.id);
    state.streak = 0;
    if (state.focusedChoiceIndex === index) {
      state.focusedChoiceIndex = -1;
    }
    updateScoreAndStickers();
    playWrongSound();
    const banner = document.getElementById("feedbackBanner");
    banner.className = "tc-font text-lg sm:text-2xl font-black text-rose-600 mb-3 text-center min-h-[2rem] flex items-center justify-center gap-2";
    banner.innerHTML = `<span>加油！那是「${chosen.word}」，再聽一次找找看！</span>`;
    renderQuestionUI();
    setTimeout(() => {
      speakCurrentWord();
    }, 420);
  }
}

function updateScoreAndStickers() {
  document.getElementById("scoreDisplay").textContent = state.score;
  document.getElementById("streakDisplay").textContent = state.streak;
  const targetStickersCount = Math.floor(state.score / 3);
  if (targetStickersCount > state.earnedStickers.length) {
    const nextSticker = STICKER_REWARDS[state.earnedStickers.length % STICKER_REWARDS.length];
    state.earnedStickers.push(nextSticker);
    showToast(`🎁 恭喜獲得新獎章：${nextSticker}`);
  }
  const shelf = document.getElementById("stickerShelf");
  const slots = Math.max(5, state.earnedStickers.length + 1);
  shelf.innerHTML = "";
  for (let i = 0; i < slots; i++) {
    const span = document.createElement("span");
    if (i < state.earnedStickers.length) {
      span.className = "text-xl sm:text-2xl badge-earned inline-block";
      span.textContent = state.earnedStickers[i];
      span.title = "已獲得獎章！";
    } else {
      span.className = "text-slate-300 text-base sm:text-lg";
      span.textContent = "⚪";
    }
    shelf.appendChild(span);
  }
}

function toggleSpeechSpeed() {
  playPopSound();
  state.slowSpeech = !state.slowSpeech;
  document.getElementById("speedIcon").textContent = state.slowSpeech ? "🐢" : "🐇";
  document.getElementById("speedLabel").textContent = state.slowSpeech ? "慢速" : "正常";
  if (state.screen === "game") {
    speakCurrentWord();
  }
}

let toastTimer = null;
function showToast(msg) {
  const box = document.getElementById("toastBox");
  const text = document.getElementById("toastMessage");
  text.textContent = msg;
  box.classList.remove("opacity-0");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.classList.add("opacity-0");
  }, 2600);
}

/**
 * =========================================================================
 * 7. KEYBOARD ACCESSIBILITY
 * =========================================================================
 */
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (state.screen === "welcome") {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (state.screen === "game") {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      moveCardFocus(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      moveCardFocus(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (state.questionSolved) {
        nextQuestion();
      } else if (state.focusedChoiceIndex >= 0) {
        handleChoiceSelect(state.focusedChoiceIndex);
      }
    } else if (e.key === " ") {
      e.preventDefault();
      if (!state.questionSolved && state.focusedChoiceIndex >= 0) {
        handleChoiceSelect(state.focusedChoiceIndex);
      } else {
        speakCurrentWord();
      }
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      speakCurrentWord();
    } else if (e.key.toLowerCase() === "h") {
      e.preventDefault();
      advanceHintLevel();
    } else if (e.key.toLowerCase() === "n" && state.questionSolved) {
      e.preventDefault();
      nextQuestion();
    }
  }
});

// Wire up button click listeners (inline onclick removed for ES module compatibility)
document.getElementById("homeBtn").addEventListener("click", returnToMenu);
document.getElementById("speedToggleBtn").addEventListener("click", toggleSpeechSpeed);
document.getElementById("startGameBtn").addEventListener("click", startGame);
document.getElementById("speakBtn").addEventListener("click", speakCurrentWord);
document.getElementById("hintBtn").addEventListener("click", advanceHintLevel);
document.getElementById("nextBtn").addEventListener("click", nextQuestion);

// Initialize Category Selector on Page Load
window.addEventListener("DOMContentLoaded", () => {
  initCategoryButtons();
});
