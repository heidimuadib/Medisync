import { createContext, useContext, useMemo, useState, ReactNode } from 'react';

type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
type User = { id: string; email: string; role: Role } | null;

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

import { createContext, useState, useContext, ReactNode } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  user: any; // Replace 'any' with a proper User interface later
  login: (userData: any) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any>(null);

  const login = (userData: any) => {
    setUser(userData);
    // In a real app, you'd also store the token in localStorage
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
