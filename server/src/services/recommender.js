import { LEETCODE_PROBLEMS } from '../data/leetcodeProblems.js';

/**
 * Personalised practice recommender.
 *
 * Step 1 - Weakness score per tag (0..1), from three signals:
 *   failRate  : Laplace-smoothed wrong / total submissions on that tag (CF only)
 *   coverage  : how little of the tag the user has solved vs. their strongest tag
 *   mistakes  : how often the AI coach flagged this tag in the user's analyses
 *
 * Step 2 - Score each unsolved candidate problem:
 *   score = weaknessFit (weak tags it practises)
 *         - difficultyPenalty (distance from the user's target difficulty)
 *         + popularity (well-known problems first, CF only)
 *
 * Step 3 - Diversify: cap problems per primary tag so the list is not all one topic.
 */

export const CF_CORE_TAGS = [
  'implementation', 'math', 'greedy', 'dp', 'data structures', 'brute force',
  'constructive algorithms', 'graphs', 'sortings', 'binary search', 'dfs and similar',
  'trees', 'strings', 'number theory', 'combinatorics', 'two pointers', 'bitmasks',
  'dsu', 'shortest paths', 'probabilities', 'divide and conquer', 'hashing', 'games',
];

export const LC_CORE_TAGS = [
  'Array', 'Hash Table', 'String', 'Two Pointers', 'Sliding Window', 'Stack', 'Binary Search',
  'Linked List', 'Tree', 'Heap (Priority Queue)', 'Backtracking', 'Graph', 'Trie',
  'Dynamic Programming', 'Greedy', 'Bit Manipulation', 'Union Find', 'Math', 'Prefix Sum',
  'Breadth-First Search', 'Depth-First Search', 'Sorting', 'Monotonic Stack',
];

// Map coach (CF-style) mistake tags -> LeetCode tags
const COACH_TO_LC = {
  dp: 'Dynamic Programming',
  greedy: 'Greedy',
  math: 'Math',
  'binary search': 'Binary Search',
  graphs: 'Graph',
  'dfs and similar': 'Depth-First Search',
  trees: 'Tree',
  strings: 'String',
  'two pointers': 'Two Pointers',
  bitmasks: 'Bit Manipulation',
  dsu: 'Union Find',
  'data structures': 'Heap (Priority Queue)',
  sortings: 'Sorting',
  'brute force': 'Array',
  implementation: 'Array',
  hashing: 'Hash Table',
};

/** Count how often each tag appears in a user's past AI analyses. */
export function mistakeTagCounts(analyses = []) {
  const counts = {};
  for (const a of analyses) {
    for (const tag of a.result?.tags || []) counts[tag.toLowerCase()] = (counts[tag.toLowerCase()] || 0) + 1;
  }
  return counts;
}

export function computeWeakness(profile, mistakeCounts = {}) {
  const isCF = profile.platform === 'codeforces';
  const core = isCF ? CF_CORE_TAGS : LC_CORE_TAGS;

  // Translate mistake tags into this platform's taxonomy
  const mistakes = {};
  for (const [tag, n] of Object.entries(mistakeCounts)) {
    const t = isCF ? tag : COACH_TO_LC[tag] || LC_CORE_TAGS.find((x) => x.toLowerCase() === tag);
    if (t) mistakes[t] = (mistakes[t] || 0) + n;
  }

  const maxSolved = Math.max(1, ...core.map((t) => profile.tagStats[t]?.solved || 0));

  return core
    .map((tag) => {
      const s = profile.tagStats[tag] || { solved: 0, attempted: 0, wrong: 0, total: 0 };
      const coverage = Math.min(1, s.solved / maxSolved);
      const mistakeFactor = Math.min(1, (mistakes[tag] || 0) / 3);
      let failRate = null;
      let weakness;
      if (isCF) {
        failRate = (s.wrong + 1) / (s.total + 2); // Laplace smoothing: unseen tags -> 0.5
        weakness = 0.5 * failRate + 0.3 * (1 - coverage) + 0.2 * mistakeFactor;
      } else {
        weakness = 0.7 * (1 - coverage) + 0.3 * mistakeFactor;
      }
      return {
        tag,
        weakness: round(weakness),
        solved: s.solved,
        attempted: s.attempted,
        failRate: failRate === null ? null : round(failRate),
        coachMistakes: mistakes[tag] || 0,
      };
    })
    .sort((a, b) => b.weakness - a.weakness);
}

export function targetRating(profile) {
  const base = profile.rating ?? profile.medianSolvedRating ?? 900;
  return clamp(Math.round(base / 100) * 100 + 100, 800, 3500);
}

export function targetDifficulties(profile) {
  const { easy = 0, medium = 0, hard = 0 } = profile.byDifficulty || {};
  if (easy + medium < 40) return { Easy: 1, Medium: 0.6, Hard: 0.1 };
  if (medium < 120 || hard < 10) return { Easy: 0.3, Medium: 1, Hard: 0.5 };
  return { Easy: 0.1, Medium: 0.7, Hard: 1 };
}

export function recommend({ profile, problemset, analyses = [], count = 10, focusTag }) {
  const weakness = computeWeakness(profile, mistakeTagCounts(analyses));
  const wMap = Object.fromEntries(weakness.map((w) => [w.tag, w.weakness]));
  const solved = new Set(profile.solvedKeys);
  const isCF = profile.platform === 'codeforces';

  const pool = isCF ? problemset : LEETCODE_PROBLEMS;
  const target = isCF ? targetRating(profile) : null;
  const diffWeights = isCF ? null : targetDifficulties(profile);
  const maxPop = isCF ? Math.log(1 + Math.max(1, ...pool.map((p) => p.solvedCount || 0))) : 1;

  const scored = [];
  for (const p of pool) {
    if (solved.has(p.key)) continue;
    if (p.tags.includes('*special')) continue;
    if (focusTag && !p.tags.includes(focusTag)) continue;

    let difficultyFit;
    if (isCF) {
      if (p.rating < target - 200 || p.rating > target + 300) continue;
      difficultyFit = 1 - Math.abs(p.rating - target) / 300;
    } else {
      difficultyFit = diffWeights[p.difficulty] ?? 0;
      if (difficultyFit <= 0.1) continue;
    }

    // Use the two weakest tags of the problem: rewards targeted practice
    const tagWeak = p.tags.map((t) => wMap[t] ?? 0).sort((a, b) => b - a);
    const weaknessFit = tagWeak.length ? (tagWeak[0] + (tagWeak[1] ?? tagWeak[0])) / 2 : 0;
    const popularity = isCF ? Math.log(1 + (p.solvedCount || 0)) / maxPop : 0.5;

    const score = 0.65 * weaknessFit + 0.25 * difficultyFit + 0.1 * popularity;
    const primaryTag = p.tags.reduce((best, t) => ((wMap[t] ?? 0) > (wMap[best] ?? 0) ? t : best), p.tags[0]);
    scored.push({ ...p, score: round(score), primaryTag });
  }

  scored.sort((a, b) => b.score - a.score);

  // Diversity: at most ceil(count/3) problems per primary tag
  const cap = Math.max(1, Math.ceil(count / 3));
  const perTag = {};
  const picks = [];
  for (const p of scored) {
    if (picks.length >= count) break;
    if ((perTag[p.primaryTag] || 0) >= cap && !focusTag) continue;
    perTag[p.primaryTag] = (perTag[p.primaryTag] || 0) + 1;
    picks.push({ ...p, reason: explain(p, wMap, weakness, target) });
  }

  return {
    platform: profile.platform,
    handle: profile.handle,
    target: isCF ? { rating: target } : { difficultyWeights: diffWeights },
    weakTags: weakness.slice(0, 5),
    recommendations: picks,
  };
}

function explain(p, wMap, weakness, target) {
  const w = weakness.find((x) => x.tag === p.primaryTag);
  const parts = [`Practises "${p.primaryTag}"`];
  if (w?.failRate != null && w.attempted > 0) parts.push(`your fail rate there is ${Math.round(w.failRate * 100)}%`);
  else if (w?.solved === 0) parts.push('you have not solved any yet');
  else if (w) parts.push(`only ${w.solved} solved so far`);
  if (w?.coachMistakes) parts.push(`the coach flagged it ${w.coachMistakes}x in your code`);
  if (target) parts.push(`rated ${p.rating} vs your target ${target}`);
  return parts.join('; ') + '.';
}

const round = (x) => Math.round(x * 1000) / 1000;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
