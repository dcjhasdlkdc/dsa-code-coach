import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCodeforcesProfile } from '../src/services/codeforces.js';
import { buildLeetCodeProfile } from '../src/services/leetcode.js';
import { computeWeakness, recommend, targetRating } from '../src/services/recommender.js';

const sub = (id, contestId, index, tags, verdict, rating = 1200) => ({
  id,
  verdict,
  programmingLanguage: 'GNU C++17',
  creationTimeSeconds: 1700000000 + id,
  passedTestCount: 3,
  problem: { contestId, index, name: `P${contestId}${index}`, tags, rating },
});

const submissions = [
  // greedy: solved cleanly
  sub(1, 1, 'A', ['greedy'], 'OK'),
  sub(2, 2, 'A', ['greedy'], 'OK'),
  sub(3, 3, 'A', ['greedy', 'math'], 'OK'),
  // dp: lots of WA, one solve
  sub(4, 4, 'B', ['dp'], 'WRONG_ANSWER'),
  sub(5, 4, 'B', ['dp'], 'WRONG_ANSWER'),
  sub(6, 4, 'B', ['dp'], 'OK'),
  sub(7, 5, 'B', ['dp', 'greedy'], 'TIME_LIMIT_EXCEEDED'),
];

const cfProfile = buildCodeforcesProfile({ handle: 'student', rating: 1240, maxRating: 1300, rank: 'pupil' }, submissions);

test('builds codeforces profile with per-tag stats', () => {
  assert.equal(cfProfile.solvedCount, 4);
  assert.equal(cfProfile.attemptedCount, 5);
  assert.deepEqual(cfProfile.tagStats.dp, { solved: 1, attempted: 2, wrong: 3, total: 4 });
  assert.equal(cfProfile.recentFailed.length, 3);
  assert.equal(cfProfile.recentFailed[0].verdict, 'WRONG_ANSWER');
});

test('dp is weaker than greedy', () => {
  const w = computeWeakness(cfProfile);
  const dp = w.find((x) => x.tag === 'dp');
  const greedy = w.find((x) => x.tag === 'greedy');
  assert.ok(dp.weakness > greedy.weakness, `dp ${dp.weakness} should exceed greedy ${greedy.weakness}`);
});

test('coach mistakes raise a tag weakness', () => {
  const base = computeWeakness(cfProfile).find((x) => x.tag === 'greedy').weakness;
  const withMistakes = computeWeakness(cfProfile, { greedy: 5 }).find((x) => x.tag === 'greedy').weakness;
  assert.ok(withMistakes > base);
});

test('target rating is rating rounded + 100', () => {
  assert.equal(targetRating(cfProfile), 1300);
  assert.equal(targetRating({ rating: null, medianSolvedRating: null }), 1000);
});

test('recommends unsolved problems near target rating, dp first', () => {
  const problemset = [
    { key: '4B', title: 'solved dp', url: 'x', rating: 1300, tags: ['dp'], solvedCount: 9000 },
    { key: '10C', title: 'dp near', url: 'x', rating: 1300, tags: ['dp'], solvedCount: 5000 },
    { key: '11C', title: 'greedy near', url: 'x', rating: 1300, tags: ['greedy'], solvedCount: 5000 },
    { key: '12C', title: 'too hard', url: 'x', rating: 2400, tags: ['dp'], solvedCount: 5000 },
    { key: '13C', title: 'special', url: 'x', rating: 1300, tags: ['*special', 'dp'], solvedCount: 5000 },
  ];
  const { recommendations } = recommend({ profile: cfProfile, problemset, count: 5 });
  const keys = recommendations.map((r) => r.key);
  assert.ok(!keys.includes('4B'), 'excludes solved');
  assert.ok(!keys.includes('12C'), 'excludes far-off ratings');
  assert.ok(!keys.includes('13C'), 'excludes *special');
  assert.equal(keys[0], '10C');
  assert.match(recommendations[0].reason, /dp/);
});

test('leetcode recommendations come from curated pool and respect weak tags', () => {
  const profile = buildLeetCodeProfile({
    matchedUser: {
      username: 'lcuser',
      profile: { ranking: 500000 },
      submitStatsGlobal: { acSubmissionNum: [
        { difficulty: 'All', count: 150 }, { difficulty: 'Easy', count: 60 },
        { difficulty: 'Medium', count: 80 }, { difficulty: 'Hard', count: 10 },
      ] },
      tagProblemCounts: {
        fundamental: [{ tagName: 'Array', tagSlug: 'array', problemsSolved: 100 }],
        intermediate: [{ tagName: 'Hash Table', tagSlug: 'hash-table', problemsSolved: 40 }],
        advanced: [{ tagName: 'Dynamic Programming', tagSlug: 'dp', problemsSolved: 2 }],
      },
    },
    recentAcSubmissionList: [{ title: 'Coin Change', titleSlug: 'coin-change', timestamp: '1700000000', lang: 'cpp' }],
  });
  const res = recommend({ profile, problemset: null, count: 6 });
  assert.equal(res.recommendations.length, 6);
  assert.ok(!res.recommendations.some((r) => r.key === 'coin-change'), 'excludes recently solved');
  assert.ok(res.weakTags[0].weakness >= res.weakTags[4].weakness);
});
