/**
 * Game: Identify Traditional Chinese Characters (聽聲音，找繁體字)
 * Extracted from js/game.js per Phase 1 refactoring plan.
 *
 * Imports shared modules for audio, speech, and vocabulary.
 */

import {
  loadVocabulary,
  getVocabulary,
  getCategories,
  getStickerRewards,
  shuffleArray,
  generateQuestion,
} from "../shared/vocab.js";

import { unlockAudio, pop as playPopSound, hint as playHintSound, wrong as playWrongSound, correct as playCorrectSound } from "../shared/kids-fx.js";
import { loadBestChineseVoice, speakText } from "../shared/speech.js";

let VOCABULARY_DATA = [];
let CATEGORIES_DATA = [];
let STICKER_REWARDS = [];

loadVocabulary("../../data/vocabulary.json").then((data) => {
  VOCABULARY_DATA = data.vocabulary;
  CATEGORIES_DATA = data.categories;
  STICKER_REWARDS = data.rewards;
});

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
};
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
  unlockAudio();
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
  window.location.href = "/index.html";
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
      hintBtnSub.textContent = "按 H 鍵看提示 (1/3)";
    } else if (state.hintLevel === 1) {
      hintBtn.disabled = false;
      hintBtn.className = "btn-3d bg-gradient-to-b from-orange-300 to-amber-400 border-4 border-orange-600 text-orange-950 rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-2.5 shadow-lg";
      hintBtnIcon.textContent = "🔍";
      hintBtnTitle.textContent = "提示 2：顯示半字提示";
      hintBtnSub.textContent = "左半或右半被遮蓋 (2/3)";
    } else if (state.hintLevel === 2) {
      hintBtn.disabled = false;
      hintBtn.className = "btn-3d bg-gradient-to-b from-rose-300 to-pink-400 border-4 border-rose-600 text-rose-950 rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-2.5 shadow-lg";
      hintBtnIcon.textContent = "🐾";
      hintBtnTitle.textContent = "提示 3：選項顯示圖案";
      hintBtnSub.textContent = "再按 H 顯示卡片圖案 (3/3)";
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
  const showCardEmojis = state.hintLevel >= 3 || state.questionSolved;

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

  // Level 2 hint: show correct word with left or right half covered, next to the emoji icon
  const hintWordDisplay = document.getElementById("hintWordDisplay");
  if (!state.questionSolved && state.hintLevel >= 2) {
    const word = state.currentWord.word;
    const coverLeft = Math.random() < 0.5;
    const coverCount = Math.ceil(word.length / 2);
    let coveredWord;
    if (coverLeft) {
      coveredWord = "■".repeat(coverCount) + word.slice(coverCount);
    } else {
      coveredWord = word.slice(0, word.length - coverCount) + "■".repeat(coverCount);
    }
    hintWordDisplay.textContent = coveredWord;
    hintWordDisplay.classList.remove("hidden");
  } else {
    hintWordDisplay.classList.add("hidden");
  }
}

function advanceHintLevel() {
  if (state.questionSolved || state.hintLevel >= 3) return;
  unlockAudio();
  playHintSound();
  state.hintLevel += 1;
  renderQuestionUI();
  speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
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
  unlockAudio();
  if (chosen.id === state.currentWord.id) {
    state.questionSolved = true;
    state.score += 1;
    state.streak += 1;
    updateScoreAndStickers();
    playCorrectSound();
    const banner = document.getElementById("feedbackBanner");
    banner.className = "tc-font text-xl sm:text-3xl font-black text-emerald-600 mb-3 text-center min-h-[2rem] flex items-center justify-center gap-2 animate-pop-in";
    banner.innerHTML = `<span>🎉 太棒了！答對了：「${state.currentWord.word}」</span>`;
    renderQuestionUI();
    setTimeout(() => {
      speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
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
      speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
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
    speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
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
        speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
      }
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88);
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
document.getElementById("speakBtn").addEventListener("click", () => speakText(state.currentWord.word, state.slowSpeech ? 0.62 : 0.88));
document.getElementById("hintBtn").addEventListener("click", advanceHintLevel);
document.getElementById("nextBtn").addEventListener("click", nextQuestion);

// Initialize Category Selector on Page Load
window.addEventListener("DOMContentLoaded", () => {
  initCategoryButtons();
});

