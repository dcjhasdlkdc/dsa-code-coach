/**
 * Fast, deterministic static checks that run BEFORE the LLM.
 * Two purposes:
 *   1. Ground the LLM: findings are injected into the prompt so it confirms
 *      or rejects concrete suspicions instead of guessing.
 *   2. Graceful degradation: if the LLM is down / in mock mode, users still
 *      get useful feedback.
 * Each rule: { id, tag, languages, test(code, lines) -> [{line, message}] }
 */

const lineOf = (code, index) => code.slice(0, index).split('\n').length;

function matchAll(code, regex) {
  const out = [];
  for (const m of code.matchAll(regex)) out.push({ match: m, line: lineOf(code, m.index) });
  return out;
}

const RULES = [
  {
    id: 'int-overflow',
    tag: 'math',
    type: 'edge_case',
    severity: 'high',
    languages: ['cpp', 'c', 'java'],
    test(code) {
      // int variables multiplied / accumulated -> classic overflow at 1e5 * 1e5
      if (/long\s+long|int64_t|\blong\b/.test(code)) return [];
      return matchAll(code, /\bint\s+\w+\s*=\s*[^;]*\*[^;]*;/g).map(({ line }) => ({
        line,
        message: 'Product stored in a 32-bit int; values up to 1e5 * 1e5 overflow. Consider long long.',
      }));
    },
  },
  {
    id: 'endl-in-loop',
    tag: 'implementation',
    type: 'performance',
    severity: 'low',
    languages: ['cpp'],
    test(code) {
      if (!/for\s*\(|while\s*\(/.test(code)) return [];
      return matchAll(code, /<<\s*endl/g).slice(0, 1).map(({ line }) => ({
        line,
        message: 'std::endl flushes the stream each time; use "\\n" in output-heavy loops.',
      }));
    },
  },
  {
    id: 'no-fast-io',
    tag: 'implementation',
    type: 'performance',
    severity: 'low',
    languages: ['cpp'],
    test(code) {
      if (!/\bcin\s*>>/.test(code) || /sync_with_stdio/.test(code)) return [];
      return [{ line: 1, message: 'cin without ios::sync_with_stdio(false); may TLE on large input.' }];
    },
  },
  {
    id: 'nested-loops',
    tag: 'brute force',
    type: 'performance',
    severity: 'medium',
    languages: ['cpp', 'c', 'java', 'python', 'javascript'],
    test(code, lang) {
      const loop = lang === 'python' ? /^\s*for\s+\w+\s+in\b/ : /\bfor\s*\(/;
      const lines = code.split('\n');
      const loopLines = lines.map((l, i) => (loop.test(l) ? i : -1)).filter((i) => i >= 0);
      // crude nesting detection by indentation depth
      const indent = (l) => l.match(/^\s*/)[0].length;
      const nested = [];
      for (let a = 0; a < loopLines.length; a++) {
        for (let b = a + 1; b < loopLines.length; b++) {
          const outer = loopLines[a];
          const inner = loopLines[b];
          if (inner - outer < 6 && indent(lines[inner]) > indent(lines[outer])) {
            nested.push({ line: outer + 1, message: 'Nested loops detected -> likely O(n^2). Check constraints (n up to 1e5 needs O(n log n)).' });
            break;
          }
        }
      }
      return nested.slice(0, 1);
    },
  },
  {
    id: 'python-recursion-limit',
    tag: 'dfs and similar',
    type: 'edge_case',
    severity: 'medium',
    languages: ['python'],
    test(code) {
      const fn = code.match(/def\s+(\w+)\s*\(/g) || [];
      const recursive = fn.some((d) => {
        const name = d.match(/def\s+(\w+)/)[1];
        return code.split(d)[1]?.includes(`${name}(`);
      });
      if (!recursive || /setrecursionlimit/.test(code)) return [];
      return [{ line: 1, message: 'Recursive function without sys.setrecursionlimit; default limit (~1000) breaks on deep inputs.' }];
    },
  },
  {
    id: 'mutable-default',
    tag: 'implementation',
    type: 'logic',
    severity: 'medium',
    languages: ['python'],
    test(code) {
      return matchAll(code, /def\s+\w+\([^)]*=\s*(\[\]|\{\})/g).map(({ line }) => ({
        line,
        message: 'Mutable default argument is shared across calls (state leaks between test cases).',
      }));
    },
  },
  {
    id: 'binary-search-mid',
    tag: 'binary search',
    type: 'edge_case',
    severity: 'medium',
    languages: ['cpp', 'c', 'java'],
    test(code) {
      return matchAll(code, /\(\s*(\w+)\s*\+\s*(\w+)\s*\)\s*\/\s*2/g).map(({ line }) => ({
        line,
        message: '(lo + hi) / 2 can overflow for large bounds; use lo + (hi - lo) / 2.',
      }));
    },
  },
  {
    id: 'global-not-reset',
    tag: 'implementation',
    type: 'logic',
    severity: 'medium',
    languages: ['cpp'],
    test(code) {
      const multiTest = /while\s*\(\s*t\s*--\s*\)|for\s*\([^)]*<\s*t\s*;/.test(code);
      const hasGlobalArray = /^\s*(int|long long|bool|vector<[^>]+>)\s+\w+\s*\[[^\]]+\]\s*;/m.test(code);
      const resets = /memset|fill\s*\(|\.clear\(\)|\.assign\(/.test(code);
      if (multiTest && hasGlobalArray && !resets) {
        return [{ line: 1, message: 'Multiple test cases but global arrays are never reset (memset/fill) between them.' }];
      }
      return [];
    },
  },
];

export function runHeuristics(code, language) {
  const lang = normalizeLanguage(language);
  const findings = [];
  for (const rule of RULES) {
    if (!rule.languages.includes(lang)) continue;
    for (const hit of rule.test(code, lang)) {
      findings.push({
        ruleId: rule.id,
        type: rule.type,
        severity: rule.severity,
        tag: rule.tag,
        line: hit.line,
        description: hit.message,
        source: 'static',
      });
    }
  }
  return findings;
}

export function normalizeLanguage(language = '') {
  const l = language.toLowerCase();
  if (['c++', 'cpp', 'g++', 'clang++'].some((x) => l.includes(x))) return 'cpp';
  if (l.includes('py')) return 'python';
  if (l.includes('java') && !l.includes('script')) return 'java';
  if (l.includes('js') || l.includes('javascript') || l.includes('node')) return 'javascript';
  if (l === 'c') return 'c';
  return l;
}
