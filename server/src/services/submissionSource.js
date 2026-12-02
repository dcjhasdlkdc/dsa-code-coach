import { HttpError } from '../middleware/errors.js';
import { cached } from './cache.js';

/**
 * Fetch the SOURCE CODE of a submission.
 * Neither platform's official API returns code, so:
 *  - Codeforces: submissions are public -> read the submission page HTML
 *    and extract <pre id="program-source-text">. Cloudflare may block this
 *    sometimes; the UI then falls back to "paste your code".
 *  - LeetCode: code is private -> GraphQL `submissionDetails` with the user's
 *    own LEETCODE_SESSION cookie (set in server/.env).
 */

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

export function decodeHtml(s) {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/\r\n/g, '\n');
}

/** Pure parser (unit-tested) */
export function extractCodeforcesSource(html) {
  const m = html.match(/<pre[^>]*id="program-source-text"[^>]*>([\s\S]*?)<\/pre>/i);
  return m ? decodeHtml(m[1]) : null;
}

export function getCodeforcesSource(contestId, submissionId) {
  return cached(`cf:src:${submissionId}`, 24 * 60 * 60 * 1000, async () => {
    // Gym contests (id >= 100000) live under /gym
    const section = Number(contestId) >= 100000 ? 'gym' : 'contest';
    const url = `https://codeforces.com/${section}/${contestId}/submission/${submissionId}`;
    let res;
    let html = '';
    try {
      res = await fetch(url, { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(20_000) });
      html = await res.text();
    } catch (err) {
      // Network errors, resets, timeouts, TLS problems: log the cause, show a friendly message
      console.warn(`[codeforces] fetch failed for ${url}:`, err.cause?.code || err.cause?.message || err.message);
      throw new HttpError(
        502,
        'Could not fetch the code from Codeforces (connection blocked or timed out). Click "Open submission", copy the code and paste it.'
      );
    }
    console.info(`[codeforces] ${url} -> HTTP ${res.status}, ${html.length} bytes`);
    const code = res.ok ? extractCodeforcesSource(html) : null;
    if (!code) {
      const blocked = res.status === 403 || /Just a moment|cf-challenge|challenge-platform/i.test(html);
      throw new HttpError(
        502,
        blocked
          ? 'Codeforces blocked the automatic fetch (anti-bot check). Click "Open submission", copy the code and paste it.'
          : 'Source code is not visible for this submission (e.g. a running contest). Paste your code instead.'
      );
    }
    return { code, url };
  });
}

const LC_DETAILS_QUERY = `
query submissionDetails($submissionId: Int!) {
  submissionDetails(submissionId: $submissionId) {
    code
    lang { name verboseName }
    question { title titleSlug }
    statusCode
    runtimeError
    compileError
    lastTestcase
    expectedOutput
    codeOutput
  }
}`;

const LC_STATUS = { 10: 'Accepted', 11: 'WRONG_ANSWER', 12: 'MEMORY_LIMIT_EXCEEDED', 14: 'TIME_LIMIT_EXCEEDED', 15: 'RUNTIME_ERROR', 20: 'COMPILATION_ERROR' };

export async function getLeetCodeSource(submissionId) {
  const session = process.env.LEETCODE_SESSION;
  if (!session) {
    throw new HttpError(
      400,
      'LeetCode keeps code private. Add LEETCODE_SESSION (and LEETCODE_CSRF) from your browser cookies to server/.env and restart the server, or paste your code.'
    );
  }
  const csrf = process.env.LEETCODE_CSRF || '';
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      ...BROWSER_HEADERS,
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      Cookie: `LEETCODE_SESSION=${session}; csrftoken=${csrf}`,
      'x-csrftoken': csrf,
    },
    body: JSON.stringify({ query: LC_DETAILS_QUERY, variables: { submissionId: Number(submissionId) } }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = await res.json().catch(() => null);
  const d = body?.data?.submissionDetails;
  if (!d?.code) {
    throw new HttpError(
      res.status === 403 || !d ? 401 : 502,
      'LeetCode refused the request. Your LEETCODE_SESSION cookie may have expired; copy a fresh one into server/.env.'
    );
  }
  return {
    code: d.code,
    language: d.lang?.verboseName || d.lang?.name,
    title: d.question?.title,
    url: `https://leetcode.com/problems/${d.question?.titleSlug}/`,
    verdict: LC_STATUS[d.statusCode] || null,
    failingTest: d.lastTestcase ? { input: d.lastTestcase, expected: d.expectedOutput, got: d.codeOutput } : null,
  };
}
