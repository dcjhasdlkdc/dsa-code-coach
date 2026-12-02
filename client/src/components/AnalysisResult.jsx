import { useState } from 'react';

const TYPE_LABEL = {
  logic: 'Logic error',
  edge_case: 'Edge case',
  performance: 'Performance',
  runtime: 'Runtime error',
  style: 'Style',
};

export default function AnalysisResult({ result }) {
  const [copied, setCopied] = useState(false);
  if (!result) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.optimized.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="result">
      <section className="card reveal accent-violet" style={{ '--i': 0 }}>
        <div className="row-between">
          <h3>Summary</h3>
          {result.isLikelyCorrect !== null && (
            <span className={`verdict-badge ${result.isLikelyCorrect ? 'ok' : 'wa'}`}>
              {result.isLikelyCorrect ? 'Looks correct' : 'Likely wrong answer'}
            </span>
          )}
        </div>
        <p>{result.summary}</p>
        <div className="meta">
          {result.approach && <span>Approach: <b>{result.approach}</b></span>}
          <span>Time: <b>{result.complexity.time}</b></span>
          <span>Space: <b>{result.complexity.space}</b></span>
        </div>
        {result.tags?.length > 0 && (
          <div className="tags">{result.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>
        )}
      </section>

      <section className="card reveal" style={{ '--i': 1 }}>
        <h3>Issues found ({result.issues.length})</h3>
        {result.issues.length === 0 && <p className="muted">No issues detected.</p>}
        <ul className="issues">
          {result.issues.map((i, idx) => (
            <li key={idx} className={`issue sev-${i.severity}`} style={{ '--i': idx }}>
              <div className="issue-head">
                <span className={`sev sev-${i.severity}`}>{i.severity}</span>
                <span className="issue-type">{TYPE_LABEL[i.type] || i.type}</span>
                {i.line && <span className="muted">line {i.line}</span>}
                <span className={`source ${i.source}`}>{i.source === 'static' ? 'Static check' : 'AI review'}</span>
              </div>
              <p>{i.description}</p>
              {i.fix && <p className="fix"><b>Fix:</b> {i.fix}</p>}
            </li>
          ))}
        </ul>
      </section>

      {result.edgeCases?.length > 0 && (
        <section className="card reveal" style={{ '--i': 2 }}>
          <h3>Edge cases to test</h3>
          <table>
            <thead><tr><th>Input</th><th>Expected</th><th>Why it matters</th></tr></thead>
            <tbody>
              {result.edgeCases.map((e, idx) => (
                <tr key={idx}>
                  <td><code>{e.input}</code></td>
                  <td><code>{e.expected}</code></td>
                  <td>{e.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {result.optimized && (
        <section className="card reveal accent-green" style={{ '--i': 3 }}>
          <div className="row-between">
            <h3>Optimized solution</h3>
            <span className="muted">
              <span className="cx">{result.optimized.complexity.time} time</span>
              <span className="cx">{result.optimized.complexity.space} space</span>
            </span>
          </div>
          <p>{result.optimized.idea}</p>
          {result.optimized.code && (
            <div className="code-wrap">
              <button className="ghost small copy" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
              <pre><code>{result.optimized.code}</code></pre>
            </div>
          )}
        </section>
      )}

      {result.tips?.length > 0 && (
        <section className="card reveal" style={{ '--i': 4 }}>
          <h3>Tips</h3>
          <ul>{result.tips.map((t, idx) => <li key={idx}>{t}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
