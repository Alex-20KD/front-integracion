import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

const STORAGE_SESSION_META = 'medtriaje_session_meta';

function readStoredMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_META);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [sessionMeta, setSessionMeta] = useState(() => readStoredMeta());
  const [staff, setStaff] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(Boolean(getStoredToken()));
  const [profileError, setProfileError] = useState(null);

  const didInitialHydrate = useRef(false);

  const clearLocalSession = useCallback(() => {
    setStoredToken(null);
    localStorage.removeItem(STORAGE_SESSION_META);
    setToken(null);
    setSessionMeta(null);
    setStaff(null);
    setProfileError(null);
  }, []);

  const refreshProfile = useCallback(
    async (explicitToken) => {
      const activeToken = explicitToken ?? getStoredToken();
      if (!activeToken) {
        setStaff(null);
        setLoadingProfile(false);
        return null;
      }

      setLoadingProfile(true);
      setProfileError(null);
      try {
        const { payload } = await apiRequest('/api/auth/me', { token: activeToken });
        const profile = payload?.data || null;
        setStaff(profile);
        if (profile) {
          const nextMeta = {
            role: profile.role,
            doctor_id: profile.doctor_id ?? null,
            name: profile.name,
            email: profile.email,
          };
          setSessionMeta(nextMeta);
          localStorage.setItem(STORAGE_SESSION_META, JSON.stringify(nextMeta));
        }
        return profile;
      } catch (err) {
        if (err.status === 401) {
          clearLocalSession();
        } else {
          setProfileError(err.message);
        }
        return null;
      } finally {
        setLoadingProfile(false);
      }
    },
    [clearLocalSession]
  );

  // Solo hidrata el perfil automáticamente al montar si ya había un token guardado
  useEffect(() => {
    if (didInitialHydrate.current) return;
    didInitialHydrate.current = true;
    const existing = getStoredToken();
    if (existing) {
      refreshProfile(existing);
    }
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { payload } = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      token: null,
    });

    const data = payload?.data || {};
    const newToken = data.token;
    const meta = {
      role: data.role,
      doctor_id: data.doctor_id ?? null,
    };

    setStoredToken(newToken);
    localStorage.setItem(STORAGE_SESSION_META, JSON.stringify(meta));
    setToken(newToken);
    setSessionMeta(meta);

    await refreshProfile(newToken);
    return data;
  };

  const logout = async () => {
    try {
      if (token) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } finally {
      clearLocalSession();
    }
  };

  const logoutAll = async () => {
    try {
      if (token) {
        await apiRequest('/api/auth/logout-all', { method: 'POST' });
      }
    } finally {
      clearLocalSession();
    }
  };

  const effectiveRole = staff?.role || sessionMeta?.role || null;
  const effectiveDoctorId = staff?.doctor_id ?? sessionMeta?.doctor_id ?? null;

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: Boolean(token),
        token,
        role: effectiveRole,
        doctorId: effectiveDoctorId,
        staff,
        sessionMeta,
        loadingProfile,
        profileError,
        login,
        logout,
        logoutAll,
        refreshProfile,
        clearLocalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return ctx;
}
