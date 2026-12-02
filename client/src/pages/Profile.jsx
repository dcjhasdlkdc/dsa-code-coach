import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import { useFetch } from '../hooks.js';
import { mapLanguage } from './Analyze.jsx';
import { ratingColor, weaknessColor } from '../colors.js';


export default function Profile() {
  const { user } = useUser();
  const navigate = useNavigate();
  const { data: p, error, loading, reload } = useFetch(
    () => api.profile(user.platform, user.handle),
    [user.platform, user.handle],
    { enabled: !!user.handle }
  );

  if (!user.handle) return <div className="card">Enter your Codeforces or LeetCode handle at the top right.</div>;
  if (loading) return <div className="card muted">Fetching {user.platform} profile…</div>;
  if (error) return <div className="card error">{error} <button className="ghost small" onClick={reload}>Retry</button></div>;
  if (!p) return null;

  const isCF = p.platform === 'codeforces';
  const maxW = Math.max(...p.weakness.map((w) => w.weakness), 0.01);

  return (
    <div className="stack">
      <div className="stats">
        <Stat label="Handle" value={p.handle} color={isCF ? ratingColor(p.rating) : undefined} />
        {isCF ? (
          <>
            <Stat label="Rating" value={p.rating ?? 'unrated'} sub={p.rank} color={ratingColor(p.rating)} />
            <Stat label="Max rating" value={p.maxRating ?? '-'} color={ratingColor(p.maxRating)} />
            <Stat label="Solved / attempted" value={`${p.solvedCount} / ${p.attemptedCount}`} />
          </>
        ) : (
          <>
            <Stat label="Solved" value={p.solvedCount} />
            <Stat
              label="Easy, medium, hard"
              value={
                <span className="diff-split">
                  <span style={{ color: '#3ddc84' }}>{p.byDifficulty.easy}</span>
                  <span style={{ color: '#ffa53a' }}>{p.byDifficulty.medium}</span>
                  <span style={{ color: '#ff4d6d' }}>{p.byDifficulty.hard}</span>
                </span>
              }
            />
            <Stat label="Global ranking" value={p.ranking?.toLocaleString() ?? '-'} />
          </>
        )}
        <Stat label="Code analyses" value={p.analysesCount} />
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>Weakness by topic</h3>
          <p className="muted small">
            {isCF
              ? 'Combines your wrong-submission rate, how much of each topic you have solved, and mistakes the coach found in your code.'
              : 'Combines how much of each topic you have solved and mistakes the coach found in your code.'}
          </p>
          <div className="bars">
            {p.weakness.slice(0, 12).map((w) => (
              <div key={w.tag} className="bar-row" title={`solved ${w.solved}${w.failRate != null ? `, fail rate ${Math.round(w.failRate * 100)}%` : ''}`}>
                <span className="bar-label">{w.tag}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(w.weakness / maxW) * 100}%`, '--c': weaknessColor(w.weakness) }} /></div>
                <span className="bar-val" style={{ color: weaknessColor(w.weakness) }}>{Math.round(w.weakness * 100)}</span>
              </div>
            ))}
          </div>
          <button className="primary" onClick={() => navigate('/practice')}>Get practice problems</button>
        </section>

        <section className="card">
          {isCF ? (
            <>
              <h3>Recent failed submissions</h3>
              <p className="muted small">Open the submission, copy your code, and let the coach find the bug.</p>
              <ul className="list">
                {p.recentFailed.map((s) => (
                  <li key={s.submissionId}>
                    <div>
                      <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                      <div className="muted small meta-row">
                        <span className="verdict">{s.verdict.replaceAll('_', ' ').toLowerCase()}</span> on test {s.passedTests + 1}
                        <span className="rating-dot" style={{ color: ratingColor(s.rating) }}>{s.rating ?? 'unrated'}</span>
                        <span>{s.tags.slice(0, 3).join(', ')}</span>
                      </div>
                    </div>
                    <div className="actions">
                      <a className="ghost small btn" href={s.submissionUrl} target="_blank" rel="noreferrer">Code</a>
                      <button
                        className="small"
                        onClick={() =>
                          navigate('/', {
                            state: {
                              prefill: {
                                title: s.title,
                                url: s.url,
                                verdict: s.verdict,
                                language: mapLanguage(s.language),
                                source: { platform: 'codeforces', contestId: s.contestId, submissionId: s.submissionId, submissionUrl: s.submissionUrl },
                              },
                            },
                          })
                        }
                      >
                        Analyze
                      </button>
                    </div>
                  </li>
                ))}
                {p.recentFailed.length === 0 && <li className="muted">No failed submissions. Nice!</li>}
              </ul>
            </>
          ) : (
            <>
              <h3>Recently accepted</h3>
              <p className="muted small">Analyze an accepted solution to get an optimized version. Code fetch needs LEETCODE_SESSION in server/.env.</p>
              <ul className="list">
                {p.recentAccepted.map((s) => (
                  <li key={s.slug + s.time}>
                    <div>
                      <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                      <div className="muted small meta-row"><span>{s.language}</span><span>{new Date(s.time).toLocaleDateString()}</span></div>
                    </div>
                    <button
                      className="small"
                      onClick={() =>
                        navigate('/', {
                          state: {
                            prefill: {
                              title: s.title,
                              url: s.url,
                              verdict: 'OK',
                              language: mapLanguage(s.language),
                              source: s.submissionId
                                ? { platform: 'leetcode', submissionId: s.submissionId, submissionUrl: `https://leetcode.com/submissions/detail/${s.submissionId}/` }
                                : undefined,
                            },
                          },
                        })
                      }
                    >
                      Analyze
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, color }) {
  return (
    <div className="card stat" style={color ? { '--c': color } : undefined}>
      <div className="muted small">{label}</div>
      <div className="stat-val" style={color ? { color } : undefined}>{value}</div>
      {sub && <div className="muted small">{sub}</div>}
    </div>
  );
}
