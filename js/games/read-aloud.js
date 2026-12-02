/**
 * Game: Read Aloud - Mandarin Pronunciation Practice (讀出來！)
 * Kid sees a Traditional Chinese character + meaning image, listens to correct
 * pronunciation, then reads aloud. Web Speech API grades pronunciation.
 *
 * Imports shared modules for audio, speech, and vocabulary.
 */

import {
  loadVocabulary,
  getVocabulary,
  getStickerRewards,
  shuffleArray,
} from "../../shared/vocab.js";

import { unlockAudio, pop as playPopSound, wrong as playWrongSound, correct as playCorrectSound } from "../../shared/kids-fx.js";
import { loadBestChineseVoice, speakText } from "../../shared/speech.js";

/**
 * =========================================================================
 * 1. VOCABULARY RESOURCE LOADING
 * =========================================================================
 */
let VOCABULARY_DATA = [];
let STICKER_REWARDS = [];

loadVocabulary("../../data/vocabulary.json").then((data) => {
  VOCABULARY_DATA = data.vocabulary;
  STICKER_REWARDS = data.rewards;
  initRound();
});

/**
 * =========================================================================
 * 2. APPLICATION STATE
 * =========================================================================
 */
const state = {
  screen: "menu", // "menu" | "playing" | "result"
  selectedWord: null,
  score: 0,
  streak: 0,
  earnedStickers: [],
  slowSpeech: false,
  isListening: false,
  recognition: null,
  recentWordIds: [],
  currentRound: 1,
  pronunciationScore: 0,
};

const WORDS_PER_ROUND = 5;

// Image/emoji mapping for each word (visual meaning hint)
const WORD_IMAGES = {
  "貓": "🐱", "狗": "🐶", "魚": "🐟", "鳥": "🐦", "大象": "🐘", "兔子": "🐰",
  "蝴蝶": "🦋", "獅子": "🦁", "猴子": "🐵", "熊貓": "🐼", "烏龜": "🐢", "青蛙": "🐸",
  "蘋果": "🍎", "香蕉": "🍌", "西瓜": "🍉", "草莓": "🍓", "牛奶": "🥛", "麵包": "🍞",
  "雞蛋": "🥚", "蛋糕": "🎂", "冰淇淋": "🍦", "葡萄": "🍇", "橘子": "🍊",
  "太陽": "☀️", "月亮": "🌙", "星星": "⭐", "水": "💧", "火": "🔥", "樹": "🌳",
  "花": "🌸", "雲": "☁️", "雨": "🌧️", "山": "⛰️", "彩虹": "🌈",
  "車": "🚗", "飛機": "✈️", "船": "⛵", "房子": "🏠", "書": "📖",
  "愛心": "❤️", "快樂": "😄", "時鐘": "⏰", "雨傘": "☂️", "氣球": "🎈", "火箭": "🚀",
};

// Meaning text for each word
const WORD_MEANINGS = {
  "貓": "小型寵物貓咪", "狗": "忠實的狗狗", "魚": "在水中游動", "鳥": "在天空飛翔",
  "大象": "有長鼻子的大動物", "兔子": "長耳朵的小動物", "蝴蝶": "美麗的昆蟲",
  "獅子": "獸中之王", "猴子": "愛模仿的動物", "熊貓": "黑白色的熊", "烏龜": "背殼的動物",
  "青蛙": "會跳躍的兩棲動物", "蘋果": "圓形水果", "香蕉": "彎曲水果", "西瓜": "大的夏天水果",
  "草莓": "紅色小水果", "牛奶": "白色飲料", "麵包": "烘焙食品", "雞蛋": "早餐食品",
  "蛋糕": "慶祝食品", "冰淇淋": "冷凍甜點", "葡萄": "小串水果", "橘子": "橙色水果",
  "太陽": "天上的光球", "月亮": "夜晚的衛星", "星星": "夜空的亮點", "水": "生命之源",
  "火": "溫暖的元素", "樹": "有葉子的植物", "花": "美麗的植物", "雲": "天上的雲朵",
  "雨": "從天而降的水", "山": "高大的地形", "彩虹": "雨後的彩色橋",
  "車": "有輪子的交通工具", "飛機": "在天空飛行的工具", "船": "在水上航行的工具",
  "房子": "人類居住的地方", "書": "閱讀的載體", "愛心": "愛的象徵", "快樂": "開心的感覺",
  "時鐘": "顯示時間的工具", "雨傘": "擋雨的工具", "氣球": "漂浮的球", "火箭": "飛向太空的工具",
};


/**
 * =========================================================================
 * 3. GAME LOGIC
 * =========================================================================
 */
function initRound() {
  state.screen = "playing";
  state.currentRound = 1;
  state.score = 0;
  state.streak = 0;
  state.earnedStickers = [];
  state.recentWordIds = [];
  state.pronunciationScore = 0;
  updateScoreDisplay();
  updateStickerShelf();
  pickNextWord();
  const listeningBanner = document.getElementById("listeningBanner");
  if (listeningBanner) listeningBanner.classList.add("hidden");
  const unsupported = document.getElementById("unsupportedNotice");
  if (unsupported) unsupported.classList.add("hidden");
  const resultBanner = document.getElementById("resultBanner");
  if (resultBanner) resultBanner.classList.add("hidden");
}

function pickNextWord() {
  const pool = getVocabulary("all");
  let candidates = pool.filter(w => !state.recentWordIds.includes(w.id));
  if (candidates.length === 0) {
    state.recentWordIds = [];
    candidates = pool;
  }
  const word = candidates[Math.floor(Math.random() * candidates.length)];
  state.selectedWord = word;
  state.recentWordIds.push(word.id);
  if (state.recentWordIds.length > Math.min(8, pool.length - 1)) {
    state.recentWordIds.shift();
  }
  document.getElementById("roundDisplay").textContent = state.currentRound;
  renderWordCard(word);
  setTimeout(() => {
    speakText(word.word, state.slowSpeech ? 0.62 : 0.88);
  }, 300);
}

function renderWordCard(word) {
  const charDisplay = document.getElementById("charDisplay");
  const charImage = document.getElementById("charImage");
  const meaningHint = document.getElementById("meaningHint");
  const emoji = WORD_IMAGES[word.word] || "📝";
  const meaning = WORD_MEANINGS[word.word] || word.word;
  charDisplay.textContent = word.word;
  charImage.textContent = emoji;
  charDisplay.classList.remove("char-pop-in");
  charImage.classList.remove("char-pop-in");
  meaningHint.classList.remove("meaning-fade");
  requestAnimationFrame(() => {
    charDisplay.classList.add("char-pop-in");
    charImage.classList.add("char-pop-in");
    meaningHint.textContent = `${word.word} - ${meaning}`;
    meaningHint.classList.add("meaning-fade");
  });
}

function listenToWord() {
  unlockAudio();
  playPopSound();
  if (!state.selectedWord) return;
  speakText(state.selectedWord.word, state.slowSpeech ? 0.62 : 0.88);
}

function startRecording() {
  if (state.isListening) return;
  unlockAudio();
  playPopSound();
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    document.getElementById("unsupportedNotice").classList.remove("hidden");
    return;
  }
  state.isListening = true;
  const recordBtn = document.getElementById("recordBtn");
  const recordIcon = document.getElementById("recordIcon");
  const recordText = document.getElementById("recordText");
  const recordSub = document.getElementById("recordSub");
  const listeningBanner = document.getElementById("listeningBanner");
  recordBtn.classList.add("record-btn-recording");
  recordIcon.textContent = "🔴";
  recordText.textContent = "請大聲讀出...";
  recordSub.textContent = "按 Space 鍵停止";
  recordBtn.classList.add("listening-pulse");
  listeningBanner.classList.remove("hidden");
  state.recognition = new SpeechRecognition();
  state.recognition.lang = "zh-TW";
  state.recognition.interimResults = true;
  state.recognition.maxAlternatives = 3;
  let finalTranscript = "";
  state.recognition.onstart = () => {
    state.isListening = true;
  };
  state.recognition.onresult = (event) => {
    let interimTranscript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript;
      } else {
        interimTranscript += transcript;
      }
    }
    if (interimTranscript) {
      recordSub.textContent = interimTranscript;
    }
  };
  state.recognition.onend = () => {
    state.isListening = false;
    recordBtn.classList.remove("record-btn-recording", "listening-pulse");
    recordIcon.textContent = "🎤";
    recordText.textContent = "讀出這個字";
    recordSub.textContent = "按 Space 鍵開始";
    listeningBanner.classList.add("hidden");
    if (finalTranscript) {
      gradePronunciation(finalTranscript.trim());
    }
  };
  state.recognition.onerror = (event) => {
    console.warn("Speech recognition error:", event.error);
    state.isListening = false;
    recordBtn.classList.remove("record-btn-recording", "listening-pulse");
    recordIcon.textContent = "🎤";
    recordText.textContent = "讀出這個字";
    recordSub.textContent = "按 Space 鍵開始";
    listeningBanner.classList.add("hidden");
  };
  state.recognition.start();
}

function stopRecording() {
  if (state.recognition && state.isListening) {
    state.recognition.stop();
  }
}

function gradePronunciation(transcript) {
  const target = state.selectedWord.word;
  const score = calculateSimilarity(transcript, target);
  state.pronunciationScore = score;
  if (score >= 80) {
    state.score += 10;
    state.streak += 1;
    playCorrectSound();
  } else {
    state.streak = 0;
    playWrongSound();
  }
  const targetStickers = Math.floor(state.score / 30);
  if (targetStickers > state.earnedStickers.length) {
    const nextSticker = STICKER_REWARDS[state.earnedStickers.length % STICKER_REWARDS.length];
    state.earnedStickers.push(nextSticker);
  }
  updateScoreDisplay();
  updateStickerShelf();
  showResult(score, target, transcript);
}

function calculateSimilarity(transcript, target) {
  if (!transcript || !target) return 0;
  const t1 = transcript.toLowerCase().replace(/\s+/g, "");
  const t2 = target.toLowerCase().replace(/\s+/g, "");
  if (t1 === t2) return 100;
  let matches = 0;
  const longer = t1.length > t2.length ? t1 : t2;
  const shorter = t1.length > t2.length ? t2 : t1;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++;
  }
  return Math.round((matches / longer.length) * 100);
}

function showResult(score, target, transcript) {
  const resultBanner = document.getElementById("resultBanner");
  const resultIcon = document.getElementById("resultIcon");
  const resultMessage = document.getElementById("resultMessage");
  const resultScore = document.getElementById("resultScore");
  const nextRoundBtn = document.getElementById("nextRoundBtn");
  resultBanner.classList.remove("hidden");
  resultBanner.classList.add("result-celebrate");
  if (score >= 90) {
    resultIcon.textContent = "🌟";
    resultMessage.textContent = "完美發音！太棒了！";
    resultScore.className = "tc-font text-lg sm:text-xl font-black text-emerald-600";
  } else if (score >= 70) {
    resultIcon.textContent = "👍";
    resultMessage.textContent = "很好！再努力一點！";
    resultScore.className = "tc-font text-lg sm:text-xl font-black text-amber-600";
  } else if (score >= 40) {
    resultIcon.textContent = "💪";
    resultMessage.textContent = "不錯，再聽一次練習！";
    resultScore.className = "tc-font text-lg sm:text-xl font-black text-rose-600";
  } else {
    resultIcon.textContent = "📢";
    resultMessage.textContent = "再聽一次，大聲讀出來！";
    resultScore.className = "tc-font text-lg sm:text-xl font-black text-rose-600";
  }
  resultScore.textContent = `評分：${score}% (你讀：「${transcript}」，目標：「${target}」)`;
  nextRoundBtn.onclick = () => {
    resultBanner.classList.add("hidden");
    state.currentRound += 1;
    document.getElementById("roundDisplay").textContent = state.currentRound;
    pickNextWord();
  };
}

function updateScoreDisplay() {
  document.getElementById("scoreDisplay").textContent = state.score;
}

function updateStickerShelf() {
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
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " " || e.key === "Spacebar") {
    e.preventDefault();
    if (state.isListening) {
      stopRecording();
    } else {
      startRecording();
    }
  } else if (e.key.toLowerCase() === "r") {
    e.preventDefault();
    listenToWord();
  } else if (e.key.toLowerCase() === "n" && document.getElementById("resultBanner").classList.contains("hidden") === false) {
    // handled by button click
  } else if (e.key === "Enter") {
    const resultBanner = document.getElementById("resultBanner");
    if (resultBanner && !resultBanner.classList.contains("hidden")) {
      const nextBtn = document.getElementById("nextRoundBtn");
      if (nextBtn) nextBtn.click();
    }
  }
});

// Wire up button click listeners
document.getElementById("homeBtn").addEventListener("click", () => {
  window.location.href = "../index.html";
});
document.getElementById("menuBtn").addEventListener("click", () => {
  window.location.href = "../index.html";
});
document.getElementById("listenBtn").addEventListener("click", listenToWord);
document.getElementById("recordBtn").addEventListener("click", () => {
  if (state.isListening) {
    stopRecording();
  } else {
    startRecording();
  }
});
document.getElementById("speedToggleBtn").addEventListener("click", toggleSpeechSpeed);

// Initialize on page load
window.addEventListener("DOMContentLoaded", () => {
  // initRound is already called after vocabulary loads
});

