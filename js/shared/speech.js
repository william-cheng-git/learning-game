/**
 * SpeechJS - Shared Traditional Chinese Speech Synthesis Module
 * Per ux-guide.md §4.2 - zh-TW pronunciation for kids learning
 *
 * Usage:
 *   import { loadBestChineseVoice, speakText } from './js/shared/speech.js';
 *   loadBestChineseVoice();
 *   speakText("貓", 0.88); // normal speed
 *   speakText("冰淇淋", 0.62); // slow speed
 */

let preferredVoice = null;

function loadBestChineseVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return;

  // Voice selection priority per ux-guide §4.2:
  // Google / Mei-Jia / Yating / HsiaoChen (zh-TW) → any zh-TW → zh-Hant → zh-HK → fallback zh
  preferredVoice =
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

/**
 * Speak text with Traditional Chinese voice
 * @param {string} text - Text to speak
 * @param {number} rate - Speech rate (0.88 normal, 0.62 slow)
 * @param {number} pitch - Pitch (default 1.12)
 * @param {Object} callbacks - onstart, onend, onerror callbacks
 */
function speakText(text, rate = 0.88, pitch = 1.12, callbacks = {}) {
  if (!("speechSynthesis" in window)) {
    if (callbacks.onerror) callbacks.onerror(new Error("Speech synthesis not supported"));
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-TW";
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    if (callbacks.onstart) utterance.onstart = callbacks.onstart;
    if (callbacks.onend) utterance.onend = callbacks.onend;
    if (callbacks.onerror) utterance.onerror = callbacks.onerror;

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn("Speech synthesis issue:", err);
    if (callbacks.onerror) callbacks.onerror(err);
  }
}

/**
 * Cancel any ongoing speech
 */
function stopSpeech() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export { loadBestChineseVoice, speakText, stopSpeech };

