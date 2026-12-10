import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  Animal,
  AppState,
  NotificationSettings,
  PeseeObservation,
  SoinMedical,
} from '../types/models';
import { SEED_POTIT_CHAT_STATE } from '../data/seedPotitChat';
import { formatDateISO } from '../utils/businessRules';
import {
  clearRuntimeFirebaseConfig,
  isFirebaseConfigured,
  saveRuntimeFirebaseConfig,
  type FirebaseConfig,
} from '../lib/firebase';
import {
  createCloudFoyer,
  detachUserFromFoyer,
  getUserActiveFoyerId,
  joinCloudFoyerByCode,
  pushCloudFoyerState,
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeToCloudFoyer,
} from '../lib/foyerSyncService';

const STORAGE_KEY = 'carnet_sante_animal_state_v1';

export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_POTIT_CHAT_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed.animals || parsed.animals.length === 0) {
      return SEED_POTIT_CHAT_STATE;
    }
    return parsed;
  } catch {
    return SEED_POTIT_CHAT_STATE;
  }
}

interface PetStoreContextValue {
  state: AppState;
  selectedAnimal: Animal;
  animalPesees: PeseeObservation[];
  animalSoins: SoinMedical[];
  isOnline: boolean;
  // Cloud / Firebase sync
  firebaseReady: boolean;
  cloudUser: User | null;
  cloudFoyerId: string | null;
  cloudSyncStatus: CloudSyncStatus;
  cloudError: string | null;
  lastSyncedBy: string | null;
  loginGoogle: () => Promise<void>;
  loginEmail: (email: string, password: string) => Promise<void>;
  signupEmail: (email: string, password: string, displayName: string) => Promise<void>;
  logoutCloud: () => Promise<void>;
  createAndBindFoyer: (foyerName: string, startEmpty: boolean) => Promise<void>;
  joinFoyerByCode: (code: string) => Promise<void>;
  leaveCurrentFoyer: () => Promise<void>;
  saveFirebaseConfig: (config: FirebaseConfig) => void;
  resetFirebaseConfig: () => void;
  // Data actions
  selectAnimal: (animalId: string) => void;
  addAnimal: (animal: Omit<Animal, 'id'>) => Animal;
  updateAnimal: (animal: Animal) => void;
  deleteAnimal: (animalId: string) => void;
  addPesee: (pesee: Omit<PeseeObservation, 'id'>) => void;
  updatePesee: (pesee: PeseeObservation) => void;
  deletePesee: (peseeId: string) => void;
  addSoin: (soin: Omit<SoinMedical, 'id'>) => void;
  updateSoin: (soin: SoinMedical) => void;
  deleteSoin: (soinId: string) => void;
  markSoinDone: (
    soinId: string,
    payload: {
      date_realisee: string;
      produit_utilise?: string;
      praticien?: string;
      notes_medicales?: string;
      nextSoin?: Omit<SoinMedical, 'id'> | null;
    }
  ) => void;
  updateNotifications: (settings: NotificationSettings) => void;
  addFoyerMember: (name: string) => void;
  exportFoyerJSON: () => string;
  importFoyerJSON: (json: string) => { ok: boolean; error?: string };
  resetToPotitChatSeed: () => void;
}

const PetStoreContext = createContext<PetStoreContextValue | null>(null);

export const PetStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Cloud state
  const [firebaseReady, setFirebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudFoyerId, setCloudFoyerId] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('local');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [lastSyncedBy, setLastSyncedBy] = useState<string | null>(null);

  const lastClientWriteIdRef = useRef<string | null>(null);

  // Persist locally as offline fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Impossible de sauvegarder localement :', err);
    }
  }, [state]);

  // Listen to online/offline & cross-tab storage
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue && !cloudFoyerId) {
        try {
          setState(JSON.parse(e.newValue) as AppState);
        } catch {
          // ignore
        }
      }
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('storage', onStorage);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [cloudFoyerId]);

  // Firebase Auth listener
  useEffect(() => {
    if (!firebaseReady) return;
    const unsub = subscribeAuth(async (user) => {
      setCloudUser(user);
      setCloudError(null);
      if (!user) {
        setCloudFoyerId(null);
        setCloudSyncStatus('local');
        setLastSyncedBy(null);
        return;
      }
      setCloudSyncStatus('connecting');
      try {
        const activeFoyerId = await getUserActiveFoyerId(user.uid);
        if (activeFoyerId) {
          setCloudFoyerId(activeFoyerId);
        } else {
          setCloudFoyerId(null);
          setCloudSyncStatus('local');
        }
      } catch (err) {
        setCloudError(err instanceof Error ? err.message : 'Erreur de connexion Firestore.');
        setCloudSyncStatus('error');
      }
    });
    return unsub;
  }, [firebaseReady]);

  // Real-time Firestore listener for active foyer
  useEffect(() => {
    if (!firebaseReady || !cloudUser || !cloudFoyerId) return;
    setCloudSyncStatus('connecting');
    const unsub = subscribeToCloudFoyer(
      cloudFoyerId,
      (docData) => {
        setCloudSyncStatus('synced');
        setCloudError(null);
        setLastSyncedBy(docData.updatedBy || null);

        // Skip echo of our own write
        if (
          docData.lastClientWriteId &&
          docData.lastClientWriteId === lastClientWriteIdRef.current
        ) {
          return;
        }

        if (docData.state && docData.state.animals?.length > 0) {
          setState((prev) => ({
            ...docData.state,
            selectedAnimalId: docData.state.animals.some((a) => a.id === prev.selectedAnimalId)
              ? prev.selectedAnimalId
              : docData.state.animals[0].id,
            foyer: {
              ...docData.state.foyer,
              foyerName: docData.foyerName || docData.state.foyer.foyerName,
              inviteCode: docData.inviteCode || docData.state.foyer.inviteCode,
              membres: docData.memberNames?.length
                ? docData.memberNames
                : docData.state.foyer.membres,
              lastSyncAt: docData.updatedAt || new Date().toISOString(),
            },
          }));
        }
      },
      (err) => {
        setCloudError(err.message);
        setCloudSyncStatus('error');
      }
    );
    return unsub;
  }, [firebaseReady, cloudUser, cloudFoyerId]);

  // Helper that updates local state AND pushes to Firestore when connected to a foyer
  const commitState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      if (firebaseReady && cloudUser && cloudFoyerId) {
        const writeId = generateId('w');
        lastClientWriteIdRef.current = writeId;
        setCloudSyncStatus('syncing');
        pushCloudFoyerState(cloudFoyerId, cloudUser, next, writeId)
          .then(() => setCloudSyncStatus('synced'))
          .catch((err) => {
            setCloudError(err instanceof Error ? err.message : 'Échec de synchronisation');
            setCloudSyncStatus('error');
          });
      }
      return next;
    });
  };

  const selectedAnimal = useMemo(() => {
    return state.animals.find((a) => a.id === state.selectedAnimalId) ?? state.animals[0];
  }, [state.animals, state.selectedAnimalId]);

  const animalPesees = useMemo(() => {
    return state.pesees
      .filter((p) => p.animal_id === selectedAnimal.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.pesees, selectedAnimal.id]);

  const animalSoins = useMemo(() => {
    return state.soins
      .filter((s) => s.animal_id === selectedAnimal.id)
      .sort((a, b) => a.date_prevue.localeCompare(b.date_prevue));
  }, [state.soins, selectedAnimal.id]);

  const touchSync = (prev: AppState): AppState['foyer'] => ({
    ...prev.foyer,
    lastSyncAt: new Date().toISOString(),
  });

  // Cloud auth & foyer methods
  const loginGoogle = async () => {
    setCloudError(null);
    await signInWithGoogle();
  };

  const loginEmail = async (email: string, password: string) => {
    setCloudError(null);
    await signInWithEmail(email, password);
  };

  const signupEmail = async (email: string, password: string, displayName: string) => {
    setCloudError(null);
    await registerWithEmail(email, password, displayName);
  };

  const logoutCloud = async () => {
    await signOutUser();
    setCloudUser(null);
    setCloudFoyerId(null);
    setCloudSyncStatus('local');
  };

  const createAndBindFoyer = async (foyerName: string, startEmpty: boolean) => {
    if (!cloudUser) throw new Error('Connectez-vous d’abord.');
    setCloudError(null);
    setCloudSyncStatus('syncing');
    const created = await createCloudFoyer(cloudUser, foyerName, state, startEmpty);
    setState(created.state);
    setCloudFoyerId(created.foyerId);
    setCloudSyncStatus('synced');
  };

  const joinFoyerByCode = async (code: string) => {
    if (!cloudUser) throw new Error('Connectez-vous d’abord.');
    setCloudError(null);
    setCloudSyncStatus('connecting');
    const foyerId = await joinCloudFoyerByCode(cloudUser, code);
    setCloudFoyerId(foyerId);
  };

  const leaveCurrentFoyer = async () => {
    if (!cloudUser) return;
    await detachUserFromFoyer(cloudUser);
    setCloudFoyerId(null);
    setCloudSyncStatus('local');
  };

  const saveFirebaseConfig = (config: FirebaseConfig) => {
    saveRuntimeFirebaseConfig(config);
    setFirebaseReady(true);
    window.location.reload();
  };

  const resetFirebaseConfig = () => {
    clearRuntimeFirebaseConfig();
    setFirebaseReady(isFirebaseConfigured());
    window.location.reload();
  };

  // Local / synced CRUD
  const selectAnimal = (animalId: string) => {
    setState((prev) => ({ ...prev, selectedAnimalId: animalId }));
  };

  const addAnimal = (animalInput: Omit<Animal, 'id'>): Animal => {
    const created: Animal = { ...animalInput, id: generateId('animal') };
    commitState((prev) => ({
      ...prev,
      animals: [...prev.animals, created],
      selectedAnimalId: created.id,
      foyer: touchSync(prev),
    }));
    return created;
  };

  const updateAnimal = (updated: Animal) => {
    commitState((prev) => ({
      ...prev,
      animals: prev.animals.map((a) => (a.id === updated.id ? updated : a)),
      foyer: touchSync(prev),
    }));
  };

  const deleteAnimal = (animalId: string) => {
    commitState((prev) => {
      if (prev.animals.length <= 1) return prev;
      const remaining = prev.animals.filter((a) => a.id !== animalId);
      return {
        ...prev,
        animals: remaining,
        selectedAnimalId:
          prev.selectedAnimalId === animalId ? remaining[0].id : prev.selectedAnimalId,
        pesees: prev.pesees.filter((p) => p.animal_id !== animalId),
        soins: prev.soins.filter((s) => s.animal_id !== animalId),
        foyer: touchSync(prev),
      };
    });
  };

  const addPesee = (peseeInput: Omit<PeseeObservation, 'id'>) => {
    const created: PeseeObservation = { ...peseeInput, id: generateId('pesee') };
    commitState((prev) => ({
      ...prev,
      pesees: [...prev.pesees, created],
      foyer: touchSync(prev),
    }));
  };

  const updatePesee = (updated: PeseeObservation) => {
    commitState((prev) => ({
      ...prev,
      pesees: prev.pesees.map((p) => (p.id === updated.id ? updated : p)),
      foyer: touchSync(prev),
    }));
  };

  const deletePesee = (peseeId: string) => {
    commitState((prev) => ({
      ...prev,
      pesees: prev.pesees.filter((p) => p.id !== peseeId),
      foyer: touchSync(prev),
    }));
  };

  const addSoin = (soinInput: Omit<SoinMedical, 'id'>) => {
    const created: SoinMedical = { ...soinInput, id: generateId('soin') };
    commitState((prev) => ({
      ...prev,
      soins: [...prev.soins, created],
      foyer: touchSync(prev),
    }));
  };

  const updateSoin = (updated: SoinMedical) => {
    commitState((prev) => ({
      ...prev,
      soins: prev.soins.map((s) => (s.id === updated.id ? updated : s)),
      foyer: touchSync(prev),
    }));
  };

  const deleteSoin = (soinId: string) => {
    commitState((prev) => ({
      ...prev,
      soins: prev.soins.filter((s) => s.id !== soinId),
      foyer: touchSync(prev),
    }));
  };

  const markSoinDone: PetStoreContextValue['markSoinDone'] = (soinId, payload) => {
    commitState((prev) => {
      const updatedSoins = prev.soins.map((s) => {
        if (s.id !== soinId) return s;
        return {
          ...s,
          statut: 'FAIT' as const,
          date_realisee: payload.date_realisee || formatDateISO(new Date()),
          produit_utilise:
            payload.produit_utilise !== undefined ? payload.produit_utilise : s.produit_utilise,
          praticien: payload.praticien !== undefined ? payload.praticien : s.praticien,
          notes_medicales:
            payload.notes_medicales !== undefined ? payload.notes_medicales : s.notes_medicales,
        };
      });

      if (payload.nextSoin) {
        updatedSoins.push({
          ...payload.nextSoin,
          id: generateId('soin'),
        });
      }

      return {
        ...prev,
        soins: updatedSoins,
        foyer: touchSync(prev),
      };
    });
  };

  const updateNotifications = (settings: NotificationSettings) => {
    commitState((prev) => ({
      ...prev,
      notifications: settings,
      foyer: touchSync(prev),
    }));
  };

  const addFoyerMember = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    commitState((prev) => ({
      ...prev,
      foyer: {
        ...touchSync(prev),
        membres: prev.foyer.membres.includes(trimmed)
          ? prev.foyer.membres
          : [...prev.foyer.membres, trimmed],
      },
    }));
  };

  const exportFoyerJSON = () => JSON.stringify(state, null, 2);

  const importFoyerJSON = (json: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(json) as AppState;
      if (!parsed.animals || !Array.isArray(parsed.animals) || parsed.animals.length === 0) {
        return { ok: false, error: 'Le fichier ne contient aucun profil animal valide.' };
      }
      commitState(() => ({
        ...parsed,
        selectedAnimalId: parsed.selectedAnimalId || parsed.animals[0].id,
        foyer: {
          ...(parsed.foyer || state.foyer),
          lastSyncAt: new Date().toISOString(),
        },
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Format JSON invalide.' };
    }
  };

  const resetToPotitChatSeed = () => {
    commitState(() => SEED_POTIT_CHAT_STATE);
  };

  const value: PetStoreContextValue = {
    state,
    selectedAnimal,
    animalPesees,
    animalSoins,
    isOnline,
    firebaseReady,
    cloudUser,
    cloudFoyerId,
    cloudSyncStatus,
    cloudError,
    lastSyncedBy,
    loginGoogle,
    loginEmail,
    signupEmail,
    logoutCloud,
    createAndBindFoyer,
    joinFoyerByCode,
    leaveCurrentFoyer,
    saveFirebaseConfig,
    resetFirebaseConfig,
    selectAnimal,
    addAnimal,
    updateAnimal,
    deleteAnimal,
    addPesee,
    updatePesee,
    deletePesee,
    addSoin,
    updateSoin,
    deleteSoin,
    markSoinDone,
    updateNotifications,
    addFoyerMember,
    exportFoyerJSON,
    importFoyerJSON,
    resetToPotitChatSeed,
  };

  return <PetStoreContext.Provider value={value}>{children}</PetStoreContext.Provider>;
};

export function usePetStore(): PetStoreContextValue {
  const ctx = useContext(PetStoreContext);
  if (!ctx) {
    throw new Error('usePetStore doit être utilisé dans un PetStoreProvider');
  }
  return ctx;
}
