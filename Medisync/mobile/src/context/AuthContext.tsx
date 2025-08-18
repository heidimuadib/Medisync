import React, { createContext, useContext, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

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
      await SecureStore.setItemAsync('access_token', token);
      setUser(u);
    },
    logout: async () => {
      await SecureStore.deleteItemAsync('access_token');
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



