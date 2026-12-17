import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthenticatedUserProfile } from './rbac';
import { offlineSqliteDb } from '../storage/offlineSqliteDb';

export interface AccessRequestPayload {
  fullName: string;
  employeeId: string;
  email: string;
  department: string;
  requestedRole: 'room_user' | 'reception' | 'floor_manager' | 'maintenance' | 'security';
  floor: number | null;
  roomNumber: number | null;
  reason: string;
}

interface AuthContextValue {
  user: AuthenticatedUserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<AuthenticatedUserProfile>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  submitAccessRequest: (payload: AccessRequestPayload) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthenticatedUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const existing = offlineSqliteDb.getSession();
    setUser(existing);
    setLoading(false);

    const timer = window.setInterval(() => {
      const valid = offlineSqliteDb.getSession();
      setUser((prev) => {
        if (prev && !valid) {
          setAuthError('ACCOUNT EXPIRED: Your temporary access has expired.');
        }
        return valid;
      });
    }, 15_000);

    return () => window.clearInterval(timer);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signIn = useCallback(
    async (
      email: string,
      password: string,
      rememberMe: boolean
    ): Promise<AuthenticatedUserProfile> => {
      setAuthError(null);
      try {
        const profile = offlineSqliteDb.verifyCredentials(email, password);
        offlineSqliteDb.saveSession(profile, rememberMe);
        setUser(profile);
        return profile;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sign-in failed.';
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    offlineSqliteDb.clearSession();
    setUser(null);
    setAuthError(null);
  }, []);

  const resetPassword = useCallback(async (_email: string) => {
    // Offline mode: handled locally via OTP/USB in ForgotPasswordModal
  }, []);

  const submitAccessRequest = useCallback(async (payload: AccessRequestPayload) => {
    offlineSqliteDb.insertAccessRequest({
      ...payload,
      email: payload.email.trim().toLowerCase(),
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseReady: true,
        authError,
        clearAuthError,
        signIn,
        logout,
        resetPassword,
        submitAccessRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
