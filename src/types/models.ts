export type Espece = 'Chat' | 'Chien' | 'Lapin' | 'NAC' | 'Autre';

export type Sexe = 'Femelle' | 'Mâle' | 'Inconnu';

export type TagComportement =
  | 'sommeil'
  | 'propreté'
  | 'apprentissage prénom'
  | 'griffes/morsures'
  | 'jeu'
  | 'cohabitation'
  | 'alimentation'
  | 'éducation';

export const ALL_BEHAVIOR_TAGS: TagComportement[] = [
  'sommeil',
  'propreté',
  'apprentissage prénom',
  'griffes/morsures',
  'jeu',
  'cohabitation',
  'alimentation',
  'éducation',
];

export type CategorieSoin =
  | 'Vaccin'
  | 'Vermifuge'
  | 'Antiparasitaire'
  | 'Consultation'
  | 'Chirurgie'
  | 'Autre';

export const ALL_CARE_CATEGORIES: CategorieSoin[] = [
  'Vaccin',
  'Vermifuge',
  'Antiparasitaire',
  'Consultation',
  'Chirurgie',
  'Autre',
];

export type StatutSoin = 'A_FAIRE' | 'EN_RETARD' | 'FAIT';

export interface ContactVeterinaire {
  nom: string;
  clinique: string;
  telephone: string;
  adresse: string;
}

export interface ContactUrgence {
  id: string;
  nom: string;
  telephone: string;
  description?: string;
  siteWeb?: string;
}

export interface AssuranceSante {
  compagnie: string;
  numeroContrat: string;
}

export interface Animal {
  id: string;
  nom: string;
  espece: Espece;
  race: string;
  sexe: Sexe;
  photoUrl?: string;
  avatarEmoji?: string;
  dateNaissance: string; // YYYY-MM-DD
  dateAdoption?: string; // YYYY-MM-DD
  numeroIdentification: string; // Puce I-CAD / tatouage
  numeroPasseport: string;
  sterilise: boolean;
  dateSterilisation?: string; // YYYY-MM-DD
  assurance: AssuranceSante;
  poidsAdulteCibleMinG: number;
  poidsAdulteCibleMaxG: number;
  noteGabarit?: string;
  valencesVaccinales: string[];
  veterinaireTraitant: ContactVeterinaire;
  cliniqueUrgences: ContactVeterinaire;
  numerosUrgence: ContactUrgence[];
}

export interface PeseeObservation {
  id: string;
  animal_id: string;
  date: string; // YYYY-MM-DD
  poids_grammes: number;
  alimentation: string;
  tags_comportement: TagComportement[];
  notes: string;
}

export interface SoinMedical {
  id: string;
  animal_id: string;
  categorie: CategorieSoin;
  titre: string;
  date_prevue: string; // YYYY-MM-DD
  date_realisee?: string | null; // YYYY-MM-DD
  statut: StatutSoin;
  produit_utilise?: string | null;
  praticien?: string | null;
  notes_medicales: string;
  recurrence_jours?: number | null;
}

export interface NotificationSettings {
  enabled: boolean;
  daysBefore: number;
  reminderHour: string; // "09:00"
}

export interface FoyerSyncInfo {
  foyerName: string;
  inviteCode: string;
  membres: string[];
  lastSyncAt: string;
}

export interface AppState {
  animals: Animal[];
  selectedAnimalId: string;
  pesees: PeseeObservation[];
  soins: SoinMedical[];
  notifications: NotificationSettings;
  foyer: FoyerSyncInfo;
}
