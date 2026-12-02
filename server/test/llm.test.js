import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSubmission } from '../src/services/analyzer.js';
import { parseJsonResponse } from '../src/services/llm.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const geminiReply = (obj) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }),
});

test('gemini path: builds request, parses, merges static findings', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-key';
  let captured;
  globalThis.fetch = async (url, opts) => {
    captured = { url, body: JSON.parse(opts.body), headers: opts.headers };
    return geminiReply({
      summary: 'Brute force over all pairs.',
      approach: 'brute force',
      isLikelyCorrect: false,
      complexity: { time: 'O(n^2)', space: 'O(n)' },
      issues: [{ type: 'logic', severity: 'high', line: 9, description: 'best=0 is wrong when all products are negative', fix: 'init with LLONG_MIN' }],
      edgeCases: [{ input: '2\n-3 5', expected: '-15', why: 'only negative product' }],
      optimized: { idea: 'sort; answer is max(a0*a1, a[n-1]*a[n-2])', complexity: { time: 'O(n log n)', space: 'O(1)' }, code: '...' },
      tags: ['Math', 'sortings'],
      tips: ['Check sign cases'],
    });
  };

  const code = 'int main(){ int n; cin>>n; int best = 0;\n for(int i=0;i<n;i++){\n   for(int j=i+1;j<n;j++){ int p = a[i]*a[j]; } } }';
  const r = await analyzeSubmission({ problem: { title: 'Max product' }, code, language: 'C++', verdict: 'WRONG_ANSWER' });

  assert.match(captured.url, /generativelanguage\.googleapis\.com/);
  assert.equal(captured.headers['x-goog-api-key'], 'test-key');
  assert.equal(captured.body.generationConfig.responseMimeType, 'application/json');
  assert.match(captured.body.contents[0].parts[0].text, /STATIC ANALYZER SUSPICIONS/);

  assert.equal(r.isLikelyCorrect, false);
  assert.equal(r.issues[0].severity, 'high');
  assert.ok(r.issues.some((i) => i.source === 'llm'));
  assert.ok(r.issues.some((i) => i.source === 'static'));
  assert.ok(r.tags.includes('math'), 'tags lower-cased and deduped');
  assert.equal(r.optimized.complexity.time, 'O(n log n)');
});

test('gemini path: retries on 429 then succeeds', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'k';
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) return { ok: false, status: 429, text: async () => 'rate limited' };
    return geminiReply({ summary: 'ok', issues: [], tags: [] });
  };
  const r = await analyzeSubmission({ code: 'print(sum(map(int,input().split())))', language: 'Python' });
  assert.equal(calls, 2);
  assert.equal(r.summary, 'ok');
});

test('parseJsonResponse handles fenced and prose-wrapped JSON', () => {
  assert.deepEqual(parseJsonResponse('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonResponse('Here you go: {"a":2} hope it helps'), { a: 2 });
  assert.throws(() => parseJsonResponse('no json here'));
});

test('gemini: sends thinkingLevel low by default', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'k';
  delete process.env.GEMINI_THINKING_LEVEL;
  let body;
  globalThis.fetch = async (_u, o) => {
    body = JSON.parse(o.body);
    return geminiReply({ summary: 's', issues: [], tags: [] });
  };
  await analyzeSubmission({ code: 'print(sum(map(int,input().split())))', language: 'Python' });
  assert.equal(body.generationConfig.thinkingConfig.thinkingLevel, 'low');
});

test('gemini: falls back without thinkingConfig if the model rejects it', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'k';
  const bodies = [];
  globalThis.fetch = async (_u, o) => {
    bodies.push(JSON.parse(o.body));
    if (bodies.length === 1) return { ok: false, status: 400, text: async () => 'Thinking level is not supported for this model' };
    return geminiReply({ summary: 'ok', issues: [], tags: [] });
  };
  const r = await analyzeSubmission({ code: 'print(sum(map(int,input().split())))', language: 'Python' });
  assert.equal(r.summary, 'ok');
  assert.equal(bodies[1].generationConfig.thinkingConfig, undefined);
});

test('gemini: timeout becomes a friendly 504', async () => {
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'k';
  globalThis.fetch = async () => {
    throw Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' });
  };
  await assert.rejects(
    analyzeSubmission({ code: 'print(sum(map(int,input().split())))', language: 'Python' }),
    (e) => e.status === 504 && /longer than/.test(e.message)
  );
});
