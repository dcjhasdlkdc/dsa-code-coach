import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import AnalysisResult from '../components/AnalysisResult.jsx';
import JudgingLoader from '../components/JudgingLoader.jsx';
import Bookmarklet, { readImportFromHash, mapVerdict } from '../components/Bookmarklet.jsx';

const LANGUAGES = ['C++', 'Python', 'Java', 'JavaScript', 'C'];
const VERDICTS = ['', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 'RUNTIME_ERROR', 'MEMORY_LIMIT_EXCEEDED', 'OK'];

export const mapLanguage = (l = '') =>
  /\+\+|cpp/i.test(l) ? 'C++' : /py/i.test(l) ? 'Python' : /java(?!script)/i.test(l) ? 'Java' : /js|javascript|node|typescript/i.test(l) ? 'JavaScript' : /^c$|gnu c11|\bc\b/i.test(l) ? 'C' : 'C++';

const SAMPLE = `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    // maximum product of two distinct elements
    int best = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            int p = a[i] * a[j];
            best = max(best, p);
        }
    }
    cout << best << endl;
}`;

export default function Analyze() {
  const { user } = useUser();
  const location = useLocation();
  const prefill = location.state?.prefill;

  const [form, setForm] = useState({
    title: 'Maximum product of two elements',
    url: '',
    statement: 'Given n integers (-1e9 <= a_i <= 1e9, 2 <= n <= 2e5), print the maximum product of two distinct elements.',
    language: 'C++',
    verdict: 'WRONG_ANSWER',
    code: SAMPLE,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);
  const resultsRef = useRef(null);

  const [fetchState, setFetchState] = useState({ status: 'idle', message: '' });

  // Prefill from "Analyze" in Profile, then try to fetch the submission's code
  useEffect(() => {
    if (!prefill) return;
    const { source, ...fields } = prefill;
    setForm((f) => ({ ...f, ...fields, code: '', statement: '' }));
    setRecord(null);
    if (source) fetchCode(source);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  // Import from the "Send to Coach" bookmarklet (#import=... in the URL)
  useEffect(() => {
    const d = readImportFromHash();
    if (!d) return;
    setForm((f) => ({
      ...f,
      title: d.title || '',
      url: d.url || '',
      statement: '',
      code: d.code,
      language: mapLanguage(d.language),
      verdict: mapVerdict(d.verdict),
    }));
    setFetchState({ status: 'ok', message: 'Code imported from Codeforces. Paste the problem statement for a better review, then click Analyze.' });
    // Remove the code from the address bar
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  async function fetchCode(source) {
    setFetchState({ status: 'loading', message: 'Fetching your code…' });
    try {
      const data =
        source.platform === 'codeforces'
          ? await api.codeforcesSource(source.contestId, source.submissionId)
          : await api.leetcodeSource(source.submissionId);
      setForm((f) => ({
        ...f,
        code: data.code,
        ...(data.language ? { language: mapLanguage(data.language) } : {}),
        ...(data.verdict && data.verdict !== 'Accepted' ? { verdict: data.verdict } : {}),
        ...(data.failingTest
          ? { statement: `Failing test input:\n${data.failingTest.input}\nExpected: ${data.failingTest.expected}\nGot: ${data.failingTest.got}` }
          : {}),
      }));
      setFetchState({ status: 'ok', message: 'Code fetched. Add the problem statement for a better review, then click Analyze.' });
    } catch (err) {
      setFetchState({ status: 'error', message: err.message });
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    // Bring the judging animation / results into view (they sit at the top of the right column)
    requestAnimationFrame(() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultsRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    try {
      const rec = await api.analyze({
        userId: user.handle || undefined,
        platform: prefill ? user.platform : 'other',
        problem: { title: form.title || undefined, url: form.url || undefined, statement: form.statement || undefined },
        language: form.language,
        verdict: form.verdict || undefined,
        code: form.code,
      });
      setRecord(rec);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-2">
      <form className="card form accent-blue" onSubmit={submit}>
        <h2>Analyze a submission</h2>
        <label>Problem title<input value={form.title} onChange={set('title')} /></label>
        <label>Problem URL<input value={form.url} onChange={set('url')} placeholder="https://codeforces.com/problemset/problem/..." /></label>
        <label>
          Statement / constraints <span className="muted">(paste for best results)</span>
          <textarea rows={4} value={form.statement} onChange={set('statement')} />
        </label>
        <div className="row">
          <label>Language
            <select value={form.language} onChange={set('language')}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>Judge verdict
            <select value={form.verdict} onChange={set('verdict')}>
              {VERDICTS.map((v) => <option key={v} value={v}>{v || 'Unknown'}</option>)}
            </select>
          </label>
        </div>
        {fetchState.status !== 'idle' && (
          <div className={`notice ${fetchState.status}`}>
            {fetchState.message}
            {fetchState.status === 'error' && prefill?.source?.platform === 'codeforces' && (
              <div className="small" style={{ marginTop: '0.4rem' }}>Tip: use the <b>⚡ Send to Coach</b> button (setup on the right) to import code in one click.</div>
            )}
            {fetchState.status === 'error' && prefill?.source?.submissionUrl && (
              <>
                {' '}
                <a href={prefill.source.submissionUrl} target="_blank" rel="noreferrer">Open submission ↗</a>
                {' '}
                <button type="button" className="ghost small" onClick={() => fetchCode(prefill.source)}>Retry</button>
              </>
            )}
          </div>
        )}
        <label>
          Code {!form.code && <span className="muted">(paste your solution here)</span>}
          <textarea
            placeholder="Paste your code here…"
            className="code"
            rows={18}
            spellCheck={false}
            value={form.code}
            onChange={set('code')}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const { selectionStart: s, selectionEnd: end, value } = e.target;
                const next = value.slice(0, s) + '    ' + value.slice(end);
                setForm({ ...form, code: next });
                requestAnimationFrame(() => (e.target.selectionStart = e.target.selectionEnd = s + 4));
              }
            }}
          />
        </label>
        {error && <div className="error">{error}</div>}
        <button className={`primary ${loading ? 'is-loading' : ''}`} disabled={loading || form.code.trim().length < 10}>{loading ? 'Analyzing…' : 'Analyze code'}</button>
        {form.code.trim().length < 10 && <p className="muted small">Paste your code above to enable analysis.</p>}
        {!user.handle && <p className="muted small">Set your handle at the top right to personalise practice suggestions.</p>}
      </form>

      <div ref={resultsRef} className="results-col">
        {loading && <JudgingLoader />}
        {!loading && !record && (
          <div className="card how">
            <h3>How the coach reviews your code</h3>
            <ol>
              <li>Static checks flag common bugs (overflow, slow I/O, recursion limits, O(n²) loops).</li>
              <li>The LLM verifies those suspicions, finds logic errors, and lists failing edge cases.</li>
              <li>You get an optimized solution, and the mistake tags feed your practice recommendations.</li>
            </ol>
          </div>
        )}
        {record && <AnalysisResult result={record.result} />}
        {!record && !loading && <Bookmarklet />}
      </div>
    </div>
  );
}
