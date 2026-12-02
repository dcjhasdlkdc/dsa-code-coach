import { getCodeforcesProfile } from '../services/codeforces.js';
import { getLeetCodeProfile } from '../services/leetcode.js';

export function loadProfile(platform, handle) {
  return platform === 'codeforces' ? getCodeforcesProfile(handle) : getLeetCodeProfile(handle);
}
