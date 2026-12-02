import { HttpError } from '../middleware/errors.js';
import { cached } from './cache.js';

const BASE = 'https://codeforces.com/api';

async function cf(method, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/${method}?${qs}`, { signal: AbortSignal.timeout(20_000) });
  const data = await res.json().catch(() => null);
  if (!data || data.status !== 'OK') {
    const msg = data?.comment || `Codeforces API error (${res.status})`;
    throw new HttpError(msg.includes('not found') ? 404 : 502, msg);
  }
  return data.result;
}

const problemKey = (p) => `${p.contestId}${p.index}`;
const problemUrl = (p) => `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`;

/** Fetch and aggregate a user's Codeforces history into tag-level statistics. */
export function getCodeforcesProfile(handle) {
  return cached(`cf:profile:${handle.toLowerCase()}`, 10 * 60 * 1000, async () => {
    const [info] = await cf('user.info', { handles: handle });
    const submissions = await cf('user.status', { handle, from: 1, count: 2000 });
    return buildCodeforcesProfile(info, submissions);
  });
}

/** Pure function (unit-tested): raw API data -> profile */
export function buildCodeforcesProfile(info, submissions) {
  const tagStats = {}; // tag -> { solved, attempted, wrong, total }
  const solved = new Set();
  const attempted = new Set();
  const solvedRatings = [];
  const perProblem = new Map();

  for (const s of submissions) {
    const p = s.problem;
    if (!p?.contestId) continue;
    const key = problemKey(p);
    if (!perProblem.has(key)) perProblem.set(key, { problem: p, ok: false, wrong: 0, total: 0 });
    const agg = perProblem.get(key);
    agg.total++;
    if (s.verdict === 'OK') agg.ok = true;
    else if (s.verdict && s.verdict !== 'COMPILATION_ERROR' && s.verdict !== 'TESTING') agg.wrong++;
  }

  for (const [key, { problem, ok, wrong, total }] of perProblem) {
    attempted.add(key);
    if (ok) {
      solved.add(key);
      if (problem.rating) solvedRatings.push(problem.rating);
    }
    for (const tag of problem.tags || []) {
      const t = (tagStats[tag] ||= { solved: 0, attempted: 0, wrong: 0, total: 0 });
      t.attempted++;
      t.wrong += wrong;
      t.total += total;
      if (ok) t.solved++;
    }
  }

  // Recent failed submissions = candidates for "analyze my mistake"
  const recentFailed = submissions
    .filter((s) => s.verdict && s.verdict !== 'OK' && s.problem?.contestId)
    .slice(0, 20)
    .map((s) => ({
      submissionId: s.id,
      contestId: s.problem.contestId,
      problemKey: problemKey(s.problem),
      title: `${s.problem.contestId}${s.problem.index}. ${s.problem.name}`,
      url: problemUrl(s.problem),
      submissionUrl: `https://codeforces.com/contest/${s.problem.contestId}/submission/${s.id}`,
      verdict: s.verdict,
      language: s.programmingLanguage,
      rating: s.problem.rating ?? null,
      tags: s.problem.tags || [],
      passedTests: s.passedTestCount,
      time: new Date(s.creationTimeSeconds * 1000).toISOString(),
    }));

  return {
    platform: 'codeforces',
    handle: info.handle,
    rating: info.rating ?? null,
    maxRating: info.maxRating ?? null,
    rank: info.rank ?? 'unrated',
    solvedCount: solved.size,
    attemptedCount: attempted.size,
    medianSolvedRating: median(solvedRatings),
    tagStats,
    solvedKeys: [...solved],
    recentFailed,
  };
}

/** Whole problemset, cached for 6h (it's ~1MB and changes rarely). */
export function getCodeforcesProblemset() {
  return cached('cf:problemset', 6 * 60 * 60 * 1000, async () => {
    const { problems, problemStatistics } = await cf('problemset.problems');
    const solvedCount = new Map(problemStatistics.map((s) => [problemKey(s), s.solvedCount]));
    return problems
      .filter((p) => p.rating && p.type === 'PROGRAMMING')
      .map((p) => ({
        key: problemKey(p),
        title: `${p.contestId}${p.index}. ${p.name}`,
        url: problemUrl(p),
        rating: p.rating,
        tags: p.tags,
        solvedCount: solvedCount.get(problemKey(p)) || 0,
      }));
  });
}

function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
