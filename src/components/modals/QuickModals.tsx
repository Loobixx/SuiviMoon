import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Download,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Share2,
  Upload,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ALL_BEHAVIOR_TAGS,
  ALL_CARE_CATEGORIES,
  type CategorieSoin,
  type Espece,
  type PeseeObservation,
  type Sexe,
  type SoinMedical,
  type TagComportement,
} from '../../types/models';
import {
  buildNextRecurringCare,
  formatDateFR,
  formatDateISO,
} from '../../utils/businessRules';
import { usePetStore } from '../../store/usePetStore';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, subtitle, onClose, children }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-stone-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

/* ---------------- 1. Add / Edit Pesée ou Note rapide ---------------- */

interface AddPeseeModalProps {
  mode: 'pesee' | 'note';
  editing?: PeseeObservation | null;
  latestWeightG: number | null;
  onClose: () => void;
}

export const AddPeseeModal: React.FC<AddPeseeModalProps> = ({
  mode,
  editing,
  latestWeightG,
  onClose,
}) => {
  const { selectedAnimal, addPesee, updatePesee } = usePetStore();
  const [date, setDate] = useState(editing?.date || formatDateISO(new Date()));
  const [poids, setPoids] = useState(
    editing ? String(editing.poids_grammes) : latestWeightG ? String(latestWeightG) : ''
  );
  const [alimentation, setAlimentation] = useState(
    editing?.alimentation || 'Croquettes chaton'
  );
  const [tags, setTags] = useState<TagComportement[]>(editing?.tags_comportement || []);
  const [notes, setNotes] = useState(editing?.notes || '');

  const toggleTag = (tag: TagComportement) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const poidsNum = Number(poids);
    if (!date || Number.isNaN(poidsNum) || poidsNum <= 0) return;

    if (editing) {
      updatePesee({
        ...editing,
        date,
        poids_grammes: Math.round(poidsNum),
        alimentation: alimentation.trim(),
        tags_comportement: tags,
        notes: notes.trim(),
      });
    } else {
      addPesee({
        animal_id: selectedAnimal.id,
        date,
        poids_grammes: Math.round(poidsNum),
        alimentation: alimentation.trim(),
        tags_comportement: tags,
        notes: notes.trim(),
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={
        editing
          ? 'Modifier la pesée'
          : mode === 'note'
            ? 'Ajouter une note rapide'
            : 'Nouvelle pesée & observation'
      }
      subtitle={`Pour ${selectedAnimal.nom}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Poids (grammes)
            </label>
            <input
              type="number"
              required
              min={10}
              max={120000}
              step={1}
              placeholder="ex. 1550"
              value={poids}
              onChange={(e) => setPoids(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-semibold text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Alimentation / Ration
          </label>
          <input
            type="text"
            placeholder="ex. Croquettes chaton + mousse"
            value={alimentation}
            onChange={(e) => setAlimentation(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Tags comportementaux
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_BEHAVIOR_TAGS.map((tag) => {
              const active = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#1B6B5C] text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Notes & observations
          </label>
          <textarea
            rows={3}
            placeholder="Comportement, jeu, sommeil, propreté, évolution..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1B6B5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
          >
            {editing ? 'Enregistrer' : 'Ajouter'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 2. Add / Edit Soin Médical ---------------- */

interface AddSoinModalProps {
  editing?: SoinMedical | null;
  onClose: () => void;
}

export const AddSoinModal: React.FC<AddSoinModalProps> = ({ editing, onClose }) => {
  const { selectedAnimal, addSoin, updateSoin } = usePetStore();
  const [categorie, setCategorie] = useState<CategorieSoin>(editing?.categorie || 'Vermifuge');
  const [titre, setTitre] = useState(editing?.titre || '');
  const [datePrevue, setDatePrevue] = useState(
    editing?.date_prevue || formatDateISO(new Date())
  );
  const [isDone, setIsDone] = useState(editing?.statut === 'FAIT');
  const [dateRealisee, setDateRealisee] = useState(
    editing?.date_realisee || formatDateISO(new Date())
  );
  const [produit, setProduit] = useState(editing?.produit_utilise || '');
  const [praticien, setPraticien] = useState(
    editing?.praticien || selectedAnimal.veterinaireTraitant.clinique || ''
  );
  const [recurrenceJours, setRecurrenceJours] = useState(
    editing?.recurrence_jours ? String(editing.recurrence_jours) : '30'
  );
  const [notes, setNotes] = useState(editing?.notes_medicales || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim() || !datePrevue) return;

    const rec = recurrenceJours ? Number(recurrenceJours) : null;
    const payload = {
      animal_id: selectedAnimal.id,
      categorie,
      titre: titre.trim(),
      date_prevue: datePrevue,
      date_realisee: isDone ? dateRealisee || datePrevue : null,
      statut: (isDone ? 'FAIT' : 'A_FAIRE') as SoinMedical['statut'],
      produit_utilise: produit.trim() || null,
      praticien: praticien.trim() || null,
      notes_medicales: notes.trim(),
      recurrence_jours: rec && rec > 0 ? rec : null,
    };

    if (editing) {
      updateSoin({ ...editing, ...payload });
    } else {
      addSoin(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      title={editing ? 'Modifier le soin' : 'Planifier ou enregistrer un soin'}
      subtitle={`Carnet de santé de ${selectedAnimal.nom}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Catégorie
            </label>
            <select
              value={categorie}
              onChange={(e) => setCategorie(e.target.value as CategorieSoin)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            >
              {ALL_CARE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Date prévue
            </label>
            <input
              type="date"
              required
              value={datePrevue}
              onChange={(e) => setDatePrevue(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Titre du soin
          </label>
          <input
            type="text"
            required
            placeholder="ex. Rappel vaccin TCL, Vermifuge mensuel..."
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Produit / Médicament
            </label>
            <input
              type="text"
              placeholder="ex. Stronghold, Milbemax"
              value={produit}
              onChange={(e) => setProduit(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Récurrence (jours)
            </label>
            <input
              type="number"
              min={0}
              placeholder="ex. 30, 90, 365"
              value={recurrenceJours}
              onChange={(e) => setRecurrenceJours(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Praticien / Lieu
          </label>
          <input
            type="text"
            placeholder="Clinique vétérinaire ou À la maison"
            value={praticien}
            onChange={(e) => setPraticien(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
          <input
            type="checkbox"
            checked={isDone}
            onChange={(e) => setIsDone(e.target.checked)}
            className="h-4 w-4 rounded accent-[#1B6B5C]"
          />
          <span className="text-sm font-medium text-stone-700">Ce soin a déjà été réalisé</span>
        </label>

        {isDone && (
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Date réalisée
            </label>
            <input
              type="date"
              value={dateRealisee}
              onChange={(e) => setDateRealisee(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Notes médicales
          </label>
          <textarea
            rows={3}
            placeholder="Observations cliniques, suivi à prévoir..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1B6B5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
          >
            {editing ? 'Enregistrer' : 'Ajouter le soin'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 3. Complete Soin (1-click validation + smart recurrence) ---------------- */

interface CompleteSoinModalProps {
  soin: SoinMedical;
  onClose: () => void;
}

export const CompleteSoinModal: React.FC<CompleteSoinModalProps> = ({ soin, onClose }) => {
  const { selectedAnimal, markSoinDone } = usePetStore();
  const [dateRealisee, setDateRealisee] = useState(formatDateISO(new Date()));
  const [produit, setProduit] = useState(soin.produit_utilise || '');
  const [praticien, setPraticien] = useState(soin.praticien || '');
  const [notes, setNotes] = useState(soin.notes_medicales || '');

  const suggestedNext = buildNextRecurringCare(soin, selectedAnimal, dateRealisee);
  const [scheduleNext, setScheduleNext] = useState(Boolean(suggestedNext));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    markSoinDone(soin.id, {
      date_realisee: dateRealisee,
      produit_utilise: produit.trim() || undefined,
      praticien: praticien.trim() || undefined,
      notes_medicales: notes.trim(),
      nextSoin: scheduleNext && suggestedNext ? suggestedNext : null,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Valider le soin"
      subtitle={`${soin.titre} (${soin.categorie})`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Date de réalisation
            </label>
            <input
              type="date"
              required
              value={dateRealisee}
              onChange={(e) => setDateRealisee(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Produit / Médicament
            </label>
            <input
              type="text"
              placeholder="ex. Milbemax, Stronghold"
              value={produit}
              onChange={(e) => setProduit(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Praticien
          </label>
          <input
            type="text"
            value={praticien}
            onChange={(e) => setPraticien(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Notes cliniques
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
          />
        </div>

        {suggestedNext && (
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <input
              type="checkbox"
              checked={scheduleNext}
              onChange={(e) => setScheduleNext(e.target.checked)}
              className="mt-1 h-4 w-4 rounded accent-[#1B6B5C]"
            />
            <div className="text-sm">
              <p className="font-semibold text-emerald-950">
                Planifier automatiquement la prochaine échéance
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
                {suggestedNext.titre} le{' '}
                <strong>{formatDateFR(suggestedNext.date_prevue)}</strong> (+
                {suggestedNext.recurrence_jours} jours)
              </p>
            </div>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Marquer comme fait
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 4. Add New Animal Modal ---------------- */

interface AddAnimalModalProps {
  onClose: () => void;
}

export const AddAnimalModal: React.FC<AddAnimalModalProps> = ({ onClose }) => {
  const { addAnimal, selectedAnimal } = usePetStore();
  const [nom, setNom] = useState('');
  const [espece, setEspece] = useState<Espece>('Chat');
  const [race, setRace] = useState('');
  const [sexe, setSexe] = useState<Sexe>('Femelle');
  const [dateNaissance, setDateNaissance] = useState(formatDateISO(new Date()));
  const [poidsMin, setPoidsMin] = useState('4000');
  const [poidsMax, setPoidsMax] = useState('4500');

  const emojiBySpecies: Record<Espece, string> = {
    Chat: '🐱',
    Chien: '🐶',
    Lapin: '🐰',
    NAC: '🐹',
    Autre: '🐾',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) return;
    addAnimal({
      nom: nom.trim(),
      espece,
      race: race.trim() || 'Non renseignée',
      sexe,
      avatarEmoji: emojiBySpecies[espece],
      dateNaissance,
      dateAdoption: '',
      numeroIdentification: '',
      numeroPasseport: '',
      sterilise: false,
      dateSterilisation: '',
      assurance: { compagnie: '', numeroContrat: '' },
      poidsAdulteCibleMinG: Number(poidsMin) || 4000,
      poidsAdulteCibleMaxG: Number(poidsMax) || 4500,
      valencesVaccinales:
        espece === 'Chat'
          ? ['Typhus', 'Coryza', 'Leucose']
          : espece === 'Chien'
            ? ['Carré', 'Hépatite', 'Parvovirose', 'Leptospirose']
            : [],
      veterinaireTraitant: { ...selectedAnimal.veterinaireTraitant },
      cliniqueUrgences: { ...selectedAnimal.cliniqueUrgences },
      numerosUrgence: [...selectedAnimal.numerosUrgence],
    });
    onClose();
  };

  return (
    <ModalShell
      title="Ajouter un animal au foyer"
      subtitle="Les coordonnées vétérinaires et d'urgence du foyer seront pré-remplies."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Nom
            </label>
            <input
              type="text"
              required
              placeholder="ex. Pixie, Moka..."
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Espèce
            </label>
            <select
              value={espece}
              onChange={(e) => setEspece(e.target.value as Espece)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            >
              <option value="Chat">Chat</option>
              <option value="Chien">Chien</option>
              <option value="Lapin">Lapin</option>
              <option value="NAC">NAC</option>
              <option value="Autre">Autre</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Race / Robe
            </label>
            <input
              type="text"
              placeholder="ex. Européen, Berger..."
              value={race}
              onChange={(e) => setRace(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Sexe
            </label>
            <select
              value={sexe}
              onChange={(e) => setSexe(e.target.value as Sexe)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            >
              <option value="Femelle">Femelle</option>
              <option value="Mâle">Mâle</option>
              <option value="Inconnu">Inconnu</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Naissance
            </label>
            <input
              type="date"
              required
              value={dateNaissance}
              onChange={(e) => setDateNaissance(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Cible min (g)
            </label>
            <input
              type="number"
              value={poidsMin}
              onChange={(e) => setPoidsMin(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
              Cible max (g)
            </label>
            <input
              type="number"
              value={poidsMax}
              onChange={(e) => setPoidsMax(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1B6B5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
          >
            Créer le profil
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 5. Foyer Sync, Auth Cloud, Notifications & Offline Modal ---------------- */

export const FoyerSyncModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    state,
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
    updateNotifications,
    exportFoyerJSON,
    importFoyerJSON,
    resetToPotitChatSeed,
  } = usePetStore();

  const [copied, setCopied] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  // Auth form state
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);

  // Foyer create / join state
  const [newFoyerName, setNewFoyerName] = useState('Foyer Moon');
  const [startEmptyFoyer, setStartEmptyFoyer] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  // Optional runtime Firebase JSON paste
  const [showConfigForm, setShowConfigForm] = useState(false);
  const [rawFirebaseJson, setRawFirebaseJson] = useState('');

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(state.foyer.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGoogleLogin = async () => {
    setLocalErr(null);
    setAuthBusy(true);
    try {
      await loginGoogle();
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Connexion Google annulée ou refusée.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    setAuthBusy(true);
    try {
      if (authTab === 'login') {
        await loginEmail(email, password);
      } else {
        await signupEmail(email, password, displayName);
      }
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Erreur d’authentification.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateFoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    setAuthBusy(true);
    try {
      await createAndBindFoyer(newFoyerName, startEmptyFoyer);
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Impossible de créer le foyer.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleJoinFoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    setAuthBusy(true);
    try {
      await joinFoyerByCode(joinCode);
      setJoinCode('');
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Code invalide.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleParseFirebaseConfig = () => {
    setLocalErr(null);
    try {
      // Accepte du JSON pur OU un bloc JS copié depuis la console Firebase
      const cleaned = rawFirebaseJson
        .replace(/const\s+\w+\s*=\s*/, '')
        .replace(/;\s*$/, '')
        .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"');
      const parsed = JSON.parse(cleaned);
      if (!parsed.apiKey || !parsed.projectId) {
        setLocalErr('Clés apiKey et projectId requises.');
        return;
      }
      saveFirebaseConfig({
        apiKey: parsed.apiKey,
        authDomain: parsed.authDomain || `${parsed.projectId}.firebaseapp.com`,
        projectId: parsed.projectId,
        storageBucket: parsed.storageBucket || '',
        messagingSenderId: parsed.messagingSenderId || '',
        appId: parsed.appId || '',
      });
    } catch {
      setLocalErr('Format invalide. Collez l’objet firebaseConfig copié depuis la console Firebase.');
    }
  };

  const handleDownloadJSON = () => {
    const blob = new Blob([exportFoyerJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foyer-carnet-animal-${formatDateISO(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importFoyerJSON(String(reader.result || ''));
      setImportFeedback(res.ok ? 'Données importées avec succès !' : res.error || 'Erreur');
    };
    reader.readAsText(file);
  };

  const handleEnableBrowserNotif = async () => {
    if (!('Notification' in window)) {
      setNotifFeedback('Notifications non supportées par ce navigateur.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('Carnet Santé Animal', {
        body: `Rappels activés (J-${state.notifications.daysBefore} à ${state.notifications.reminderHour}).`,
      });
      setNotifFeedback('Notification de test envoyée !');
    } else {
      setNotifFeedback('Permission refusée dans le navigateur.');
    }
  };

  return (
    <ModalShell
      title="Compte, Foyer & Synchro en direct"
      subtitle="Gérez votre animal à deux en temps réel et partagez l'app en toute confidentialité"
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Section 1 : Connexion & Synchro Cloud Firebase */}
        <div className="rounded-2xl border border-stone-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {cloudSyncStatus === 'synced' ? (
                <Cloud className="h-4 w-4 text-[#1B6B5C]" />
              ) : (
                <CloudOff className="h-4 w-4 text-stone-400" />
              )}
              <h3 className="text-sm font-bold text-stone-900">Synchronisation temps réel</h3>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                cloudSyncStatus === 'synced'
                  ? 'bg-emerald-50 text-[#1B6B5C]'
                  : cloudSyncStatus === 'syncing' || cloudSyncStatus === 'connecting'
                    ? 'bg-sky-50 text-sky-700'
                    : cloudSyncStatus === 'error'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-stone-100 text-stone-600'
              }`}
            >
              {cloudSyncStatus === 'synced'
                ? 'En direct'
                : cloudSyncStatus === 'syncing'
                  ? 'Envoi...'
                  : cloudSyncStatus === 'connecting'
                    ? 'Connexion...'
                    : cloudSyncStatus === 'error'
                      ? 'Erreur'
                      : 'Local uniquement'}
            </span>
          </div>

          {(localErr || cloudError) && (
            <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {localErr || cloudError}
            </div>
          )}

          {!firebaseReady ? (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-stone-600">
                Pour activer la connexion Google et la synchro en direct entre votre téléphone et
                celui de votre copine, connectez votre projet <strong>Firebase</strong> (via les
                secrets GitHub <code>VITE_FIREBASE_*</code> ou directement ci-dessous).
              </p>
              <button
                type="button"
                onClick={() => setShowConfigForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {showConfigForm ? 'Masquer la configuration' : 'Coller ma config Firebase'}
              </button>
              {showConfigForm && (
                <div className="space-y-2 rounded-xl bg-stone-50 p-3">
                  <textarea
                    rows={5}
                    placeholder={'{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "...",\n  "appId": "..."\n}'}
                    value={rawFirebaseJson}
                    onChange={(e) => setRawFirebaseJson(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white p-2 font-mono text-[11px] text-stone-800 focus:border-[#1B6B5C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleParseFirebaseConfig}
                    className="rounded-xl bg-[#1B6B5C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#145347]"
                  >
                    Activer Firebase sur cet appareil
                  </button>
                </div>
              )}
            </div>
          ) : !cloudUser ? (
            /* Formulaire Connexion Google ou Email */
            <div className="space-y-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleLogin}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B6B5C] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#145347] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                Continuer avec Google
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-stone-200" />
                <span className="mx-3 text-[11px] font-medium text-stone-400">ou par email</span>
                <div className="flex-grow border-t border-stone-200" />
              </div>

              <div className="inline-flex rounded-xl bg-stone-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`rounded-lg px-3 py-1 font-semibold ${
                    authTab === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('signup')}
                  className={`rounded-lg px-3 py-1 font-semibold ${
                    authTab === 'signup' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Créer un compte
                </button>
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-2">
                {authTab === 'signup' && (
                  <input
                    type="text"
                    required
                    placeholder="Votre prénom"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  required
                  placeholder="Adresse email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mot de passe (6 caractères min.)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-60"
                >
                  {authTab === 'login' ? 'Connexion' : 'Créer mon compte'}
                </button>
              </form>
            </div>
          ) : !cloudFoyerId ? (
            /* Connecté mais pas encore rattaché à un foyer : Créer OU Rejoindre */
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2">
                <div className="text-xs">
                  <p className="font-bold text-stone-900">
                    {cloudUser.displayName || cloudUser.email}
                  </p>
                  <p className="text-[11px] text-stone-500">Choisissez votre foyer ci-dessous</p>
                </div>
                <button
                  type="button"
                  onClick={logoutCloud}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-500 hover:bg-stone-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnexion
                </button>
              </div>

              {/* Option A : Rejoindre un foyer existant (pour la copine) */}
              <form onSubmit={handleJoinFoyer} className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <UserPlus className="h-3.5 w-3.5 text-[#1B6B5C]" />
                  Rejoindre un foyer existant
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Code d'invitation (ex. MOON-A7K9)"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 font-mono text-xs font-bold uppercase text-stone-900 focus:border-[#1B6B5C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="rounded-xl bg-[#1B6B5C] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#145347]"
                  >
                    Rejoindre
                  </button>
                </div>
              </form>

              {/* Option B : Créer son propre foyer */}
              <form onSubmit={handleCreateFoyer} className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                  <Users className="h-3.5 w-3.5 text-stone-600" />
                  Créer un nouveau foyer privé
                </p>
                <input
                  type="text"
                  required
                  placeholder="Nom du foyer (ex. Foyer Moon)"
                  value={newFoyerName}
                  onChange={(e) => setNewFoyerName(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#1B6B5C] focus:outline-none"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={startEmptyFoyer}
                    onChange={(e) => setStartEmptyFoyer(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#1B6B5C]"
                  />
                  Partir d’un carnet vierge (idéal pour un nouvel utilisateur)
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800"
                >
                  Créer et synchroniser ce foyer
                </button>
              </form>
            </div>
          ) : (
            /* Connecté ET synchronisé à un foyer ! */
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 px-3 py-2.5">
                <div className="text-xs">
                  <p className="font-bold text-emerald-950">
                    {state.foyer.foyerName} • {cloudUser.displayName || cloudUser.email}
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    Modifications sauvegardées en direct
                    {lastSyncedBy ? ` (dernière modif : ${lastSyncedBy})` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logoutCloud}
                  className="rounded-lg p-1.5 text-emerald-800 hover:bg-emerald-100"
                  title="Se déconnecter"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2.5">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
                    Code d’invitation à donner à votre proche
                  </p>
                  <p className="font-mono text-base font-extrabold text-stone-900">
                    {state.foyer.inviteCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-xs ring-1 ring-stone-200 hover:bg-stone-50"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copié !' : 'Copier'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {state.foyer.membres.map((m) => (
                    <span
                      key={m}
                      className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-[#1B6B5C]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={leaveCurrentFoyer}
                  className="text-xs font-semibold text-stone-400 hover:text-stone-700"
                >
                  Changer de foyer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Statut Hors-ligne + Sauvegarde JSON */}
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isOnline ? (
                <div className="rounded-xl bg-emerald-100 p-2 text-[#1B6B5C]">
                  <Wifi className="h-4 w-4" />
                </div>
              ) : (
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                  <WifiOff className="h-4 w-4" />
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-stone-900">
                  {isOnline ? 'En ligne — Mode hors-ligne prêt' : 'Mode hors-ligne actif'}
                </p>
                <p className="text-[11px] text-stone-500">
                  Consultable chez le vétérinaire sans réseau, synchro auto au retour.
                </p>
              </div>
            </div>
            <RefreshCw className="h-4 w-4 text-stone-400" />
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-200/70 pt-3">
            <button
              type="button"
              onClick={handleDownloadJSON}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100"
            >
              <Download className="h-3.5 w-3.5" />
              Sauvegarde JSON
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100">
              <Upload className="h-3.5 w-3.5" />
              Importer JSON
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>
          {importFeedback && <p className="mt-2 text-xs text-[#1B6B5C]">{importFeedback}</p>}
        </div>

        {/* Rappels & Notifications */}
        <div className="rounded-2xl border border-stone-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#D97742]" />
              <h3 className="text-sm font-bold text-stone-900">Rappels de soins</h3>
            </div>
            <input
              type="checkbox"
              checked={state.notifications.enabled}
              onChange={(e) =>
                updateNotifications({ ...state.notifications, enabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#1B6B5C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-500">
                Prévenir avant (jours)
              </label>
              <select
                value={state.notifications.daysBefore}
                onChange={(e) =>
                  updateNotifications({
                    ...state.notifications,
                    daysBefore: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-900"
              >
                <option value={1}>J-1</option>
                <option value={3}>J-3 (recommandé)</option>
                <option value={7}>J-7</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-500">
                Heure du rappel
              </label>
              <input
                type="time"
                value={state.notifications.reminderHour}
                onChange={(e) =>
                  updateNotifications({ ...state.notifications, reminderHour: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-900"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableBrowserNotif}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            Tester une notification locale
          </button>
          {notifFeedback && <p className="mt-2 text-xs text-stone-600">{notifFeedback}</p>}
        </div>

        {/* Reset */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Réinitialiser les données avec le Google Sheet « Potit chat » ?')) {
                resetToPotitChatSeed();
                onClose();
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 hover:text-rose-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser (Potit chat)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#1B6B5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145347]"
          >
            Fermer
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
