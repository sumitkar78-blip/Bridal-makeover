import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import {
  DEFAULT_STUDIO_SETTINGS,
  INITIAL_PACKAGES,
  INITIAL_SERVICES,
} from '../data/catalog';
import {
  ADMIN_EMAILS,
  auth,
  db,
  googleProvider,
  OperationType,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import type { BeautyService, BridalPackage, StudioSettings } from '../types/studio';

interface StudioContextValue {
  services: BeautyService[];
  packages: BridalPackage[];
  settings: StudioSettings;
  loadingData: boolean;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  isUsingFallbackCatalog: boolean;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<BeautyService[]>(INITIAL_SERVICES);
  const [packages, setPackages] = useState<BridalPackage[]>(INITIAL_PACKAGES);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [isUsingFallbackCatalog, setIsUsingFallbackCatalog] = useState<boolean>(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const refreshCatalog = async () => {
    try {
      const [servicesSnap, packagesSnap, settingsSnap] = await Promise.all([
        getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'), limit(120))),
        getDocs(query(collection(db, 'packages'), orderBy('sortOrder', 'asc'), limit(20))),
        getDoc(doc(db, 'settings', 'studio')),
      ]);

      let fetchedAny = false;
      if (!servicesSnap.empty) {
        const list = servicesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BeautyService, 'id'>),
        }));
        setServices(list);
        fetchedAny = true;
      }

      if (!packagesSnap.empty) {
        const list = packagesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BridalPackage, 'id'>),
        }));
        setPackages(list);
        fetchedAny = true;
      }

      if (settingsSnap.exists()) {
        setSettings({
          ...DEFAULT_STUDIO_SETTINGS,
          ...(settingsSnap.data() as Partial<StudioSettings>),
        });
        fetchedAny = true;
      }

      setIsUsingFallbackCatalog(!fetchedAny);
    } catch (error) {
      // Keep default catalog available for visitors if Firestore is empty or offline
      console.warn('Using bundled studio catalog until admin seeds Firestore.');
      setIsUsingFallbackCatalog(true);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.emailVerified) {
        if (currentUser.email && ADMIN_EMAILS.includes(currentUser.email)) {
          setIsAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
            setIsAdmin(adminDoc.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInAdmin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'auth/google-signin');
    }
  };

  const signOutAdmin = async () => {
    await signOut(auth);
  };

  return (
    <StudioContext.Provider
      value={{
        services,
        packages,
        settings,
        loadingData,
        user,
        authReady,
        isAdmin,
        signInAdmin,
        signOutAdmin,
        refreshCatalog,
        isUsingFallbackCatalog,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
