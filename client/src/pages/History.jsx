import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useUser } from '../UserContext.jsx';
import { useFetch } from '../hooks.js';
import AnalysisResult from '../components/AnalysisResult.jsx';
import { weaknessColor } from '../colors.js';

export default function History() {
  const { id } = useParams();
  return id ? <Detail id={id} /> : <List />;
}

function List() {
  const { user } = useUser();
  const userId = user.handle || 'anonymous';
  const list = useFetch(() => api.history(userId), [userId]);
  const stats = useFetch(() => api.historyStats(userId), [userId]);

  const remove = async (id) => {
    await api.deleteAnalysis(id);
    list.reload();
    stats.reload();
  };

  return (
    <div className="stack">
      {stats.data && stats.data.total > 0 && (
        <div className="grid-2">
          <Breakdown title="Mistakes by type" data={stats.data.byType} />
          <Breakdown title="Mistakes by topic" data={stats.data.byTag} />
        </div>
      )}
      <section className="card">
        <h2>Analysis history {user.handle && <span className="muted small">for {user.handle}</span>}</h2>
        {list.loading && <p className="muted">Loading…</p>}
        {list.error && <p className="error">{list.error}</p>}
        {list.data?.length === 0 && <p className="muted">No analyses yet. <Link to="/">Analyze some code</Link>.</p>}
        <ul className="list">
          {list.data?.map((a) => (
            <li key={a.id}>
              <div>
                <Link to={`/history/${a.id}`}>{a.problem?.title || 'Untitled problem'}</Link>
                <div className="muted small meta-row">
                  <span>{new Date(a.createdAt).toLocaleString()}</span>
                  <span>{a.language}</span>
                  <span>{a.issueCount} issues</span>
                  {a.highSeverity > 0 && <span className="sev sev-high">{a.highSeverity} high</span>}
                </div>
              </div>
              <button className="ghost small" onClick={() => remove(a.id)}>Delete</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Breakdown({ title, data }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = Math.max(...entries.map((e) => e[1]), 1);
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="bars">
        {entries.map(([k, v]) => (
          <div key={k} className="bar-row">
            <span className="bar-label">{k.replace('_', ' ')}</span>
            <div className="bar-track"><div className="bar-fill" style={{ width: `${(v / max) * 100}%`, '--c': weaknessColor(v / max) }} /></div>
            <span className="bar-val">{v}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Detail({ id }) {
  const navigate = useNavigate();
  const { data, error, loading } = useFetch(() => api.analysis(id), [id]);
  if (loading) return <div className="card muted">Loading…</div>;
  if (error) return <div className="card error">{error}</div>;
  if (!data) return null;
  return (
    <div className="grid-2">
      <section className="card">
        <button className="ghost small" onClick={() => navigate('/history')}>← Back</button>
        <h2>{data.problem?.title || 'Untitled problem'}</h2>
        <div className="muted small meta-row"><span>{data.language}</span><span>{data.verdict || 'verdict unknown'}</span><span>{data.latencyMs} ms</span></div>
        <pre><code>{data.code}</code></pre>
      </section>
      <AnalysisResult result={data.result} />
    </div>
  );
}
