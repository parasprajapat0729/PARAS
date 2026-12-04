import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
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
  authError: string | null;
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSupplierProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [supplierProfile, setSupplierProfile] = useState<SupplierProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let unsubSupplier: (() => void) | null = null;
    let unsubUser: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubSupplier) {
        unsubSupplier();
        unsubSupplier = null;
      }
      if (unsubUser) {
        unsubUser();
        unsubUser = null;
      }

      setFirebaseUser(fbUser);
      setAuthError(null);

      if (!fbUser) {
        setUserProfile(null);
        setSupplierProfile(null);
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const isBootstrap =
            fbUser.emailVerified && fbUser.email === BOOTSTRAP_ADMIN_EMAIL;
          const initialRole: UserRole = isBootstrap ? 'super_admin' : 'supplier';
          await setDoc(userRef, {
            uid: fbUser.uid,
            email: fbUser.email || 'user@avitaasrecycling.in',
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
            console.error('User profile listener error:', err);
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
            console.error('Supplier profile listener error:', err);
            setLoading(false);
          }
        );
      } catch (err) {
        console.error('Auth synchronization error:', err);
        setAuthError(err instanceof Error ? err.message : 'Authentication sync error');
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubSupplier) unsubSupplier();
      if (unsubUser) unsubUser();
    };
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      throw err;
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
        authError,
        isStaff,
        isAdmin,
        isSuperAdmin,
        signInWithGoogle,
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
