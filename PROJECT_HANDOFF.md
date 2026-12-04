# 快樂學繁體字 — Project Handoff / Memory Bank

**Project:** 快樂學繁體字 (Happy Learn Traditional Chinese) — Kids Learning Platform  
**Target Audience:** Age 6–9 (Early Primary)  
**Core UX Principle:** Playful Tactile Toybox — every tap, keystroke, sound, and animation should feel like a responsive, encouraging physical toy with zero punishment or visual clutter.  
**Location:** `/workspaces/learning-game/`  
**Status:** Phase 1 & Phase 2 complete. Phase 3 (Cloudflare deployment) deferred.

---

## 1. Current Project Snapshot

| Phase | Item | Status |
|-------|------|--------|
| Phase 1 | Extract shared CSS → `css/shared-theme.css` | ✅ Done |
| Phase 1 | Extract shared JS modules → `js/shared/` | ✅ Done |
| Phase 1 | Relocate identify game → `games/identify/` | ✅ Done |
| Phase 1 | Create landing page `index.html` game selector | ✅ Done |
| Phase 2 | Create read-aloud game → `games/read-aloud/` | ✅ Done |
| Phase 3 | Cloudflare Pages / Workers deployment | ⏸️ Deferred |
| Phase 3 | Achievement system | ⏸️ Deferred |
| — | User accounts / progress persistence | ⏸️ Deferred |
| — | Unit tests | ⏸️ Not configured |

---

## 2. File Map

```
learning-game/
├── index.html                  # Landing page — game selector hub
├── read.html                   # OLD partial prototype (reference only, NOT used)
├── css/
│   ├── shared-theme.css        # SHARED: design tokens, .btn-3d, .choice-theme-0..4, .choice-focused, .choice-correct, .choice-wrong, keyframes
│   ├── styles.css              # Game-specific layout overrides (identify game)
│   └── games/
│       └── read-aloud.css      # Read-aloud game-specific styles
├── data/
│   └── vocabulary.json         # SHARED: 45 Traditional Chinese words, 5 categories, 10 reward stickers
├── games/
│   ├── identify/
│   │   └── index.html          # Game 1: Listen & Identify character
│   └── read-aloud/
│       └── index.html          # Game 2: Read Aloud pronunciation grading
└── js/
    ├── game.js                 # OLD monolithic (superseded)
    ├── vocabulary.js           # OLD monolithic (superseded)
    ├── shared/
    │   ├── vocab.js            # SHARED: loadVocabulary, getVocabulary, generateQuestion, etc.
│   ├── kids-fx.js          # SHARED: Web Audio API — unlockAudio(), pop(), hint(), wrong(), correct()
│   └── speech.js           # SHARED: zh-TW speech synthesis — speakText(), loadBestChineseVoice()
    └── games/
        ├── identify.js         # Game 1 logic
        └── read-aloud.js       # Game 2 logic
```
---

## 3. Module APIs (Copy-Paste Ready Imports)

### `js/shared/vocab.js`
```js
import {
  loadVocabulary,
  getVocabulary,
  getCategories,
  getStickerRewards,
  getWordById,
  shuffleArray,
  generateQuestion,
} from "../../shared/vocab.js";
```
- `loadVocabulary(resourcePath = 'data/vocabulary.json')` → `Promise<Object>` — fetches JSON, falls back to embedded `FALLBACK_DATA` on error
- `getVocabulary(category = 'all')` → `Array<Object>` — filtered word list
- `getCategories()` → `Array<Object>` — `{ id, label, emoji, color }`
- `getStickerRewards()` → `Array<string>` — emoji stickers
- `getWordById(id)` → `Object | undefined`
- `shuffleArray(arr)` → `Array<T>` — Fisher-Yates shuffle
- `generateQuestion(category, recentWordIds, choiceCount)` → `{ target, choices }`

### `js/shared/kids-fx.js`
```js
import { unlockAudio, pop, hint, wrong, correct } from "../../shared/kids-fx.js";
```
- `unlockAudio()` — resume suspended AudioContext (call on first user gesture)
- `pop()` — UI click / arrow navigation (600→850Hz sine, 0.07s)
- `hint()` — sparkle chime (880Hz → 1174.66Hz)
- `wrong()` — gentle boing (320→165Hz sine, 0.30s)
- `correct()` — ascending fanfare (C5 E5 G5 C6 triangle, ~0.62s)

### `js/shared/speech.js`
```js
import { loadBestChineseVoice, speakText, stopSpeech } from "../../shared/speech.js";
```
- `loadBestChineseVoice()` — selects zh-TW voice (Google/Mei-Jia/Yating/HsiaoChen → zh-TW → zh-Hant → zh-HK → zh)
- `speakText(text, rate = 0.88, pitch = 1.12, callbacks = {})` — normal 0.88, slow 0.62
- `stopSpeech()` — cancel ongoing utterance
- Callbacks: `onstart`, `onend`, `onerror` — use to toggle `.speaking-pulse` on Listen button

---

## 4. UX Compliance Checklist (per `.clinerules/ux-guide.md`)

Before shipping any new feature, verify:

1. **Traditional Chinese glyph integrity:** All Chinese text uses `.tc-font` class
2. **Tactile & gentle feedback:** Every interactive element uses `.btn-3d` + `KidsFX.pop()`; no harsh red flashes, buzzers, or blocking `alert()`
3. **Audio-visual sync:** Speech playback triggers `.speaking-pulse`; wrong guesses auto-replay target pronunciation after 420ms
4. **Full keyboard parity:** Card grids support `Arrow` keys + `Enter` with `.choice-focused`
5. **Two-level progressive hints:** Level 1 = emoji beside Hint button; Level 2 = emojis on choice cards
6. **Minimum touch targets:** `min-h-[145px]` mobile / `sm:min-h-[178px]` desktop on cards
7. **Grid breakpoints:** `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` with `gap-3 sm:gap-4`

---

## 5. How to Run & Test

**Local development (required — must use HTTP, not `file://`):**
```bash
cd /workspaces/learning-game
python3 -m http.server 8000
# Visit http://localhost:8000
```

**Why HTTP:** ES modules (`type="module"`) and `fetch()` for `data/vocabulary.json` are blocked on `file://` protocol.

**Syntax validation:**
```bash
node --check js/shared/vocab.js
node --check js/shared/kids-fx.js
node --check js/shared/speech.js
node --check js/games/identify.js
node --check js/games/read-aloud.js
```

**JSON validation:**
```bash
node -e "const d = require('./data/vocabulary.json'); console.log(d.vocabulary.length, 'words,', d.categories.length, 'categories')"
```


---

## 6. Adding a New Game (Template)

1. Create `games/<new-game>/index.html`
   - Link `<link rel="stylesheet" href="../../css/shared-theme.css" />`
   - Link `<script type="module" src="../../js/games/<new-game>.js"></script>`
   - Follow UX guide for layout and interactions

2. Create `js/games/<new-game>.js`
   - Import from `../../shared/vocab.js`, `../../shared/kids-fx.js`, `../../shared/speech.js`
   - Export nothing (page-level script)

3. Add a card to `index.html` landing page linking to `games/<new-game>/index.html`

4. Verify keyboard parity and `.tc-font` on all Chinese text

---

## 7. Known Issues / Gotchas

| Issue | Detail | Mitigation |
|-------|--------|------------|
| ES modules + `file://` | `fetch()` and ES modules blocked on `file://` | Always serve via `http://` (local server or deployed host) |
| SpeechRecognition support | Only Chrome/Edge support `webkitSpeechRecognition` | `unsupportedNotice` shown for Firefox/Safari |
| Speech synthesis voices | `getVoices()` may be empty on first load | `onvoiceschanged` handler re-runs `loadBestChineseVoice()` |
| Relative import paths | Games import from `../../shared/` | Update paths if moving game files |
| Old files present | `js/game.js`, `js/vocabulary.js`, `read.html` are superseded | Safe to delete if desired |
| No build step | Plain HTML/JS/CSS | Deployable as static files anywhere |
| No unit tests | No test framework configured | Manual testing only |

## 8. Pending Work (Deferred)

| Item | Notes |
|------|-------|
| Cloudflare Pages / Workers deployment | Need `wrangler.toml` or Pages dashboard connection |
| Achievement system | Mentioned in plan, not implemented |
| User accounts / progress persistence | Would need D1 / KV backend |
| More vocabulary words | Currently 45 words across 4 categories |
| Unit tests | No test framework configured |
| CI/CD pipeline | Not configured |

---

## 9. Git Status

**Working directory:** `/workspaces/learning-game`  
**Remote:** `origin: https://github.com/william-cheng-git/learning-game.git`  
**Last known commit:** `8c4e2582d0fbed3ad735b165cacf807b6017285d` (main)  
**Current state:** All refactoring changes above are **uncommitted** working tree changes

---

## 10. Quick Reference for New Sessions

**To resume work:**
1. Read this file (`PROJECT_HANDOFF.md`)
2. Read `.clinerules/ux-guide.md` for design rules
3. Run `python3 -m http.server 8000` in `/workspaces/learning-game/` to test locally
4. Import shared modules using paths shown in Section 3
5. Follow Section 6 template for new games

**Files NOT to modify unless necessary:**
- `css/shared-theme.css` — shared by all games
- `js/shared/vocab.js` — shared by all games
- `js/shared/kids-fx.js` — shared by all games
- `js/shared/speech.js` — shared by all games
- `data/vocabulary.json` — single source of truth for words


