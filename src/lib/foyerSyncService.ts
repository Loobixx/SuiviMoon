import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getFirebaseServices, googleProvider } from './firebase';
import type { AppState } from '../types/models';
import { formatDateISO } from '../utils/businessRules';

export interface CloudFoyerDoc {
  foyerId: string;
  foyerName: string;
  inviteCode: string;
  ownerUid: string;
  memberUids: string[];
  memberNames: string[];
  state: AppState;
  updatedAt: string;
  updatedBy: string;
  lastClientWriteId?: string;
}

function generateInviteCode(prefix = 'FOYER'): string {
  const cleanPrefix = prefix
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5) || 'FOYER';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${cleanPrefix}-${rand}`;
}

export function buildEmptyStarterState(foyerName: string, memberName: string, inviteCode: string): AppState {
  const today = formatDateISO(new Date());
  return {
    selectedAnimalId: 'animal-starter-1',
    animals: [
      {
        id: 'animal-starter-1',
        nom: 'Mon Animal',
        espece: 'Chat',
        race: 'Européen',
        sexe: 'Femelle',
        avatarEmoji: '🐱',
        dateNaissance: today,
        dateAdoption: today,
        numeroIdentification: '',
        numeroPasseport: '',
        sterilise: false,
        dateSterilisation: '',
        assurance: { compagnie: '', numeroContrat: '' },
        poidsAdulteCibleMinG: 4000,
        poidsAdulteCibleMaxG: 4500,
        valencesVaccinales: ['Typhus', 'Coryza', 'Leucose'],
        veterinaireTraitant: { nom: '', clinique: '', telephone: '', adresse: '' },
        cliniqueUrgences: { nom: 'Urgences Vétérinaires', clinique: '', telephone: '3115', adresse: '' },
        numerosUrgence: [
          {
            id: 'urg-cnitv',
            nom: 'CNITV — Centre Anti-Poison Animal',
            telephone: '04 78 87 10 70',
            description: '24h/24 et 7j/7 en cas d’intoxication',
          },
          {
            id: 'urg-icad',
            nom: 'I-CAD — Identification des Carnivores',
            telephone: '09 77 40 30 77',
            description: 'Déclaration perte / mise à jour coordonnées',
            siteWeb: 'https://www.i-cad.fr',
          },
        ],
      },
    ],
    pesees: [],
    soins: [],
    notifications: { enabled: true, daysBefore: 3, reminderHour: '09:00' },
    foyer: {
      foyerName,
      inviteCode,
      membres: [memberName],
      lastSyncAt: new Date().toISOString(),
    },
  };
}

export function subscribeAuth(callback: (user: User | null) => void): Unsubscribe {
  const services = getFirebaseServices();
  if (!services) return () => {};
  return onAuthStateChanged(services.auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase non configuré.');
  const res = await signInWithPopup(services.auth, googleProvider);
  return res.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase non configuré.');
  const res = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  return res.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase non configuré.');
  const res = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(res.user, { displayName: displayName.trim() });
  }
  return res.user;
}

export async function signOutUser(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export async function getUserActiveFoyerId(uid: string): Promise<string | null> {
  const services = getFirebaseServices();
  if (!services) return null;
  const snap = await getDoc(doc(services.db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data() as { foyerId?: string | null };
  return data.foyerId || null;
}

export async function createCloudFoyer(
  user: User,
  foyerName: string,
  currentLocalState: AppState,
  startEmpty: boolean
): Promise<CloudFoyerDoc> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase non configuré.');

  const memberName = user.displayName || user.email?.split('@')[0] || 'Membre';
  const cleanName = foyerName.trim() || `Foyer de ${memberName}`;
  const inviteCode = generateInviteCode(cleanName);
  const foyerId = `foyer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const baseState: AppState = startEmpty
    ? buildEmptyStarterState(cleanName, memberName, inviteCode)
    : {
        ...currentLocalState,
        foyer: {
          foyerName: cleanName,
          inviteCode,
          membres: [memberName],
          lastSyncAt: new Date().toISOString(),
        },
      };

  const payload: CloudFoyerDoc = {
    foyerId,
    foyerName: cleanName,
    inviteCode,
    ownerUid: user.uid,
    memberUids: [user.uid],
    memberNames: [memberName],
    state: baseState,
    updatedAt: new Date().toISOString(),
    updatedBy: memberName,
  };

  await setDoc(doc(services.db, 'foyers', foyerId), payload);
  await setDoc(doc(services.db, 'inviteCodes', inviteCode), {
    foyerId,
    foyerName: cleanName,
    createdAt: new Date().toISOString(),
  });
  await setDoc(
    doc(services.db, 'users', user.uid),
    {
      foyerId,
      email: user.email || '',
      displayName: memberName,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return payload;
}

export async function joinCloudFoyerByCode(user: User, rawCode: string): Promise<string> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase non configuré.');

  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) throw new Error('Veuillez saisir un code d’invitation.');

  const codeSnap = await getDoc(doc(services.db, 'inviteCodes', normalized));
  if (!codeSnap.exists()) {
    throw new Error(`Code « ${normalized} » introuvable. Vérifiez-le auprès de votre proche.`);
  }

  const { foyerId } = codeSnap.data() as { foyerId: string };
  const memberName = user.displayName || user.email?.split('@')[0] || 'Membre';

  await updateDoc(doc(services.db, 'foyers', foyerId), {
    memberUids: arrayUnion(user.uid),
    memberNames: arrayUnion(memberName),
    'state.foyer.membres': arrayUnion(memberName),
    updatedAt: new Date().toISOString(),
  });

  await setDoc(
    doc(services.db, 'users', user.uid),
    {
      foyerId,
      email: user.email || '',
      displayName: memberName,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return foyerId;
}

export async function detachUserFromFoyer(user: User): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await setDoc(
    doc(services.db, 'users', user.uid),
    { foyerId: null, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export function subscribeToCloudFoyer(
  foyerId: string,
  onUpdate: (docData: CloudFoyerDoc) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const services = getFirebaseServices();
  if (!services) return () => {};
  return onSnapshot(
    doc(services.db, 'foyers', foyerId),
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as CloudFoyerDoc);
      }
    },
    (err) => onError(err)
  );
}

export async function pushCloudFoyerState(
  foyerId: string,
  user: User,
  state: AppState,
  clientWriteId: string
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  const memberName = user.displayName || user.email?.split('@')[0] || 'Membre';
  await updateDoc(doc(services.db, 'foyers', foyerId), {
    state,
    updatedAt: new Date().toISOString(),
    updatedBy: memberName,
    lastClientWriteId: clientWriteId,
  });
}
