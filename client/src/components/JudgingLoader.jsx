import { useEffect, useState } from 'react';

const PHASES = ['Compiling', 'Running static checks', 'Running on test'];

/** Codeforces-style "Running on test N" animation while the AI reviews the code. */
export default function JudgingLoader() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 900);
    return () => clearInterval(id);
  }, []);

  const phase = tick < 2 ? 0 : tick < 4 ? 1 : 2;
  const test = Math.max(1, tick - 3);

  return (
    <div className="card judging" role="status" aria-live="polite">
      <div className="judging-orbit" aria-hidden="true">
        <span /><span /><span />
      </div>
      <div>
        <div className="judging-line">
          {PHASES[phase]}
          {phase === 2 && <>{' '}<b className="judging-test" key={test}>{test}</b></>}
          <span className="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
        </div>
        <p className="muted small">The AI coach is reading your code and looking for failing inputs.</p>
      </div>
    </div>
  );
}
