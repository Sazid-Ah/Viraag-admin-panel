'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  adminAuthApi,
  clearAuthSession,
  getStoredAdmin,
  getStoredToken,
  saveAuthSession,
} from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const token = getStoredToken();
    const cached = getStoredAdmin();

    if (!token) {
      setAdmin(null);
      setLoading(false);
      return;
    }

    // Show UI immediately when we have a cached admin profile, then verify in background
    if (cached) {
      setAdmin(cached);
      setLoading(false);
    }

    try {
      const res = await adminAuthApi.me();
      const profile = res?.data?.admin || res?.admin || res?.data || cached;
      if (profile) {
        setAdmin(profile);
        saveAuthSession(token, profile);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        clearAuthSession();
        setAdmin(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const login = async (email, password) => {
    const res = await adminAuthApi.login(email, password);
    const token = res?.data?.token || res?.token;
    const user = res?.data?.admin || res?.admin || res?.data?.user || res?.user;
    if (!token || !user) {
      throw new Error(res?.message || 'Invalid login response from backend.');
    }
    saveAuthSession(token, user);
    setAdmin(user);
    return user;
  };

  const logout = async () => {
    await adminAuthApi.logout();
    clearAuthSession();
    setAdmin(null);
  };

  const isSuperAdmin = admin?.role === 'super_admin';

  const can = useCallback(
    (permissionKey) => {
      if (!admin) return false;
      if (admin.role === 'super_admin') return true;
      if (!permissionKey) return true;
      return Boolean(admin.permissions?.[permissionKey]);
    },
    [admin]
  );

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, isSuperAdmin, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
