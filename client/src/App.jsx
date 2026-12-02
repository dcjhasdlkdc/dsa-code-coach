import { NavLink, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import ParticleBackground from './components/ParticleBackground.jsx';
import Analyze from './pages/Analyze.jsx';
import Profile from './pages/Profile.jsx';
import Recommendations from './pages/Recommendations.jsx';
import History from './pages/History.jsx';
import { useUser } from './UserContext.jsx';
import { api } from './api.js';

export default function App() {
  const { user, setUser } = useUser();
  const [provider, setProvider] = useState(null);

  useEffect(() => {
    api.health().then((h) => setProvider(h.provider)).catch(() => setProvider('offline'));
  }, []);

  return (
    <div className="app">
      <ParticleBackground />
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">{'{ }'}</span>
          <span className="brand-name">DSA Code Coach</span>
          {provider && (
            <span className={`status ${provider === 'offline' ? 'off' : 'on'}`}>
              <i aria-hidden="true" /> {provider === 'offline' ? 'Server offline' : `AI: ${provider}`}
            </span>
          )}
        </div>
        <nav>
          <NavLink to="/" end>Analyze</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          <NavLink to="/practice">Practice</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
        <div className="user-box">
          <select value={user.platform} onChange={(e) => setUser({ ...user, platform: e.target.value })}>
            <option value="codeforces">Codeforces</option>
            <option value="leetcode">LeetCode</option>
          </select>
          <input
            placeholder="handle"
            value={user.handle}
            onChange={(e) => setUser({ ...user, handle: e.target.value.trim() })}
          />
        </div>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Analyze />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/practice" element={<Recommendations />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<History />} />
        </Routes>
      </main>
    </div>
  );
}
