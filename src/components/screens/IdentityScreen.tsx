import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Phone,
  Save,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { usePetStore } from '../../store/usePetStore';
import type { Animal, Espece, Sexe } from '../../types/models';
import { exportAnimalHealthPDF } from '../../utils/pdfExport';

function sanitizeTel(phone: string): string {
  return phone.replace(/[^+\d]/g, '');
}

export const IdentityScreen: React.FC = () => {
  const { state, selectedAnimal, animalPesees, animalSoins, updateAnimal, deleteAnimal } =
    usePetStore();

  const [form, setForm] = useState<Animal>(selectedAnimal);
  const [valencesText, setValencesText] = useState(
    (selectedAnimal.valencesVaccinales || []).join(', ')
  );
  const [copiedId, setCopiedId] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setForm(selectedAnimal);
    setValencesText((selectedAnimal.valencesVaccinales || []).join(', '));
  }, [selectedAnimal]);

  const handleCopyICAD = () => {
    if (!form.numeroIdentification) return;
    navigator.clipboard?.writeText(form.numeroIdentification);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const valences = valencesText
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    updateAnimal({ ...form, valencesVaccinales: valences });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Header + Export PDF */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Fiche Identité & Urgences
          </h1>
          <p className="text-sm text-stone-500">
            Informations légales, appels d’urgence en un tap et export vétérinaire PDF
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportAnimalHealthPDF(selectedAnimal, animalPesees, animalSoins)}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
        >
          <FileDown className="h-4 w-4" />
          Exporter la fiche PDF
        </button>
      </div>

      {/* Bloc Urgences & Appels directs (1 tap) */}
      <section className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/40 p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-rose-600" />
          <h2 className="text-base font-extrabold text-stone-900">
            Appels rapides — Vétérinaire & Urgences
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Vétérinaire traitant */}
          <a
            href={
              form.veterinaireTraitant.telephone
                ? `tel:${sanitizeTel(form.veterinaireTraitant.telephone)}`
                : undefined
            }
            className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs transition hover:border-[#1B6B5C] hover:bg-emerald-50/40"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1B6B5C]">
                <Stethoscope className="h-3.5 w-3.5" />
                Vétérinaire traitant
              </p>
              <p className="mt-1 truncate text-sm font-bold text-stone-900">
                {form.veterinaireTraitant.clinique || 'Non renseigné'}
              </p>
              <p className="truncate text-xs text-stone-500">{form.veterinaireTraitant.nom}</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#1B6B5C]">
                {form.veterinaireTraitant.telephone || 'Ajouter un numéro'}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1B6B5C] text-white shadow-sm">
              <Phone className="h-5 w-5" />
            </div>
          </a>

          {/* Clinique d'urgences */}
          <a
            href={
              form.cliniqueUrgences.telephone
                ? `tel:${sanitizeTel(form.cliniqueUrgences.telephone)}`
                : undefined
            }
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-white p-4 shadow-xs transition hover:border-rose-400 hover:bg-rose-50/40"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-rose-600">
                Urgences vétérinaires
              </p>
              <p className="mt-1 truncate text-sm font-bold text-stone-900">
                {form.cliniqueUrgences.nom || 'Urgences 24/7'}
              </p>
              <p className="truncate text-xs text-stone-500">
                {form.cliniqueUrgences.clinique || 'Service de garde'}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-rose-600">
                {form.cliniqueUrgences.telephone || '3115'}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white shadow-sm">
              <Phone className="h-5 w-5" />
            </div>
          </a>

          {/* Numéros d'urgence pré-remplis (CNITV, I-CAD) */}
          {form.numerosUrgence.map((urg) => (
            <a
              key={urg.id}
              href={`tel:${sanitizeTel(urg.telephone)}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs transition hover:border-amber-400 hover:bg-amber-50/40"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-stone-900">{urg.nom}</p>
                {urg.description && (
                  <p className="truncate text-xs text-stone-500">{urg.description}</p>
                )}
                <p className="mt-1 font-mono text-sm font-bold text-amber-700">{urg.telephone}</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <Phone className="h-4 w-4" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Copier n° I-CAD en un clic */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Numéro d’identification (Puce I-CAD / Tatouage)
          </p>
          <p className="mt-1 font-mono text-base font-bold text-stone-900">
            {form.numeroIdentification || 'Non renseigné — saisissez-le ci-dessous'}
          </p>
        </div>
        <button
          type="button"
          disabled={!form.numeroIdentification}
          onClick={handleCopyICAD}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-[#1B6B5C] transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {copiedId ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copiedId ? 'Numéro I-CAD copié !' : 'Copier le n° I-CAD'}
        </button>
      </section>

      {/* Formulaire éditable complet */}
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h2 className="text-base font-bold text-stone-900">
            Profil administratif & coordonnées
          </h2>
          {savedToast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              Modifications enregistrées
            </span>
          )}
        </div>

        {/* Identité */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Nom</label>
            <input
              type="text"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Espèce</label>
            <select
              value={form.espece}
              onChange={(e) => setForm({ ...form, espece: e.target.value as Espece })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            >
              <option value="Chat">Chat</option>
              <option value="Chien">Chien</option>
              <option value="Lapin">Lapin</option>
              <option value="NAC">NAC</option>
              <option value="Autre">Autre</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Race / Robe</label>
            <input
              type="text"
              value={form.race}
              onChange={(e) => setForm({ ...form, race: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Sexe</label>
            <select
              value={form.sexe}
              onChange={(e) => setForm({ ...form, sexe: e.target.value as Sexe })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            >
              <option value="Femelle">Femelle</option>
              <option value="Mâle">Mâle</option>
              <option value="Inconnu">Inconnu</option>
            </select>
          </div>
        </div>

        {/* Dates & Administratif */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Date de naissance
            </label>
            <input
              type="date"
              value={form.dateNaissance}
              onChange={(e) => setForm({ ...form, dateNaissance: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Date d’adoption / trouvaille
            </label>
            <input
              type="date"
              value={form.dateAdoption || ''}
              onChange={(e) => setForm({ ...form, dateAdoption: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              N° Puce I-CAD / Tatouage
            </label>
            <input
              type="text"
              placeholder="250269..."
              value={form.numeroIdentification}
              onChange={(e) => setForm({ ...form, numeroIdentification: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              N° Passeport européen
            </label>
            <input
              type="text"
              placeholder="FR-..."
              value={form.numeroPasseport}
              onChange={(e) => setForm({ ...form, numeroPasseport: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Stérilisation & Assurance */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={form.sterilise}
                onChange={(e) => setForm({ ...form, sterilise: e.target.checked })}
                className="h-4 w-4 accent-[#1B6B5C]"
              />
              <span className="text-sm font-medium text-stone-700">Stérilisé(e)</span>
            </label>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Date de stérilisation
            </label>
            <input
              type="date"
              disabled={!form.sterilise}
              value={form.dateSterilisation || ''}
              onChange={(e) => setForm({ ...form, dateSterilisation: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 disabled:opacity-45"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Assurance santé (Compagnie)
            </label>
            <input
              type="text"
              placeholder="ex. SantéVet, Dalma..."
              value={form.assurance.compagnie}
              onChange={(e) =>
                setForm({
                  ...form,
                  assurance: { ...form.assurance, compagnie: e.target.value },
                })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              N° de contrat assurance
            </label>
            <input
              type="text"
              value={form.assurance.numeroContrat}
              onChange={(e) =>
                setForm({
                  ...form,
                  assurance: { ...form.assurance, numeroContrat: e.target.value },
                })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-[#1B6B5C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Objectif poids & Valences */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Poids adulte cible min (g)
            </label>
            <input
              type="number"
              value={form.poidsAdulteCibleMinG}
              onChange={(e) =>
                setForm({ ...form, poidsAdulteCibleMinG: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Poids adulte cible max (g)
            </label>
            <input
              type="number"
              value={form.poidsAdulteCibleMaxG}
              onChange={(e) =>
                setForm({ ...form, poidsAdulteCibleMaxG: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">
              Valences vaccinales (séparées par virgule)
            </label>
            <input
              type="text"
              value={valencesText}
              onChange={(e) => setValencesText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        {/* Vétérinaire traitant */}
        <div className="border-t border-stone-100 pt-4">
          <h3 className="mb-3 text-sm font-bold text-stone-800">Vétérinaire traitant</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Nom de la clinique"
              value={form.veterinaireTraitant.clinique}
              onChange={(e) =>
                setForm({
                  ...form,
                  veterinaireTraitant: { ...form.veterinaireTraitant, clinique: e.target.value },
                })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
            <input
              type="text"
              placeholder="Praticien(s)"
              value={form.veterinaireTraitant.nom}
              onChange={(e) =>
                setForm({
                  ...form,
                  veterinaireTraitant: { ...form.veterinaireTraitant, nom: e.target.value },
                })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
            <input
              type="tel"
              placeholder="Téléphone"
              value={form.veterinaireTraitant.telephone}
              onChange={(e) =>
                setForm({
                  ...form,
                  veterinaireTraitant: { ...form.veterinaireTraitant, telephone: e.target.value },
                })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
          {state.animals.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Supprimer le profil de ${selectedAnimal.nom} ?`)) {
                  deleteAnimal(selectedAnimal.id);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              Supprimer cet animal
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B5C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
          >
            <Save className="h-4 w-4" />
            Enregistrer la fiche
          </button>
        </div>
      </form>
    </div>
  );
};
