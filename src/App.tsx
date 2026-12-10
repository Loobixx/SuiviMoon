import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Cloud,
  HeartPulse,
  IdCard,
  LayoutDashboard,
  LogIn,
  NotebookPen,
  PawPrint,
  Plus,
  Scale,
  Syringe,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { PetStoreProvider, usePetStore } from './store/usePetStore';
import { DashboardScreen, type NavTab } from './components/screens/DashboardScreen';
import { GrowthScreen } from './components/screens/GrowthScreen';
import { HealthBookScreen } from './components/screens/HealthBookScreen';
import { IdentityScreen } from './components/screens/IdentityScreen';
import {
  AddAnimalModal,
  AddPeseeModal,
  AddSoinModal,
  CompleteSoinModal,
  FoyerSyncModal,
} from './components/modals/QuickModals';
import type { PeseeObservation, SoinMedical } from './types/models';
import { calculateWeightMetrics, computeEffectiveStatus } from './utils/businessRules';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Tableau de bord', shortLabel: 'Accueil', icon: LayoutDashboard },
  { id: 'growth', label: 'Croissance & Journal', shortLabel: 'Croissance', icon: Activity },
  { id: 'health', label: 'Carnet de Santé', shortLabel: 'Santé', icon: HeartPulse },
  { id: 'identity', label: 'Identité & Urgences', shortLabel: 'Identité', icon: IdCard },
];

const AppShell: React.FC = () => {
  const {
    state,
    selectedAnimal,
    animalPesees,
    animalSoins,
    isOnline,
    cloudUser,
    cloudSyncStatus,
    selectAnimal,
  } = usePetStore();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [fabOpen, setFabOpen] = useState(false);

  // Modals state
  const [peseeModal, setPeseeModal] = useState<{
    open: boolean;
    mode: 'pesee' | 'note';
    editing: PeseeObservation | null;
  }>({ open: false, mode: 'pesee', editing: null });

  const [soinModal, setSoinModal] = useState<{
    open: boolean;
    editing: SoinMedical | null;
  }>({ open: false, editing: null });

  const [completingSoin, setCompletingSoin] = useState<SoinMedical | null>(null);
  const [showAddAnimal, setShowAddAnimal] = useState(false);
  const [showFoyerModal, setShowFoyerModal] = useState(false);

  const weightMetrics = useMemo(
    () => calculateWeightMetrics(animalPesees, selectedAnimal),
    [animalPesees, selectedAnimal]
  );

  const pendingOrOverdueCount = useMemo(
    () => animalSoins.filter((s) => computeEffectiveStatus(s) !== 'FAIT').length,
    [animalSoins]
  );

  const handleQuickAction = (action: 'pesee' | 'soin' | 'note') => {
    setFabOpen(false);
    if (action === 'soin') {
      setSoinModal({ open: true, editing: null });
    } else {
      setPeseeModal({ open: true, mode: action, editing: null });
    }
  };

  return (
    <div className="min-h-dvh bg-[#FAF8F5] text-stone-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/80 bg-white lg:flex">
        <div className="flex items-center gap-3 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1B6B5C] text-white shadow-sm">
            <PawPrint className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-stone-900">Carnet Animal</p>
            <p className="text-[11px] font-medium text-stone-400">Suivi & Santé Foyer</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#1B6B5C] text-white shadow-sm'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.id === 'health' && pendingOrOverdueCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingOrOverdueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-stone-100 p-4">
          <button
            type="button"
            onClick={() => setShowFoyerModal(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-stone-50 px-3.5 py-3 text-left transition hover:bg-stone-100"
          >
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#1B6B5C]" />
              <div>
                <p className="text-xs font-bold text-stone-900">{state.foyer.foyerName}</p>
                <p className="text-[11px] text-stone-500">
                  {state.foyer.membres.length} membre(s) • Rappels{' '}
                  {state.notifications.enabled ? `J-${state.notifications.daysBefore}` : 'off'}
                </p>
              </div>
            </div>
            <Bell className="h-4 w-4 text-stone-400" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top Bar : Sélecteur rapide d'animal */}
        <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-[#FAF8F5]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5">
              <div className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1B6B5C] text-white lg:hidden">
                <PawPrint className="h-4 w-4" />
              </div>

              {state.animals.map((animal) => {
                const isSelected = animal.id === selectedAnimal.id;
                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => selectAnimal(animal.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <span>{animal.avatarEmoji || '🐾'}</span>
                    <span>{animal.nom}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowAddAnimal(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-stone-300 bg-white/70 px-3 py-1.5 text-xs font-semibold text-stone-500 transition hover:border-[#1B6B5C] hover:text-[#1B6B5C]"
              >
                <Plus className="h-3.5 w-3.5" />
                Animal
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isOnline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                  <WifiOff className="h-3 w-3" />
                  Hors-ligne
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowFoyerModal(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  cloudSyncStatus === 'synced'
                    ? 'bg-emerald-50 text-[#1B6B5C] ring-1 ring-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50'
                }`}
                title="Connexion, Foyer & Synchro en direct"
              >
                {cloudSyncStatus === 'synced' ? (
                  <Cloud className="h-3.5 w-3.5 text-[#1B6B5C]" />
                ) : cloudUser ? (
                  <Users className="h-3.5 w-3.5 text-[#1B6B5C]" />
                ) : (
                  <LogIn className="h-3.5 w-3.5 text-[#1B6B5C]" />
                )}
                <span className="hidden sm:inline">
                  {cloudSyncStatus === 'synced'
                    ? 'Synchro en direct'
                    : cloudUser
                      ? 'Choisir un foyer'
                      : 'Connexion / Synchro'}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Screen */}
        <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7">
          {activeTab === 'dashboard' && (
            <DashboardScreen
              onNavigate={setActiveTab}
              onCompleteSoin={(soin) => setCompletingSoin(soin)}
              onQuickAction={handleQuickAction}
            />
          )}
          {activeTab === 'growth' && (
            <GrowthScreen
              onAddPesee={() => setPeseeModal({ open: true, mode: 'pesee', editing: null })}
              onEditPesee={(p) => setPeseeModal({ open: true, mode: 'pesee', editing: p })}
            />
          )}
          {activeTab === 'health' && (
            <HealthBookScreen
              onAddSoin={() => setSoinModal({ open: true, editing: null })}
              onEditSoin={(s) => setSoinModal({ open: true, editing: s })}
              onCompleteSoin={(s) => setCompletingSoin(s)}
            />
          )}
          {activeTab === 'identity' && <IdentityScreen />}
        </main>
      </div>

      {/* Floating Action Button (FAB) */}
      <div className="fixed bottom-20 right-4 z-30 flex flex-col items-end gap-2.5 lg:bottom-7 lg:right-7">
        {fabOpen && (
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => handleQuickAction('note')}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-stone-800 shadow-lg ring-1 ring-stone-200 transition hover:bg-stone-50"
            >
              <NotebookPen className="h-4 w-4 text-sky-600" />+ Note rapide
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('soin')}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-stone-800 shadow-lg ring-1 ring-stone-200 transition hover:bg-stone-50"
            >
              <Syringe className="h-4 w-4 text-[#D97742]" />+ Ajouter un soin
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('pesee')}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-stone-800 shadow-lg ring-1 ring-stone-200 transition hover:bg-stone-50"
            >
              <Scale className="h-4 w-4 text-[#1B6B5C]" />+ Ajouter une pesée
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setFabOpen((o) => !o)}
          aria-label="Actions rapides"
          className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-xl transition-transform duration-200 active:scale-95 ${
            fabOpen ? 'rotate-45 bg-stone-900' : 'bg-[#1B6B5C] hover:bg-[#145347]'
          }`}
        >
          {fabOpen ? <X className="h-6 w-6 -rotate-45" /> : <Plus className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-4 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active ? 'text-[#1B6B5C]' : 'text-stone-400 hover:text-stone-700'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} />
                <span>{item.shortLabel}</span>
                {item.id === 'health' && pendingOrOverdueCount > 0 && (
                  <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D97742] px-1 text-[9px] font-bold text-white">
                    {pendingOrOverdueCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {peseeModal.open && (
        <AddPeseeModal
          mode={peseeModal.mode}
          editing={peseeModal.editing}
          latestWeightG={weightMetrics.latestWeightG}
          onClose={() => setPeseeModal({ open: false, mode: 'pesee', editing: null })}
        />
      )}
      {soinModal.open && (
        <AddSoinModal
          editing={soinModal.editing}
          onClose={() => setSoinModal({ open: false, editing: null })}
        />
      )}
      {completingSoin && (
        <CompleteSoinModal
          soin={completingSoin}
          onClose={() => setCompletingSoin(null)}
        />
      )}
      {showAddAnimal && <AddAnimalModal onClose={() => setShowAddAnimal(false)} />}
      {showFoyerModal && <FoyerSyncModal onClose={() => setShowFoyerModal(false)} />}
    </div>
  );
};

export function App() {
  return (
    <PetStoreProvider>
      <AppShell />
    </PetStoreProvider>
  );
}

export default App;
