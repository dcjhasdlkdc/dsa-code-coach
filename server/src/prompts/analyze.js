/**
 * Prompt engineering for code analysis.
 * Key ideas (good interview talking points):
 *  - Role + strict JSON schema -> parseable, UI-renderable output
 *  - Static findings injected as "suspicions" -> LLM verifies instead of hallucinating
 *  - Verdict (WA/TLE/RE) given as context -> focuses the search for the bug
 *  - Low temperature -> consistent, deterministic-ish reviews
 */

export const ANALYSIS_SCHEMA_HINT = `{
  "summary": "1-2 sentence overview of the approach the user took",
  "approach": "name of the user's approach, e.g. 'brute force', 'two pointers'",
  "isLikelyCorrect": true,
  "complexity": { "time": "O(...)", "space": "O(...)" },
  "issues": [
    {
      "type": "logic | edge_case | performance | runtime | style",
      "severity": "high | medium | low",
      "line": 12,
      "description": "what is wrong and why",
      "fix": "concrete change to make"
    }
  ],
  "edgeCases": [ { "input": "small concrete test input", "expected": "expected output", "why": "what it breaks" } ],
  "optimized": {
    "idea": "the better approach in plain words",
    "complexity": { "time": "O(...)", "space": "O(...)" },
    "code": "full optimized solution in the SAME language"
  },
  "tags": ["topic tags relevant to the mistakes, Codeforces style: dp, greedy, math, binary search, graphs, ..."],
  "tips": ["short learning tips"]
}`;

export function buildAnalysisPrompt({ problem, code, language, verdict, staticFindings }) {
  const findings = staticFindings.length
    ? staticFindings.map((f) => `- line ${f.line}: [${f.type}] ${f.description}`).join('\n')
    : '- none';

  const system = `You are an expert competitive programming coach (Codeforces Grandmaster level).
You review a student's solution, find logical errors, missed edge cases and inefficiencies,
and explain them clearly. Be precise: reference line numbers, give concrete failing inputs.
Do not invent bugs: if the code is correct, say so and focus on optimisation and style.
Respond with ONLY valid JSON matching this schema (no markdown fences):
${ANALYSIS_SCHEMA_HINT}`;

  const user = `PROBLEM:
${problem?.title ? `Title: ${problem.title}\n` : ''}${problem?.url ? `URL: ${problem.url}\n` : ''}${problem?.statement || '(statement not provided - infer from code and title)'}
${problem?.constraints ? `Constraints: ${problem.constraints}` : ''}

LANGUAGE: ${language}
JUDGE VERDICT: ${verdict || 'unknown'}

STATIC ANALYZER SUSPICIONS (verify each; drop false positives):
${findings}

CODE (line-numbered):
${code
  .split('\n')
  .map((l, i) => `${String(i + 1).padStart(3)} | ${l}`)
  .join('\n')}`;

  return { system, user };
}
