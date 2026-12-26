import { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { EspState, TutorAccount } from '../types';
import {
  formatFcfa,
  resolvePriceFcfa,
  roundToNearest500,
  toEurApproxFromFcfa,
} from '../utils/currency';

interface TutorStudioModalProps {
  open: boolean;
  state: EspState;
  onClose: () => void;
  onSaveTutorAccount: (account: TutorAccount) => void;
}

const PLATFORM_FEE_RATIO = 0.15;

export function TutorStudioModal({
  open,
  state,
  onClose,
  onSaveTutorAccount,
}: TutorStudioModalProps) {
  const existing = state.tutorAccount;
  const [specialty, setSpecialty] = useState(
    existing?.specialty ?? state.profile.roleLabel,
  );
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [focusText, setFocusText] = useState(
    existing?.focusAreas.join(', ') ?? 'Méthode de travail, Organisation, Projets',
  );
  const [rateFcfa, setRateFcfa] = useState(
    existing
      ? resolvePriceFcfa(existing.sessionRateFcfa, existing.sessionRateEur)
      : 15000,
  );
  const [availability, setAvailability] = useState(
    existing?.availability ?? 'Mardi & samedi · visio',
  );
  const [slotsText, setSlotsText] = useState(
    existing?.nextSlots.join(', ') ?? 'Mar. 18h30, Jeu. 19h00, Sam. 10h30',
  );
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const tutorId = existing?.tutorId ?? `tutor-user-${state.profile.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'membre'}`;
  const tutorBookings = state.bookings.filter(
    (b) => b.tutorId === tutorId && b.status === 'Confirmée',
  );
  const grossRevenueFcfa = tutorBookings.reduce(
    (sum, b) => sum + resolvePriceFcfa(b.priceFcfa, b.priceEur),
    0,
  );
  const netEstimatedFcfa = roundToNearest500(grossRevenueFcfa * (1 - PLATFORM_FEE_RATIO));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeFcfa = Math.max(1000, Math.round(Number(rateFcfa) || 15000));
    const account: TutorAccount = {
      enabled: true,
      tutorId,
      specialty: specialty.trim() || 'Accompagnateur ESP',
      bio:
        bio.trim() ||
        'J’aide les apprenants à clarifier leurs priorités et transformer leurs idées en réalisations concrètes.',
      focusAreas: focusText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      sessionRateEur: toEurApproxFromFcfa(safeFcfa),
      sessionRateFcfa: safeFcfa,
      availability: availability.trim() || 'Sur rendez-vous',
      nextSlots: slotsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5),
    };
    onSaveTutorAccount(account);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Espace tuteur et encadreur"
      >
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0CCC3]" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div>
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Espace tuteur & encadreur
            </h2>
            <p className="text-xs text-[#6C757D]">
              Créez votre fiche, gérez vos créneaux et suivez vos séances
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#4D5760] hover:bg-[#EFEDE7] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Transparent earnings overview computed from real bookings */}
          <div className="grid grid-cols-3 gap-3 bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4">
            <div>
              <div className="text-xs text-[#6C757D]">Séances actives</div>
              <div className="font-mono text-xl font-medium text-[#14191D] tabular-nums mt-0.5">
                {tutorBookings.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6C757D]">Revenu brut</div>
              <div className="font-mono text-base sm:text-lg font-medium text-[#14191D] tabular-nums mt-0.5">
                {formatFcfa(grossRevenueFcfa, { freeLabel: '0 FCFA' })}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6C757D]">Net estimé (85%)</div>
              <div className="font-mono text-base sm:text-lg font-medium text-[#1C5D4E] tabular-nums mt-0.5">
                {formatFcfa(netEstimatedFcfa, { freeLabel: '0 FCFA' })}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Votre rôle / spécialité
                </label>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                  placeholder="Ex : Enseignant maths & méthode"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Tarif 60 min (FCFA)
                </label>
                <input
                  type="number"
                  min={1000}
                  max={500000}
                  step={500}
                  required
                  value={rateFcfa}
                  onChange={(e) => setRateFcfa(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14191D] mb-1">
                Votre approche d’accompagnement
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Comment aidez-vous concrètement une personne après son diagnostic ?"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14191D] mb-1">
                Domaines d’accompagnement (séparés par des virgules)
              </label>
              <input
                type="text"
                value={focusText}
                onChange={(e) => setFocusText(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Disponibilité habituelle
                </label>
                <input
                  type="text"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Créneaux affichés (virgules)
                </label>
                <input
                  type="text"
                  value={slotsText}
                  onChange={(e) => setSlotsText(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
            </div>

            <p className="text-xs text-[#6C757D] leading-relaxed">
              Modèle cible : 85 % reviennent au tuteur et 15 % couvrent la plateforme et le suivi. Cette fiche apparaît immédiatement dans les répertoires Apprendre, Explorer et Communauté (mode local de démonstration).
            </p>

            {savedNotice && (
              <div className="flex items-center gap-2 text-xs text-[#1C5D4E] bg-[#E6EFEC] px-3.5 py-2.5 rounded-lg">
                <CheckCircle2 className="w-4 h-4" />
                Votre profil encadreur est désormais actif et visible dans l’application.
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2DFD7]">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 text-sm text-[#4D5760] cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                {existing?.enabled ? 'Mettre à jour ma fiche' : 'Publier mon profil tuteur'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
