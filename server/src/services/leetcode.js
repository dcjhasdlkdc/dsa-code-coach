import { HttpError } from '../middleware/errors.js';
import { cached } from './cache.js';

const ENDPOINT = 'https://leetcode.com/graphql';

const PROFILE_QUERY = `
query coachProfile($username: String!) {
  matchedUser(username: $username) {
    username
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count submissions } }
    tagProblemCounts {
      advanced { tagName tagSlug problemsSolved }
      intermediate { tagName tagSlug problemsSolved }
      fundamental { tagName tagSlug problemsSolved }
    }
  }
  recentAcSubmissionList(username: $username, limit: 20) { id title titleSlug timestamp lang }
}`;

export function getLeetCodeProfile(username) {
  return cached(`lc:profile:${username.toLowerCase()}`, 10 * 60 * 1000, async () => {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        'User-Agent': 'Mozilla/5.0 (DSA-Code-Coach)',
      },
      body: JSON.stringify({ query: PROFILE_QUERY, variables: { username } }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new HttpError(502, `LeetCode API error (${res.status})`);
    const { data, errors } = await res.json();
    if (errors?.length || !data?.matchedUser) throw new HttpError(404, `LeetCode user "${username}" not found`);
    return buildLeetCodeProfile(data);
  });
}

/** Pure function (unit-tested) */
export function buildLeetCodeProfile(data) {
  const u = data.matchedUser;
  const counts = Object.fromEntries(u.submitStatsGlobal.acSubmissionNum.map((d) => [d.difficulty, d.count]));
  const tagStats = {};
  for (const level of ['fundamental', 'intermediate', 'advanced']) {
    for (const t of u.tagProblemCounts?.[level] || []) {
      tagStats[t.tagName] = { solved: t.problemsSolved, attempted: t.problemsSolved, wrong: null, total: null };
    }
  }
  const recent = (data.recentAcSubmissionList || []).map((s) => ({
    submissionId: s.id ?? null,
    title: s.title,
    slug: s.titleSlug,
    url: `https://leetcode.com/problems/${s.titleSlug}/`,
    language: s.lang,
    time: new Date(Number(s.timestamp) * 1000).toISOString(),
  }));

  return {
    platform: 'leetcode',
    handle: u.username,
    ranking: u.profile?.ranking ?? null,
    solvedCount: counts.All ?? 0,
    byDifficulty: { easy: counts.Easy ?? 0, medium: counts.Medium ?? 0, hard: counts.Hard ?? 0 },
    tagStats,
    solvedKeys: recent.map((r) => r.slug), // only recent ACs are public
    recentAccepted: recent,
  };
}
