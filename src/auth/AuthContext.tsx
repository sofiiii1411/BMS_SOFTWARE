import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getIdTokenResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/config';
import { AuthenticatedUserProfile, isValidRole } from './rbac';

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

function parseNumberOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isInteger(val)) return val;
  return null;
}

async function resolveVerifiedProfile(
  firebaseUser: User
): Promise<AuthenticatedUserProfile> {
  if (!db) {
    throw new Error('Firestore service is unavailable.');
  }

  const tokenResult = await getIdTokenResult(firebaseUser, true);
  const claims = tokenResult.claims;
  const userDocSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
  const docData = userDocSnap.exists() ? userDocSnap.data() : null;

  const claimRole = isValidRole(claims.role) ? claims.role : null;
  const docRole = docData && isValidRole(docData.role) ? docData.role : null;

  // Prefer server-signed custom claims when available, backed by Firestore user record
  const resolvedRole = claimRole ?? docRole;
  if (!resolvedRole) {
    throw new Error(
      'Account has not been assigned an active BMS role by an administrator.'
    );
  }

  // If both claims and Firestore exist and disagree on role, reject tampered/stale state
  if (claimRole && docRole && claimRole !== docRole) {
    throw new Error('Role verification mismatch detected. Contact Super Administrator.');
  }

  const activeFromDoc = docData ? docData.active === true : true;
  const activeFromClaim = typeof claims.active === 'boolean' ? claims.active : true;
  if (!activeFromDoc || !activeFromClaim) {
    throw new Error('This BMS account is currently deactivated or pending activation.');
  }

  const assignedFloor =
    parseNumberOrNull(claims.assignedFloor) ??
    parseNumberOrNull(docData?.assignedFloor);
  const assignedRoom =
    parseNumberOrNull(claims.assignedRoom) ??
    parseNumberOrNull(docData?.assignedRoom);

  const verifiedSource: AuthenticatedUserProfile['verifiedSource'] =
    claimRole && docRole ? 'firestore+claims' : claimRole ? 'claims' : 'firestore';

  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || (typeof docData?.email === 'string' ? docData.email : ''),
    displayName:
      (typeof docData?.displayName === 'string' && docData.displayName) ||
      firebaseUser.displayName ||
      firebaseUser.email ||
      'BMS User',
    role: resolvedRole,
    assignedFloor,
    assignedRoom,
    active: true,
    verifiedSource,
  };
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Please verify your BMS credentials.';
    case 'auth/invalid-email':
      return 'Please enter a valid corporate email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the Super Administrator.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a moment or reset your password.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthenticatedUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(isFirebaseConfigured));
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const firebaseAuth = auth;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const verified = await resolveVerifiedProfile(firebaseUser);
        setUser(verified);
        setAuthError(null);
      } catch (err) {
        setUser(null);
        setAuthError(mapFirebaseAuthError(err));
        await signOut(firebaseAuth);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      setAuthError(null);
      if (!isFirebaseConfigured || !auth || !db) {
        const msg =
          'Firebase Authentication is not configured in .env yet. Add your VITE_FIREBASE_* keys and provision the 60 accounts in Firebase.';
        setAuthError(msg);
        throw new Error(msg);
      }

      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim().toLowerCase(),
          password
        );
        const verified = await resolveVerifiedProfile(cred.user);
        setUser(verified);
        return verified;
      } catch (err) {
        if (auth.currentUser) {
          await signOut(auth).catch(() => {});
        }
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setAuthError(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Authentication is not configured in .env yet. Password reset requires an active Firebase project.'
      );
    }
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const submitAccessRequest = useCallback(async (payload: AccessRequestPayload) => {
    if (!isFirebaseConfigured || !db) {
      throw new Error(
        'Firebase Firestore is not configured in .env yet. Access requests require an active Firebase project.'
      );
    }
    try {
      await addDoc(collection(db, 'accessRequests'), {
        fullName: payload.fullName.trim(),
        employeeId: payload.employeeId.trim(),
        email: payload.email.trim().toLowerCase(),
        department: payload.department.trim(),
        requestedRole: payload.requestedRole,
        floor: payload.floor,
        roomNumber: payload.roomNumber,
        reason: payload.reason.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseReady: isFirebaseConfigured,
        authError,
        clearAuthError: () => setAuthError(null),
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
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
