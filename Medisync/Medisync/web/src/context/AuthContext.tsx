import { createContext, useContext, useMemo, useState, ReactNode, useEffect } from 'react';

type Role = 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'INVENTORY_ADMIN' | 'POS_ADMIN' | 'SUPERADMIN' | 'STAFF';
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
  isInitializing: boolean;
  login: (user: NonNullable<User>, token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Hydrate auth state on first load so refresh keeps session
  useEffect(() => {
    try {
      const token = localStorage.getItem('access_token');
      const storedUser = localStorage.getItem('auth_user');
      if (token && storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch {}
    setIsInitializing(false);
  }, []);

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    isInitializing,
    login: (u, token) => {
      localStorage.setItem('access_token', token);
      try { localStorage.setItem('auth_user', JSON.stringify(u)); } catch {}
      setUser(u);
      // Trigger socket re-initialization if available
      try {
        (window as any).__MEDISYNC_SOCKET_REFRESH__?.();
      } catch {}
    },
    logout: () => {
      localStorage.removeItem('access_token');
      localStorage.removeItem('auth_user');
      setUser(null);
    }
  }), [user, isInitializing]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}