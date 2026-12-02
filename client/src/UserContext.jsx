import { createContext, useContext, useEffect, useState } from 'react';

const UserContext = createContext(null);
const KEY = 'dsa-coach-user';

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { platform: 'codeforces', handle: '' };
  } catch {
    return { platform: 'codeforces', handle: '' };
  }
}

/** Holds the active platform + handle; persisted per browser. */
export function UserProvider({ children }) {
  const [user, setUser] = useState(readSaved);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(user));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }, [user]);
  return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}

export const useUser = () => useContext(UserContext);
