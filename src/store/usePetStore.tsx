import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Animal,
  AppState,
  NotificationSettings,
  PeseeObservation,
  SoinMedical,
} from '../types/models';
import { SEED_POTIT_CHAT_STATE } from '../data/seedPotitChat';
import { formatDateISO } from '../utils/businessRules';

const STORAGE_KEY = 'carnet_sante_animal_state_v1';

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

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Impossible de sauvegarder localement :', err);
    }
  }, [state]);

  // Real-time sync across tabs on same device
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as AppState);
        } catch {
          // ignore malformed external writes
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
  }, []);

  const selectedAnimal = useMemo(() => {
    return (
      state.animals.find((a) => a.id === state.selectedAnimalId) ?? state.animals[0]
    );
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

  const selectAnimal = (animalId: string) => {
    setState((prev) => ({ ...prev, selectedAnimalId: animalId }));
  };

  const addAnimal = (animalInput: Omit<Animal, 'id'>): Animal => {
    const created: Animal = { ...animalInput, id: generateId('animal') };
    setState((prev) => ({
      ...prev,
      animals: [...prev.animals, created],
      selectedAnimalId: created.id,
      foyer: touchSync(prev),
    }));
    return created;
  };

  const updateAnimal = (updated: Animal) => {
    setState((prev) => ({
      ...prev,
      animals: prev.animals.map((a) => (a.id === updated.id ? updated : a)),
      foyer: touchSync(prev),
    }));
  };

  const deleteAnimal = (animalId: string) => {
    setState((prev) => {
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
    setState((prev) => ({
      ...prev,
      pesees: [...prev.pesees, created],
      foyer: touchSync(prev),
    }));
  };

  const updatePesee = (updated: PeseeObservation) => {
    setState((prev) => ({
      ...prev,
      pesees: prev.pesees.map((p) => (p.id === updated.id ? updated : p)),
      foyer: touchSync(prev),
    }));
  };

  const deletePesee = (peseeId: string) => {
    setState((prev) => ({
      ...prev,
      pesees: prev.pesees.filter((p) => p.id !== peseeId),
      foyer: touchSync(prev),
    }));
  };

  const addSoin = (soinInput: Omit<SoinMedical, 'id'>) => {
    const created: SoinMedical = { ...soinInput, id: generateId('soin') };
    setState((prev) => ({
      ...prev,
      soins: [...prev.soins, created],
      foyer: touchSync(prev),
    }));
  };

  const updateSoin = (updated: SoinMedical) => {
    setState((prev) => ({
      ...prev,
      soins: prev.soins.map((s) => (s.id === updated.id ? updated : s)),
      foyer: touchSync(prev),
    }));
  };

  const deleteSoin = (soinId: string) => {
    setState((prev) => ({
      ...prev,
      soins: prev.soins.filter((s) => s.id !== soinId),
      foyer: touchSync(prev),
    }));
  };

  const markSoinDone: PetStoreContextValue['markSoinDone'] = (soinId, payload) => {
    setState((prev) => {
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
    setState((prev) => ({
      ...prev,
      notifications: settings,
      foyer: touchSync(prev),
    }));
  };

  const addFoyerMember = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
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
      setState({
        ...parsed,
        selectedAnimalId: parsed.selectedAnimalId || parsed.animals[0].id,
        foyer: {
          ...(parsed.foyer || state.foyer),
          lastSyncAt: new Date().toISOString(),
        },
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Format JSON invalide.' };
    }
  };

  const resetToPotitChatSeed = () => {
    setState(SEED_POTIT_CHAT_STATE);
  };

  const value: PetStoreContextValue = {
    state,
    selectedAnimal,
    animalPesees,
    animalSoins,
    isOnline,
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
