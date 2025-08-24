import { createContext, useContext, useMemo, useState, ReactNode } from 'react';

type Role = 'ADMIN' | 'DOCTOR' | 'PATIENT';
type User = { 
  id: string; 
  email: string; 
  role: Role; 
  first_name?: string; 
  last_name?: string;
  specialization?: string;
} | null;

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (user: NonNullable<User>, token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null);

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    login: (u, token) => {
      localStorage.setItem('access_token', token);
      setUser(u);
      // Trigger socket re-initialization if available
      try {
        (window as any).__MEDISYNC_SOCKET_REFRESH__?.();
      } catch {}
    },
    logout: () => {
      localStorage.removeItem('access_token');
      setUser(null);
    }
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}