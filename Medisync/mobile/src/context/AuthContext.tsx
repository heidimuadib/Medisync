import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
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

  useEffect(() => {
    console.log('AuthProvider initialized, user:', user, 'isAuthenticated:', !!user);
  }, [user]);

  const value = useMemo<AuthContextType>(() => {
    const authValue = {
      user,
      isAuthenticated: !!user,
      login: async (u: NonNullable<User>, token: string) => {
        try {
          console.log('Storing token and user:', { token, user: u });
          await SecureStore.setItemAsync('access_token', token);
          setUser(u);
          console.log('User logged in successfully:', u);
        } catch (error) {
          console.error('Error storing auth data:', error);
          throw error;
        }
      },
      logout: async () => {
        try {
          console.log('Logging out user');
          await SecureStore.deleteItemAsync('access_token');
          setUser(null);
          console.log('User logged out successfully');
        } catch (error) {
          console.error('Error during logout:', error);
          // Still clear the user state even if SecureStore fails
          setUser(null);
        }
      }
    };
    
    console.log('AuthContext value updated:', authValue);
    return authValue;
  }, [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}



