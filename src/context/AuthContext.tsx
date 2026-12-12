import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { SupplierProfile, UserProfile, UserRole } from '../types';

const STAFF_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'purchase_manager',
  'sales_executive',
  'accounts_user',
  'content_manager',
];

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  supplierProfile: SupplierProfile | null;
  loading: boolean;
  signingIn: boolean;
  authError: string | null;
  authErrorCode: string | null;
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSupplierProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function formatAuthError(err: unknown): { code: string; message: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : 'auth/unknown';

  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `Google Sign-In is not yet authorized for "${hostname}". Add "${hostname}" in Firebase Console → Authentication → Settings → Authorized domains (project: valid-runner-ck4jk).`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and click Sign In again.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'The Google Sign-In window was closed before completing login. Please try again.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error while connecting to Google Sign-In. Please check your internet connection and try again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Google Sign-In is currently disabled in Firebase Authentication settings.',
      };
    default:
      return {
        code,
        message: err instanceof Error ? err.message : 'Google sign-in failed. Please try again.',
      };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [supplierProfile, setSupplierProfile] = useState<SupplierProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  useEffect(() => {
    let unsubSupplier: (() => void) | null = null;
    let unsubUser: (() => void) | null = null;
    let mounted = true;

    // Resolve any pending redirect sign-in result gracefully
    getRedirectResult(auth).catch((err) => {
      if (!mounted) return;
      const formatted = formatAuthError(err);
      if (formatted.code !== 'auth/null-user') {
        setAuthError(formatted.message);
        setAuthErrorCode(formatted.code);
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubSupplier) {
        unsubSupplier();
        unsubSupplier = null;
      }
      if (unsubUser) {
        unsubUser();
        unsubUser = null;
      }

      if (!fbUser) {
        setFirebaseUser(null);
        setUserProfile(null);
        setSupplierProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setFirebaseUser(fbUser);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const isBootstrap =
            fbUser.emailVerified && fbUser.email === BOOTSTRAP_ADMIN_EMAIL;
          const initialRole: UserRole = isBootstrap ? 'super_admin' : 'supplier';
          await setDoc(userRef, {
            uid: fbUser.uid,
            email: fbUser.email || 'user@avitaasrecycling.com',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            role: initialRole,
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        unsubUser = onSnapshot(
          userRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setUserProfile(docSnap.data() as UserProfile);
            }
          },
          (err) => {
            console.warn('User profile listener warning:', err);
          }
        );

        const supplierRef = doc(db, 'suppliers', fbUser.uid);
        unsubSupplier = onSnapshot(
          supplierRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setSupplierProfile({ id: docSnap.id, ...(docSnap.data() as SupplierProfile) });
            } else {
              setSupplierProfile(null);
            }
            setLoading(false);
          },
          (err) => {
            console.warn('Supplier profile listener warning:', err);
            setLoading(false);
          }
        );
      } catch (err) {
        console.error('Auth synchronization error:', err);
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Signed in, but could not load your profile. Please refresh and try again.'
        );
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsubAuth();
      if (unsubSupplier) unsubSupplier();
      if (unsubUser) unsubUser();
    };
  }, []);

  const signInWithGoogle = async () => {
    if (signingIn) return;
    setAuthError(null);
    setAuthErrorCode(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const formatted = formatAuthError(err);
      if (formatted.code === 'auth/popup-blocked' && !isInsideIframe()) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const rFormatted = formatAuthError(redirectErr);
          setAuthError(rFormatted.message);
          setAuthErrorCode(rFormatted.code);
          return;
        }
      }
      setAuthError(formatted.message);
      setAuthErrorCode(formatted.code);
    } finally {
      setSigningIn(false);
    }
  };

  const signInWithGoogleRedirect = async () => {
    if (signingIn) return;
    setAuthError(null);
    setAuthErrorCode(null);
    setSigningIn(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const formatted = formatAuthError(err);
      setAuthError(formatted.message);
      setAuthErrorCode(formatted.code);
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUserProfile(null);
    setSupplierProfile(null);
  };

  const refreshSupplierProfile = async () => {
    if (!firebaseUser) return;
    const path = `suppliers/${firebaseUser.uid}`;
    try {
      const snap = await getDoc(doc(db, 'suppliers', firebaseUser.uid));
      if (snap.exists()) {
        setSupplierProfile({ id: snap.id, ...(snap.data() as SupplierProfile) });
      } else {
        setSupplierProfile(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  };

  const isBootstrap =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email === BOOTSTRAP_ADMIN_EMAIL;
  const role: UserRole = userProfile?.role || (isBootstrap ? 'super_admin' : 'supplier');
  const isStaff = isBootstrap || STAFF_ROLES.includes(role);
  const isAdmin = isBootstrap || role === 'super_admin' || role === 'admin';
  const isSuperAdmin = isBootstrap || role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        supplierProfile,
        loading,
        signingIn,
        authError,
        authErrorCode,
        isStaff,
        isAdmin,
        isSuperAdmin,
        signInWithGoogle,
        signInWithGoogleRedirect,
        signOut,
        refreshSupplierProfile,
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
