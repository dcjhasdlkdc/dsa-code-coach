import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { extractCodeforcesSource, getCodeforcesSource, getLeetCodeSource } from '../src/services/submissionSource.js';
import { clearCache } from '../src/services/cache.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  clearCache();
  delete process.env.LEETCODE_SESSION;
});

const CF_HTML = `<html><body>
<pre id="program-source-text" class="prettyprint lang-cpp linenums program-source" style="padding: 0.5em;">#include &lt;bits/stdc++.h&gt;
int main() {
    if (a &amp;&amp; b) cout &lt;&lt; &quot;YES&quot; &lt;&lt; &#39;\\n&#39;;
}</pre></body></html>`;

test('extracts and decodes Codeforces source from submission HTML', () => {
  const code = extractCodeforcesSource(CF_HTML);
  assert.match(code, /#include <bits\/stdc\+\+\.h>/);
  assert.match(code, /if \(a && b\) cout << "YES" << '\\n';/);
  assert.equal(extractCodeforcesSource('<html>no code</html>'), null);
});

test('fetches CF source from contest URL, gym for big contest ids', async () => {
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(url);
    return { ok: true, status: 200, text: async () => CF_HTML };
  };
  const r = await getCodeforcesSource('1985', '123');
  assert.match(r.code, /int main/);
  await getCodeforcesSource('102345', '456');
  assert.equal(urls[0], 'https://codeforces.com/contest/1985/submission/123');
  assert.equal(urls[1], 'https://codeforces.com/gym/102345/submission/456');
});

test('reports a clear error when Cloudflare blocks the fetch', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 403, text: async () => '<title>Just a moment...</title>' });
  await assert.rejects(getCodeforcesSource('1', '999'), /blocked the automatic fetch/);
});

test('leetcode: explains missing session cookie', async () => {
  await assert.rejects(getLeetCodeSource('42'), /LEETCODE_SESSION/);
});

test('leetcode: returns code, language, verdict and failing test', async () => {
  process.env.LEETCODE_SESSION = 'abc';
  let sent;
  globalThis.fetch = async (_url, opts) => {
    sent = opts;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          submissionDetails: {
            code: 'class Solution {}',
            lang: { name: 'cpp', verboseName: 'C++' },
            question: { title: 'Two Sum', titleSlug: 'two-sum' },
            statusCode: 11,
            lastTestcase: '[3,3]\n6',
            expectedOutput: '[0,1]',
            codeOutput: '[0,0]',
          },
        },
      }),
    };
  };
  const r = await getLeetCodeSource('42');
  assert.match(sent.headers.Cookie, /LEETCODE_SESSION=abc/);
  assert.equal(JSON.parse(sent.body).variables.submissionId, 42);
  assert.equal(r.verdict, 'WRONG_ANSWER');
  assert.equal(r.language, 'C++');
  assert.equal(r.failingTest.got, '[0,0]');
});

test('network failure becomes a friendly 502, not a 500', async () => {
  globalThis.fetch = async () => {
    throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } });
  };
  await assert.rejects(getCodeforcesSource('2241', '380800481'), (e) => e.status === 502 && /Open submission/.test(e.message));
});

test('body read failure becomes a friendly 502', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => { throw new Error('terminated'); } });
  await assert.rejects(getCodeforcesSource('2241', '1'), (e) => e.status === 502);
});
