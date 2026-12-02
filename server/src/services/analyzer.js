import { runHeuristics, normalizeLanguage } from './heuristics.js';
import { buildAnalysisPrompt } from '../prompts/analyze.js';
import { complete, parseJsonResponse } from './llm.js';

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };

/**
 * Pipeline: static heuristics -> prompt -> LLM -> parse -> normalise -> merge.
 */
export async function analyzeSubmission({ problem, code, language, verdict }) {
  const lang = normalizeLanguage(language);
  const staticFindings = runHeuristics(code, lang);

  const prompt = buildAnalysisPrompt({ problem, code, language: lang, verdict, staticFindings });
  const raw = await complete(prompt);
  const llm = normalize(parseJsonResponse(raw));

  // Merge: keep LLM issues, add static ones the LLM didn't already report on the same line
  const llmLines = new Set(llm.issues.map((i) => i.line));
  const extraStatic = staticFindings
    .filter((f) => !llmLines.has(f.line))
    .map(({ type, severity, line, description, tag }) => ({ type, severity, line, description, fix: '', tag, source: 'static' }));

  const issues = [...llm.issues.map((i) => ({ ...i, source: 'llm' })), ...extraStatic].sort(
    (a, b) => (SEVERITY_RANK[a.severity] ?? 3) - (SEVERITY_RANK[b.severity] ?? 3)
  );

  const tags = [...new Set([...llm.tags, ...extraStatic.map((f) => f.tag)].map((t) => t.toLowerCase()))];

  return { ...llm, issues, tags, language: lang, staticFindingsCount: staticFindings.length };
}

/** Defensive normalisation: never trust LLM output shape. */
function normalize(r = {}) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  return {
    summary: String(r.summary ?? ''),
    approach: String(r.approach ?? ''),
    isLikelyCorrect: typeof r.isLikelyCorrect === 'boolean' ? r.isLikelyCorrect : null,
    complexity: { time: r.complexity?.time ?? '?', space: r.complexity?.space ?? '?' },
    issues: arr(r.issues).map((i) => ({
      type: i.type ?? 'logic',
      severity: ['high', 'medium', 'low'].includes(i.severity) ? i.severity : 'medium',
      line: Number.isInteger(i.line) ? i.line : null,
      description: String(i.description ?? ''),
      fix: String(i.fix ?? ''),
    })),
    edgeCases: arr(r.edgeCases).map((e) => ({ input: String(e.input ?? ''), expected: String(e.expected ?? ''), why: String(e.why ?? '') })),
    optimized: r.optimized?.code || r.optimized?.idea
      ? {
          idea: String(r.optimized.idea ?? ''),
          complexity: { time: r.optimized.complexity?.time ?? '?', space: r.optimized.complexity?.space ?? '?' },
          code: String(r.optimized.code ?? ''),
        }
      : null,
    tags: arr(r.tags).map(String),
    tips: arr(r.tips).map(String),
  };
}
