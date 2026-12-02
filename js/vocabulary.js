/**
 * Vocabulary Service Module
 * Handles loading, caching, filtering, and generating question sets
 * from the JSON vocabulary resource file.
 */

// In-memory cache for loaded resource data
let cachedData = null;

// Embedded fallback data in case of restricted environments (e.g. direct file:// protocol)
const FALLBACK_DATA = {
  categories: [
    { id: "all", label: "全部詞彙", emoji: "🌈", color: "from-pink-100 to-purple-100 border-purple-400 text-purple-900" },
    { id: "animals", label: "可愛動物", emoji: "🦁", color: "from-amber-100 to-orange-100 border-orange-400 text-orange-900" },
    { id: "food", label: "美味食物", emoji: "🍎", color: "from-rose-100 to-red-100 border-rose-400 text-rose-900" },
    { id: "nature", label: "大自然", emoji: "☀️", color: "from-sky-100 to-cyan-100 border-sky-400 text-sky-900" },
    { id: "everyday", label: "日常生活", emoji: "🚀", color: "from-emerald-100 to-teal-100 border-emerald-400 text-emerald-900" }
  ],
  rewards: ["🦄", "🦖", "🚀", "👑", "🏆", "🌈", "🐉", "🐬", "🎨", "🌟"],
  vocabulary: [
    { id: 1, word: "貓", emoji: "🐱", category: "animals" },
    { id: 2, word: "狗", emoji: "🐶", category: "animals" },
    { id: 3, word: "魚", emoji: "🐟", category: "animals" },
    { id: 4, word: "鳥", emoji: "🐦", category: "animals" },
    { id: 5, word: "大象", emoji: "🐘", category: "animals" },
    { id: 6, word: "兔子", emoji: "🐰", category: "animals" },
    { id: 7, word: "蝴蝶", emoji: "🦋", category: "animals" },
    { id: 8, word: "獅子", emoji: "🦁", category: "animals" },
    { id: 9, word: "猴子", emoji: "🐵", category: "animals" },
    { id: 10, word: "熊貓", emoji: "🐼", category: "animals" },
    { id: 11, word: "烏龜", emoji: "🐢", category: "animals" },
    { id: 12, word: "青蛙", emoji: "🐸", category: "animals" },
    { id: 13, word: "蘋果", emoji: "🍎", category: "food" },
    { id: 14, word: "香蕉", emoji: "🍌", category: "food" },
    { id: 15, word: "西瓜", emoji: "🍉", category: "food" },
    { id: 16, word: "草莓", emoji: "🍓", category: "food" },
    { id: 17, word: "牛奶", emoji: "🥛", category: "food" },
    { id: 18, word: "麵包", emoji: "🍞", category: "food" },
    { id: 19, word: "雞蛋", emoji: "🥚", category: "food" },
    { id: 20, word: "蛋糕", emoji: "🎂", category: "food" },
    { id: 21, word: "冰淇淋", emoji: "🍦", category: "food" },
    { id: 22, word: "葡萄", emoji: "🍇", category: "food" },
    { id: 23, word: "橘子", emoji: "🍊", category: "food" },
    { id: 24, word: "太陽", emoji: "☀️", category: "nature" },
    { id: 25, word: "月亮", emoji: "🌙", category: "nature" },
    { id: 26, word: "星星", emoji: "⭐", category: "nature" },
    { id: 27, word: "水", emoji: "💧", category: "nature" },
    { id: 28, word: "火", emoji: "🔥", category: "nature" },
    { id: 29, word: "樹", emoji: "🌳", category: "nature" },
    { id: 30, word: "花", emoji: "🌸", category: "nature" },
    { id: 31, word: "雲", emoji: "☁️", category: "nature" },
    { id: 32, word: "雨", emoji: "🌧️", category: "nature" },
    { id: 33, word: "山", emoji: "⛰️", category: "nature" },
    { id: 34, word: "彩虹", emoji: "🌈", category: "nature" },
    { id: 35, word: "車", emoji: "🚗", category: "everyday" },
    { id: 36, word: "飛機", emoji: "✈️", category: "everyday" },
    { id: 37, word: "船", emoji: "⛵", category: "everyday" },
    { id: 38, word: "房子", emoji: "🏠", category: "everyday" },
    { id: 39, word: "書", emoji: "📖", category: "everyday" },
    { id: 40, word: "愛心", emoji: "❤️", category: "everyday" },
    { id: 41, word: "快樂", emoji: "😄", category: "everyday" },
    { id: 42, word: "時鐘", emoji: "⏰", category: "everyday" },
    { id: 43, word: "雨傘", emoji: "☂️", category: "everyday" },
    { id: 44, word: "氣球", emoji: "🎈", category: "everyday" },
    { id: 45, word: "火箭", emoji: "🚀", category: "everyday" }
  ]
};


/**
 * Loads vocabulary JSON data from the specified path.
 * If fetch fails (e.g. offline, file:// protocol), falls back to embedded defaults.
 *
 * @param {string} resourcePath - Path to vocabulary.json
 * @returns {Promise<Object>} The vocabulary database
 */
export async function loadVocabulary(resourcePath = 'data/vocabulary.json') {
  if (cachedData) {
    return cachedData;
  }

  try {
    const response = await fetch(resourcePath);
    if (!response.ok) {
      throw new Error(`Failed to fetch vocabulary resource: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    cachedData = {
      categories: data.categories || FALLBACK_DATA.categories,
      rewards: data.rewards || FALLBACK_DATA.rewards,
      vocabulary: data.vocabulary || FALLBACK_DATA.vocabulary
    };
  } catch (error) {
    console.warn('Could not load vocabulary from network/file resource, using fallback data:', error.message);
    cachedData = FALLBACK_DATA;
  }

  return cachedData;
}

/**
 * Gets vocabulary words, optionally filtered by category.
 * If vocabulary has not been loaded via loadVocabulary(), returns the fallback data.
 *
 * @param {string} category - Category filter ('all' or specific category id)
 * @returns {Array<Object>} List of vocabulary items
 */
export function getVocabulary(category = 'all') {
  const data = cachedData || FALLBACK_DATA;
  if (!category || category === 'all') {
    return [...data.vocabulary];
  }
  const filtered = data.vocabulary.filter(item => item.category === category);
  return filtered.length >= 5 ? filtered : [...data.vocabulary];
}

/**
 * Gets the list of available categories.
 *
 * @returns {Array<Object>} Categories with id, label, emoji, color
 */
export function getCategories() {
  const data = cachedData || FALLBACK_DATA;
  return [...data.categories];
}

/**
 * Gets the list of reward badges/stickers.
 *
 * @returns {Array<string>} Array of emoji reward stickers
 */
export function getStickerRewards() {
  const data = cachedData || FALLBACK_DATA;
  return [...data.rewards];
}

/**
 * Finds a specific word by its ID.
 *
 * @param {number} id - Word ID
 * @returns {Object|undefined} Word object or undefined
 */
export function getWordById(id) {
  const words = getVocabulary('all');
  return words.find(item => item.id === id);
}

/**
 * Shuffles an array using Fisher-Yates algorithm.
 *
 * @template T
 * @param {Array<T>} arr - Array to shuffle
 * @returns {Array<T>} New shuffled array
 */
export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a complete question set: one target word and distractor options.
 *
 * @param {string} category - Topic category
 * @param {Array<number>} recentWordIds - IDs of recently asked words to avoid immediate repeats
 * @param {number} choiceCount - Number of choices to generate (default 5)
 * @returns {{ target: Object, choices: Array<Object> }}
 */
export function generateQuestion(category = 'all', recentWordIds = [], choiceCount = 5) {
  const pool = getVocabulary(category);
  const fullVocabulary = getVocabulary('all');

  // Filter candidates to avoid recent repetitions
  let candidates = pool.filter(word => !recentWordIds.includes(word.id));
  if (candidates.length === 0) {
    candidates = pool;
  }

  // Pick target word
  const target = candidates[Math.floor(Math.random() * candidates.length)];

  // Pick distractors (prefer same category first, then fill from full pool)
  const neededDistractors = choiceCount - 1;
  const sameCatDistractors = shuffleArray(pool.filter(w => w.id !== target.id));
  const otherDistractors = shuffleArray(
    fullVocabulary.filter(w => w.id !== target.id && !sameCatDistractors.some(d => d.id === w.id))
  );

  const distractors = [...sameCatDistractors, ...otherDistractors].slice(0, neededDistractors);
  const choices = shuffleArray([target, ...distractors]);

  return { target, choices };
}
