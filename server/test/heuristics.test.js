import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeuristics, normalizeLanguage } from '../src/services/heuristics.js';

test('detects int overflow on products in C++', () => {
  const code = `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int a,b; cin>>a>>b; int p = a * b; cout<<p; }`;
  const ids = runHeuristics(code, 'GNU C++17').map((f) => f.ruleId);
  assert.ok(ids.includes('int-overflow'));
  assert.ok(ids.includes('no-fast-io'));
});

test('no overflow warning when long long is used', () => {
  const code = `int main(){ long long a,b; int p = a * b; }`;
  assert.ok(!runHeuristics(code, 'cpp').some((f) => f.ruleId === 'int-overflow'));
});

test('detects mutable default argument and missing recursion limit in Python', () => {
  const code = `def dfs(u, seen=[]):\n    seen.append(u)\n    for v in g[u]:\n        dfs(v, seen)\n`;
  const ids = runHeuristics(code, 'Python 3').map((f) => f.ruleId);
  assert.ok(ids.includes('mutable-default'));
  assert.ok(ids.includes('python-recursion-limit'));
});

test('detects nested loops', () => {
  const code = `for (int i = 0; i < n; i++) {\n    for (int j = 0; j < n; j++) {\n        ans += a[i] * a[j];\n    }\n}`;
  assert.ok(runHeuristics(code, 'cpp').some((f) => f.ruleId === 'nested-loops'));
});

test('normalizes language names', () => {
  assert.equal(normalizeLanguage('GNU G++20 13.2'), 'cpp');
  assert.equal(normalizeLanguage('PyPy 3-64'), 'python');
  assert.equal(normalizeLanguage('Java 21'), 'java');
  assert.equal(normalizeLanguage('JavaScript V8'), 'javascript');
});
