import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AuthUser, LoginResponse } from '../types';
import { apiRequest, tokenStorage } from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = tokenStorage.get();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest<AuthUser>('/auth/me')
      .then((me) => {
        if (me.role === 'ADMIN' || me.role === 'GURU') {
          setUser(me);
        } else {
          tokenStorage.clear();
          setUser(null);
        }
      })
      .catch(() => {
        tokenStorage.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string) => {
    const res = await apiRequest<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      false,
    );

    if (res.user.role !== 'ADMIN' && res.user.role !== 'GURU') {
      throw new Error('Website ini hanya dapat diakses oleh Admin dan Guru.');
    }

    tokenStorage.set(res.accessToken);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    tokenStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
};