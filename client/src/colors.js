/** Codeforces rank colours: the visual language of competitive programming. */
export const RANKS = [
  { max: 1199, name: 'newbie', color: '#a3a9c2' },
  { max: 1399, name: 'pupil', color: '#3ddc84' },
  { max: 1599, name: 'specialist', color: '#22d3ee' },
  { max: 1899, name: 'expert', color: '#5b8cff' },
  { max: 2099, name: 'candidate master', color: '#c06bff' },
  { max: 2399, name: 'master', color: '#ffa53a' },
  { max: Infinity, name: 'grandmaster', color: '#ff4d6d' },
];

export function ratingColor(rating) {
  if (rating == null) return 'var(--muted)';
  return RANKS.find((r) => rating <= r.max).color;
}

const LC = { Easy: '#3ddc84', Medium: '#ffa53a', Hard: '#ff4d6d' };
export const difficultyColor = (d) => LC[d] || 'var(--muted)';

/** 0 (strong) -> cyan, 1 (weak) -> rose, through violet */
export function weaknessColor(w) {
  const t = Math.max(0, Math.min(1, w));
  const hue = 190 + t * 160; // 190 cyan -> 350 rose
  return `hsl(${hue % 360} 92% 62%)`;
}
