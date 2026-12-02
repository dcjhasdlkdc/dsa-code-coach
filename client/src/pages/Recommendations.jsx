import { useState } from 'react';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import { useFetch } from '../hooks.js';
import { ratingColor, difficultyColor, weaknessColor } from '../colors.js';

export default function Recommendations() {
  const { user } = useUser();
  const [tag, setTag] = useState('');
  const [count, setCount] = useState(10);

  const { data, error, loading, reload } = useFetch(
    () => api.recommendations({ platform: user.platform, handle: user.handle, count, tag: tag || undefined }),
    [user.platform, user.handle, count, tag],
    { enabled: !!user.handle }
  );

  if (!user.handle) return <div className="card">Enter your handle at the top right to get personalised problems.</div>;

  return (
    <div className="stack">
      <div className="card row-between wrap">
        <div>
          <h2>Targeted practice</h2>
          {data && (
            <p className="muted small">
              {data.platform === 'codeforces'
                ? `Target rating ${data.target.rating}. Problems are picked for your weakest topics.`
                : 'Picked from a curated interview set for your weakest topics.'}
            </p>
          )}
        </div>
        <div className="row">
          <label>Focus topic
            <select value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">Auto (weakest topics)</option>
              {data?.weakTags.map((w) => <option key={w.tag} value={w.tag}>{w.tag}</option>)}
            </select>
          </label>
          <label>Count
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <button className="ghost" onClick={reload}>Refresh</button>
        </div>
      </div>

      {data && (
        <div className="tags">
          <span className="muted small">Weakest topics:</span>
          {data.weakTags.map((w) => (
            <button
              key={w.tag}
              className={`chip ${tag === w.tag ? 'active' : ''}`}
              style={{ '--c': weaknessColor(w.weakness) }}
              aria-pressed={tag === w.tag}
              onClick={() => setTag(tag === w.tag ? '' : w.tag)}
            >
              {w.tag} <b>{Math.round(w.weakness * 100)}</b>
            </button>
          ))}
        </div>
      )}

      {loading && <div className="card muted">Scoring problems…</div>}
      {error && <div className="card error">{error}</div>}

      <div className="rec-grid">
        {data?.recommendations.map((r, i) => (
          <a
            key={r.key}
            className="card rec"
            href={r.url}
            target="_blank"
            rel="noreferrer"
            style={{ '--c': r.rating ? ratingColor(r.rating) : difficultyColor(r.difficulty), '--i': i }}
          >
            <div className="row-between">
              <span className="rank">#{i + 1}</span>
              <span className="rating-badge">{r.rating ?? r.difficulty}</span>
            </div>
            <h4>{r.title}</h4>
            <p className="small">{r.reason}</p>
            <div className="tags">
              {r.tags.slice(0, 4).map((t) => <span key={t} className={`tag ${t === r.primaryTag ? 'active' : ''}`}>{t}</span>)}
            </div>
            <div className="match">
              <div className="match-track"><div className="match-fill" style={{ width: `${Math.round(r.score * 100)}%` }} /></div>
              <span className="muted small">{Math.round(r.score * 100)}% match</span>
            </div>
          </a>
        ))}
        {data && data.recommendations.length === 0 && <div className="card muted">No matching unsolved problems. Try another topic.</div>}
      </div>
    </div>
  );
}
