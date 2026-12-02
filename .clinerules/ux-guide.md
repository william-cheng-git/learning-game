# 🐼 UX, Sound & Animation Guide

**Project:** 快樂學繁體字 (Traditional Chinese Kids Learning Game)  
**Target Audience:** Age 6+ (Early Primary / Year 1 Learners)  
**Core UX Principle:** **Playful Tactile Toybox** — every tap, keystroke, sound, and animation should feel like pressing a responsive, encouraging physical toy with zero punishment or visual clutter.

---

## 1. Visual & Typography System

### 1.1 Font Stack
The UI pairs a geometric rounded Latin font with `Noto Sans TC` so Traditional Chinese strokes match standard Taiwan/Hong Kong primary school print forms.

```css
:root {
  --font-tc: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  --font-rounded: 'Fredoka', 'Noto Sans TC', sans-serif;
}
```

### 1.2 Type Scale & Hierarchy

| Role | Class / Selector | Size (Mobile → Desktop) | Weight | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Game Title (Hero)** | `.tc-font` + gradient clip | `1.875rem` (`30px`) → `3rem` (`48px`) | `900` (Black) | Welcome screen headline |
| **1-Character Choice** | `.tc-font` | `3.75rem` (`60px`) → `4.5rem` (`72px`) | `900` (Black) | Single-character cards (e.g., 貓, 魚) |
| **2-Character Choice** | `.tc-font` | `2.25rem` (`36px`) → `3rem` (`48px`) | `900` (Black) | Two-character words (e.g., 蘋果, 太陽) |
| **3-Character Choice** | `.tc-font` | `1.875rem` (`30px`) → `2.25rem` (`36px`) | `900` (Black) | Three-character words (e.g., 冰淇淋) |
| **Prompt / Feedback Banner** | `#feedbackBanner` | `1.125rem` (`18px`) → `1.5rem` (`24px`) | `900` (Black) | Instruction & answer feedback |
| **Primary Action Button** | `.btn-3d` | `1.125rem` (`18px`) → `1.5rem` (`24px`) | `900` (Black) | Listen (`聽聲音`), Hint (`提示1`), Next (`下一題`) |
| **Micro Helper / Shortcut Pill** | `kbd` / helper badge | `0.75rem` (`12px`) → `0.875rem` (`14px`) | `600–700` | Keyboard shortcut hints & category tags |

> **Rule:** Always apply `.tc-font` to any element displaying Traditional Chinese text so browser fallbacks never substitute Simplified Chinese glyph variants.

---

## 2. Color System & Design Tokens

### 2.1 Global Canvas & Elevated Panels
* **Canvas Gradient:** `linear-gradient(135deg, #FFDEE9 0%, #B5FFFC 50%, #FFF6B7 100%)` with translucent floating bubbles (`opacity: 0.45`, `pointer-events: none`).
* **Elevated Stage Cards:** `rgba(255, 255, 255, 0.95)` with `backdrop-filter: blur(12px)` and a solid `4px` colored border.

### 2.2 Semantic Action Controls
Every primary control uses a top-to-bottom glossy gradient, a `4px` darker border, and a solid `6px–8px` bottom extrusion shadow.

| Component | Background Gradient | Border (`4px`) | Bottom Shadow | Text Color | UX Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Listen (`聽聲音`)** | `#FB7185` → `#EC4899` | `#BE123C` | `rgba(0,0,0,0.15)` | `#FFFFFF` | High-energy focal anchor for audio replay |
| **Hint 1 & 2 (`提示1` / `提示2`)** | `#5B21B6` → `#4C1D95` | `#2E1065` | `#1E1B4B` | `#FFFFFF` | Deep royal purple maximizes contrast with yellow `💡` |
| **Hint Exhausted (`已提示`)** | `#F1F5F9` (Flat) | `#CBD5E1` | None | `#64748B` | Disabled flat state once both hint levels are shown |
| **Start / Next (`開始遊戲` / `下一題`)** | `#34D399` → `#22C55E` | `#15803D` | `rgba(0,0,0,0.15)` | `#FFFFFF` | Clear green forward progression |
| **Speed Toggle (`正常` / `慢速`)** | `#CCFBF1` (Flat) | `#2DD4BF` | `rgba(0,0,0,0.15)` | `#115E59` | Calm utility toggle (`🐇` vs `🐢`) |

### 2.3 Five-Card Rainbow Choice Palette
Each of the 5 answer slots (`index 0` through `4`) has a distinct color identity to support visual memory alongside character recognition:

| Slot | Class | Gradient Stops | Border (`4px`) | 3D Base Shadow (`8px`) | Text Color |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Card 1** (Sunny Yellow) | `.choice-theme-0` | `#FFF9DB` → `#FFE066` | `#FAB005` | `#E67700` | `#5C3A00` |
| **Card 2** (Sky Blue) | `.choice-theme-1` | `#E7F5FF` → `#74C0FC` | `#228BE6` | `#1864AB` | `#0B3558` |
| **Card 3** (Soft Lavender) | `.choice-theme-2` | `#F3F0FF` → `#B197FC` | `#7950F2` | `#5F3DC4` | `#2B1654` |
| **Card 4** (Mint Green) | `.choice-theme-3` | `#E6FCF5` → `#63E6BE` | `#12B886` | `#087F5B` | `#064230` |
| **Card 5** (Bubblegum Pink) | `.choice-theme-4` | `#FFF0F6` → `#FAA2C1` | `#E64980` | `#A61E4D` | `#520A24` |

---

## 3. Interaction & Layout Architecture

### 3.1 Touch Targets & Grid Layout
* **Minimum Card Height:** `min-h-[145px]` on mobile and `min-h-[178px]` on desktop (`sm:min-h-[178px]`) to prevent accidental mis-taps by 6-year-old learners.
* **Grid Breakpoints:** `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` with `gap-3 sm:gap-4`.
* **Prompt Control Row Order (Left-to-Right):**
  1. **Listen Button (`🔊 聽聲音`)**
  2. **Hint Button (`💡 提示1` / `💡 提示2`)**
  3. **Level 1 Emoji Hint Badge** (appears immediately to the **right** of the Hint button when `hintLevel >= 1` or when solved)

### 3.2 Two-Level Progressive Scaffolding UX
To prevent frustration without giving away the answer immediately:
* **Level 0 (Default):** Audio-only recognition (`👂 請聽聲音，選出正確的繁體字！`).
* **Level 1 (`提示1` / `H` key):** Reveals the target word's emoji beside the Hint button and replays the audio to link meaning + sound.
* **Level 2 (`提示2` / `H` key):** Reveals each choice card's matching emoji directly above its Traditional Chinese text so the child can match visual meaning to characters.

### 3.3 Keyboard-First Accessibility Parity
Every interactive action must remain reachable without a mouse or touchscreen:

| Key | Context | Action |
| :--- | :--- | :--- |
| `←` / `↑` | Active Round | Move focus ring backward across available choice cards |
| `→` / `↓` | Active Round | Move focus ring forward across available choice cards |
| `Enter` | Card Focused / Round Solved | Confirm highlighted card, or advance to `下一題` when solved |
| `Space` | Card Focused / Unfocused | Confirm highlighted card if focused; otherwise replay audio |
| `R` | Active Round | Replay target Traditional Chinese pronunciation |
| `H` | Active Round | Advance progressive hint (`提示1` → `提示2`) |

---

## 4. Sound Design & Speech Architecture

### 4.1 Synthesized Sound Effects (Web Audio API)
All sound effects are generated procedurally via `AudioContext` so the app loads instantaneously offline with zero external audio assets.

| Event | Function | Waveform & Pitch Contour | Duration | UX Emotional Goal |
| :--- | :--- | :--- | :--- | :--- |
| **Correct Answer** | `playCorrectSound()` | `triangle` ascending major arpeggio: `C5 (523Hz) → E5 (659Hz) → G5 (784Hz) → C6 (1047Hz)` at `90ms` intervals | `~0.62s` | Bright, triumphant reward fanfare |
| **Wrong Answer** | `playWrongSound()` | `sine` gentle downward slide: `320Hz → 165Hz` | `0.30s` | Playful "boing"—never a harsh buzzer |
| **Hint Reveal** | `playHintSound()` | `sine` two-note sparkle chime: `A5 (880Hz) → D6 (1175Hz)` | `0.34s` | Magical "aha!" discovery cue |
| **UI Click / Arrow Move** | `playPopSound()` | `sine` quick upward pop: `600Hz → 850Hz` | `0.07s` | Tactile confirmation of navigation/taps |

> **Audio Unlock Rule:** Always call `getAudioContext()` inside the first user gesture (`click` or `keydown`) to resume suspended browser audio contexts cleanly.

### 4.2 Traditional Chinese Speech Synthesis (`zh-TW`)
* **Voice Selection Priority:** `Google / Mei-Jia / Yating / HsiaoChen (zh-TW)` → any `zh-TW` → `zh-Hant` → `zh-HK` → fallback `zh`.
* **Speech Pacing & Pitch:**
  * **Normal Speed (`🐇 正常`):** `rate = 0.88`, `pitch = 1.12` (slightly slower and warmer than adult conversation).
  * **Slow Speed (`🐢 慢速`):** `rate = 0.62`, `pitch = 1.12` (enunciates multi-syllable words clearly for beginners).
* **Audio-Visual Sync:** While `SpeechSynthesisUtterance` is active (`onstart` → `onend`), the Listen button pulses (`.speaking-pulse`) and swaps its icon from `🔊` to `🗣️`.
* **Reinforcement Loop:**
  * On **Wrong Guess**: Display `加油！那是「{chosen}」，再聽一次找找看！`, disable only the guessed card, and automatically replay the target word after `420ms`.
  * On **Correct Guess**: Celebrate immediately, then replay the target word gently after `350ms` to cement memory.

---

## 5. Animation & Motion Choreography

### 5.1 Timing & Easing Standards
* **Bouncy Spring Curve:** `cubic-bezier(0.34, 1.56, 0.64, 1)` (`--ease-bounce`) — used for tactile button hovers, card pop-ins, and reward celebrations.
* **Micro-Interaction Latency:** Button press transitions complete within `140ms` so rapid taps feel crisp.

### 5.2 Animation Catalog

| Animation | Class / Trigger | Keyframe Behavior | Duration | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Tactile Press** | `.btn-3d:hover / :active` | Lifts `-4px` (`scale(1.02)`) on hover; depresses `+4px` (`scale(0.98)`) with shadow compressed from `6px` to `2px` on press | `0.14s` | Simulates physical push-button depth |
| **Arrow Focus Lift** | `.choice-focused` | Elevates card `-7px` (`scale(1.05)`) with white inner ring (`5px`) + indigo outer ring (`10px`) + `👆 按 Enter` pill | Instant | Unmistakable keyboard selection state |
| **Correct Celebration** | `.choice-correct` (`celebratePop`) | Scales up to `1.13` with `-3deg` → `+3deg` playful wiggle, settling at `scale(1.05)` | `0.65s` | Joyful visual confirmation |
| **Wrong Wobble** | `.choice-wrong` (`gentleWobble`) | Horizontal shake `±10px` with `±3deg` tilt, fading to `opacity: 0.72` | `0.55s` | Gentle "not quite" feedback without scaring kids |
| **Element Pop-In** | `.animate-pop-in` | Scales from `0.4` (`-12deg`) → `1.12` (`+4deg`) → `1.0` (`0deg`) | `0.45s` | Hint emojis, next button, and feedback banners |
| **Sticker Unlock** | `.badge-earned` | Spins from `-180deg` (`scale(0)`) → `1.3` (`+10deg`) → `1.0` | `0.70s` | Milestone reward every 3 correct answers |
| **Speaker Pulse** | `.speaking-pulse` | Scales `1.0 → 1.08` with expanding coral halo (`0 → 18px`) | `1.0s` loop | Visualizes active voice output |
| **Confetti Burst** | `launchConfetti()` | 65 multi-colored rectangles & circles launched upward (`vy: -4 to -18`) with gravity (`+0.42/frame`) on `#confettiCanvas` | `~1.8s` | Full-screen celebratory reward on correct answers |

---

## 6. Reusable Shared CSS (`shared-theme.css`)

```css
/* ==========================================================================
   SHARED DESIGN & MOTION SYSTEM: 快樂學繁體字 (Kids Traditional Chinese Suite)
   ========================================================================== */

:root {
  /* Typography */
  --font-tc: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif;
  --font-rounded: 'Fredoka', 'Noto Sans TC', sans-serif;

  /* Radii & Borders */
  --radius-panel: 2rem;
  --radius-card: 1.5rem;
  --radius-pill: 9999px;
  --border-thick: 4px;

  /* Spring Easing */
  --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);

  /* Semantic Tokens */
  --bg-canvas: linear-gradient(135deg, #FFDEE9 0%, #B5FFFC 50%, #FFF6B7 100%);
  --color-focus-ring: #4F46E5;
  --color-hint-bg: linear-gradient(180deg, #5B21B6 0%, #4C1D95 100%);
  --color-hint-border: #2E1065;
  --color-hint-shadow: #1E1B4B;
}

body.kids-tc-theme {
  font-family: var(--font-rounded);
  background: var(--bg-canvas);
  background-attachment: fixed;
  overflow-x: hidden;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.tc-font {
  font-family: var(--font-tc);
}

/* Tactile 3D Button & Card Base */
.btn-3d {
  transition:
    transform 0.14s var(--ease-bounce),
    box-shadow 0.14s ease,
    filter 0.15s ease;
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.15);
}

.btn-3d:hover:not(:disabled) {
  transform: translateY(-4px) scale(1.02);
  filter: brightness(1.03);
}

.btn-3d:active:not(:disabled) {
  transform: translateY(4px) scale(0.98);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.15);
}

/* High-Contrast Hint Button */
.btn-hint-active {
  background: var(--color-hint-bg);
  border: var(--border-thick) solid var(--color-hint-border);
  box-shadow: 0 6px 0 var(--color-hint-shadow);
  color: #FFFFFF;
}

/* 5-Card Rainbow Themes */
.choice-theme-0 {
  background: linear-gradient(180deg, #FFF9DB 0%, #FFE066 100%);
  border: var(--border-thick) solid #FAB005;
  box-shadow: 0 8px 0 #E67700;
  color: #5C3A00;
}
.choice-theme-1 {
  background: linear-gradient(180deg, #E7F5FF 0%, #74C0FC 100%);
  border: var(--border-thick) solid #228BE6;
  box-shadow: 0 8px 0 #1864AB;
  color: #0B3558;
}
.choice-theme-2 {
  background: linear-gradient(180deg, #F3F0FF 0%, #B197FC 100%);
  border: var(--border-thick) solid #7950F2;
  box-shadow: 0 8px 0 #5F3DC4;
  color: #2B1654;
}
.choice-theme-3 {
  background: linear-gradient(180deg, #E6FCF5 0%, #63E6BE 100%);
  border: var(--border-thick) solid #12B886;
  box-shadow: 0 8px 0 #087F5B;
  color: #064230;
}
.choice-theme-4 {
  background: linear-gradient(180deg, #FFF0F6 0%, #FAA2C1 100%);
  border: var(--border-thick) solid #E64980;
  box-shadow: 0 8px 0 #A61E4D;
  color: #520A24;
}

/* Keyboard Navigation Focus Ring */
.choice-focused {
  transform: translateY(-7px) scale(1.05) !important;
  box-shadow:
    0 0 0 5px #FFFFFF,
    0 0 0 10px var(--color-focus-ring),
    0 12px 20px rgba(79, 70, 229, 0.35) !important;
  z-index: 15;
}

/* Evaluation States */
.choice-correct {
  background: linear-gradient(180deg, #D3F9D8 0%, #51CF66 100%) !important;
  border-color: #2B8A3E !important;
  box-shadow: 0 8px 0 #1B5E20 !important;
  color: #0A3612 !important;
  animation: celebratePop 0.65s var(--ease-bounce) forwards;
}

.choice-wrong {
  background: linear-gradient(180deg, #FFE3E3 0%, #FF8787 100%) !important;
  border-color: #FA5252 !important;
  box-shadow: 0 6px 0 #C92A2A !important;
  color: #590D0D !important;
  opacity: 0.72;
  animation: gentleWobble 0.55s ease-in-out;
}

/* Keyframes */
@keyframes floatSlow {
  0% { transform: translateY(0px) rotate(0deg) scale(1); }
  100% { transform: translateY(-28px) rotate(12deg) scale(1.06); }
}

@keyframes celebratePop {
  0% { transform: scale(1); }
  35% { transform: scale(1.13) rotate(-3deg); }
  70% { transform: scale(1.06) rotate(3deg); }
  100% { transform: scale(1.05) rotate(0deg); }
}

@keyframes gentleWobble {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-10px) rotate(-3deg); }
  40% { transform: translateX(10px) rotate(3deg); }
  60% { transform: translateX(-7px) rotate(-2deg); }
  80% { transform: translateX(7px) rotate(2deg); }
}

@keyframes pulseSpeaker {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 107, 107, 0.6); }
  50% { transform: scale(1.08); box-shadow: 0 0 0 18px rgba(255, 107, 107, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 107, 107, 0); }
}

.speaking-pulse {
  animation: pulseSpeaker 1s ease-in-out infinite;
}

@keyframes popIn {
  0% { opacity: 0; transform: scale(0.4) rotate(-12deg); }
  70% { opacity: 1; transform: scale(1.12) rotate(4deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}

.animate-pop-in {
  animation: popIn 0.45s var(--ease-bounce) forwards;
}

@keyframes badgeEarn {
  0% { transform: scale(0) rotate(-180deg); }
  70% { transform: scale(1.3) rotate(10deg); }
  100% { transform: scale(1) rotate(0deg); }
}

.badge-earned {
  animation: badgeEarn 0.7s var(--ease-bounce) forwards;
}
```

---

## 7. Reusable Sound & Confetti Module (`shared-fx.js`)

Use this reference pattern when adding new mini-games or screens so audio feedback and celebrations stay consistent across the suite:

```javascript
const KidsFX = (() => {
  let ctx = null;

  function unlockAudio() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone({ type = 'sine', startFreq, endFreq = null, delay = 0, duration = 0.25, peak = 0.2 }) {
    const audio = unlockAudio();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  return {
    unlockAudio,
    pop: () => tone({ type: 'sine', startFreq: 600, endFreq: 850, duration: 0.07, peak: 0.14 }),
    hint: () => {
      tone({ type: 'sine', startFreq: 880, delay: 0, duration: 0.25, peak: 0.18 });
      tone({ type: 'sine', startFreq: 1174.66, delay: 0.08, duration: 0.25, peak: 0.18 });
    },
    wrong: () => tone({ type: 'sine', startFreq: 320, endFreq: 165, duration: 0.30, peak: 0.24 }),
    correct: () => {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        tone({ type: 'triangle', startFreq: freq, delay: i * 0.09, duration: 0.35, peak: 0.28 });
      });
    }
  };
})();
```

---

## 8. UX Quality Checklist for New Features

Before shipping any new game mode, modal, or reward screen, verify:
1. **Traditional Chinese Glyph Integrity:** All Chinese copy uses `.tc-font`.
2. **Tactile & Gentle Feedback:** Every interactive element uses `.btn-3d` + `KidsFX.pop()`, and errors never use harsh red flashes, buzzers, or blocking `alert()` dialogs.
3. **Audio-Visual Synchronization:** Speech playback always triggers `.speaking-pulse`, and wrong guesses automatically replay the target pronunciation.
4. **Full Keyboard Parity:** Any new card grid supports `Arrow` keys + `Enter` with `.choice-focused`.