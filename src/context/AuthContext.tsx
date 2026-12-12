import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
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
  signingOut: boolean;
  twoFactorVerified: boolean;
  authError: string | null;
  authErrorCode: string | null;
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  markTwoFactorVerified: (token: string) => void;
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
  const [signingOut, setSigningOut] = useState(false);
  // Kept strictly in React memory (never persisted to localStorage/sessionStorage)
  // so 2FA is strictly required on every fresh login and after every logout.
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const unsubSupplierRef = useRef<(() => void) | null>(null);
  const unsubUserRef = useRef<(() => void) | null>(null);
  const signingOutRef = useRef(false);
  const twoFactorTokenRef = useRef<string | null>(null);
  const verifiedUidRef = useRef<string | null>(null);

  const detachProfileListeners = () => {
    if (unsubSupplierRef.current) {
      unsubSupplierRef.current();
      unsubSupplierRef.current = null;
    }
    if (unsubUserRef.current) {
      unsubUserRef.current();
      unsubUserRef.current = null;
    }
  };

  useEffect(() => {
    let mounted = true;

    getRedirectResult(auth).catch((err) => {
      if (!mounted) return;
      const formatted = formatAuthError(err);
      if (formatted.code !== 'auth/null-user') {
        setAuthError(formatted.message);
        setAuthErrorCode(formatted.code);
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      detachProfileListeners();

      if (!fbUser || signingOutRef.current) {
        setFirebaseUser(null);
        setUserProfile(null);
        setSupplierProfile(null);
        setTwoFactorVerified(false);
        twoFactorTokenRef.current = null;
        verifiedUidRef.current = null;
        setLoading(false);
        return;
      }

      // Require fresh 2FA whenever a new login session or different UID authenticates
      if (verifiedUidRef.current !== fbUser.uid) {
        setTwoFactorVerified(false);
        twoFactorTokenRef.current = null;
      }

      setLoading(true);
      setFirebaseUser(fbUser);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (signingOutRef.current) return;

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

        if (signingOutRef.current) return;

        unsubUserRef.current = onSnapshot(
          userRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setUserProfile(docSnap.data() as UserProfile);
            }
          },
          (err) => {
            if (!signingOutRef.current) {
              console.warn('User profile listener warning:', err);
            }
          }
        );

        const supplierRef = doc(db, 'suppliers', fbUser.uid);
        unsubSupplierRef.current = onSnapshot(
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
            if (!signingOutRef.current) {
              console.warn('Supplier profile listener warning:', err);
            }
            setLoading(false);
          }
        );
      } catch (err) {
        if (signingOutRef.current) return;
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
      detachProfileListeners();
    };
  }, []);

  const markTwoFactorVerified = (token: string) => {
    if (!firebaseUser) return;
    twoFactorTokenRef.current = token;
    verifiedUidRef.current = firebaseUser.uid;
    setTwoFactorVerified(true);
  };

  const signInWithGoogle = async () => {
    if (signingIn || signingOut) return;
    setAuthError(null);
    setAuthErrorCode(null);
    setTwoFactorVerified(false);
    twoFactorTokenRef.current = null;
    verifiedUidRef.current = null;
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
    if (signingIn || signingOut) return;
    setAuthError(null);
    setAuthErrorCode(null);
    setTwoFactorVerified(false);
    twoFactorTokenRef.current = null;
    verifiedUidRef.current = null;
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
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    setAuthError(null);
    setAuthErrorCode(null);

    const activeUser = auth.currentUser;
    const activeToken = twoFactorTokenRef.current;

    // 1. Clear 2FA state immediately so next login strictly requires fresh 2FA
    setTwoFactorVerified(false);
    twoFactorTokenRef.current = null;
    verifiedUidRef.current = null;

    // 2. Best-effort server-side 2FA session revocation before signing out of Firebase
    if (activeUser && activeToken) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 2000);
      try {
        const idToken = await activeUser.getIdToken();
        await fetch('/api/auth/2fa/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          signal: controller.signal,
          body: JSON.stringify({ token: activeToken }),
        });
      } catch {
        // Non-blocking revocation
      } finally {
        window.clearTimeout(timer);
      }
    }

    // 3. Detach AuthContext Firestore listeners immediately before revoking auth
    detachProfileListeners();

    // 4. Clear React user state first so SupplierPortal / AdminDashboard unmount
    //    and unsubscribe all Firestore listeners cleanly while token is still valid
    setFirebaseUser(null);
    setUserProfile(null);
    setSupplierProfile(null);

    // 5. Yield briefly so React effect cleanups finish unsubscribing Firestore listeners
    await new Promise((resolve) => setTimeout(resolve, 80));

    // 6. Sign out from Firebase Auth cleanly
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('Firebase signOut warning:', err);
    } finally {
      signingOutRef.current = false;
      setSigningOut(false);
      setLoading(false);
    }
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
        signingOut,
        twoFactorVerified,
        authError,
        authErrorCode,
        isStaff,
        isAdmin,
        isSuperAdmin,
        signInWithGoogle,
        signInWithGoogleRedirect,
        markTwoFactorVerified,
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
