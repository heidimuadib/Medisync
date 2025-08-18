import React, { createContext, useContext, useMemo, useState } from 'react';

type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
type User = { id: string; email: string; role: Role } | null;

type AuthContextType = {
  user: User;
  isAuthenticated: boolean;
  login: (user: NonNullable<User>, token: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);

  const value = useMemo<AuthContextType>(() => ({
    user,
    isAuthenticated: !!user,
    login: async (u, token) => {
      // Use localStorage for web
      if (typeof window !== 'undefined') {
        localStorage.setItem('access_token', token);
        localStorage.setItem('user', JSON.stringify(u));
      }
      setUser(u);
    },
    logout: async () => {
      // Clear localStorage for web
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
      }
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
