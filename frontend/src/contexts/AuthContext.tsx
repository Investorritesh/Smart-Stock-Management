import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { authStorage } from '../services/api';
import type { Role, User } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => authStorage.getToken());
  const [user, setUser] = useState<User | null>(() => authStorage.getUser());
  const [loading, setLoading] = useState<boolean>(!!authStorage.getToken());
  const toast = useToast();

  const logout = useCallback(() => {
    authStorage.clearAll();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      logout();
      toast.warning('Session expired', 'Please sign in again to continue.');
    };
    window.addEventListener('smartstock:session-expired', handleExpired);
    return () => window.removeEventListener('smartstock:session-expired', handleExpired);
  }, [logout, toast]);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!authStorage.getToken()) {
        if (active) setLoading(false);
        return;
      }
      try {
        const me = await authService.me();
        if (active) {
          setUser(me);
          authStorage.setUser(me);
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password);
    authStorage.setToken(res.accessToken);
    authStorage.setUser(res.user);
    setToken(res.accessToken);
    setUser(res.user);
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await authService.register(fullName, email, password);
    authStorage.setToken(res.accessToken);
    authStorage.setUser(res.user);
    setToken(res.accessToken);
    setUser(res.user);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
