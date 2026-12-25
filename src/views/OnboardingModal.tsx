import { useState } from 'react';
import { ArrowRight, ArrowLeft, X } from 'lucide-react';
import { UserProfile } from '../types';

interface OnboardingModalProps {
  open: boolean;
  initialProfile: UserProfile;
  onClose: () => void;
  onComplete: (updated: UserProfile, goToDiagnostic: boolean) => void;
}

export function OnboardingModal({
  open,
  initialProfile,
  onClose,
  onComplete,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialProfile.name);
  const [roleLabel, setRoleLabel] = useState(initialProfile.roleLabel);
  const [weeklyHours, setWeeklyHours] = useState(initialProfile.weeklyHours);
  const [constraints, setConstraints] = useState(initialProfile.constraints);
  const [currentFocus, setCurrentFocus] = useState(initialProfile.currentFocus);
  const [capabilitiesText, setCapabilitiesText] = useState(
    initialProfile.declaredCapabilities.join(', '),
  );
  const [interestsText, setInterestsText] = useState(initialProfile.interests.join(', '));

  if (!open) return null;

  const finalize = (goToDiagnostic: boolean) => {
    onComplete(
      {
        ...initialProfile,
        name: name.trim() || initialProfile.name,
        roleLabel: roleLabel.trim() || initialProfile.roleLabel,
        weeklyHours,
        constraints: constraints.trim(),
        currentFocus: currentFocus.trim(),
        declaredCapabilities: capabilitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        onboarded: true,
      },
      goToDiagnostic,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Personnaliser votre espace ESP"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div className="text-xs font-mono text-[#6C757D] tabular-nums">
            Étape 0{step + 1} / 03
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

        <div className="p-6 space-y-5">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-medium text-[#14191D]">
                Faisons connaissance simplement
              </h2>
              <p className="text-sm text-[#4D5760] leading-relaxed">
                Ces informations servent uniquement à contextualiser votre accueil et vos recommandations. Tout reste modifiable à tout moment.
              </p>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Comment souhaitez-vous être appelé ?
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder="Votre prénom"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Votre situation actuelle en quelques mots
                </label>
                <input
                  type="text"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder="Ex : Étudiant, enseignant, salarié en transition, créateur…"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-medium text-[#14191D]">
                Votre disponibilité réelle
              </h2>
              <p className="text-sm text-[#4D5760] leading-relaxed">
                Un parcours pertinent respecte vos contraintes concrètes de temps et d’énergie.
              </p>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-[#14191D]">
                    Temps réaliste disponible par semaine
                  </label>
                  <span className="font-mono text-sm font-medium text-[#1C5D4E] tabular-nums">
                    {weeklyHours} h / sem.
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={25}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-[#1C5D4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Principale contrainte actuelle
                </label>
                <textarea
                  rows={3}
                  value={constraints}
                  onChange={(e) => setConstraints(e.target.value)}
                  className="w-full p-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder="Ex : Examens à venir, emploi à temps plein, charge familiale, fatigue…"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-medium text-[#14191D]">
                Ce que vous explorez en ce moment
              </h2>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Votre intention ou priorité du moment
                </label>
                <input
                  type="text"
                  value={currentFocus}
                  onChange={(e) => setCurrentFocus(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder="Ex : Retrouver de la clarté, réussir mes études, lancer un prototype…"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Capacités que vous vous reconnaissez (séparées par des virgules)
                </label>
                <input
                  type="text"
                  value={capabilitiesText}
                  onChange={(e) => setCapabilitiesText(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Centres d’intérêt actuels (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[#E2DFD7] gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#4D5760] hover:text-[#14191D] flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Retour
              </button>
            ) : (
              <div />
            )}

            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="min-h-[44px] px-5 py-2.5 bg-[#14191D] text-white text-sm font-medium rounded-lg flex items-center gap-2 cursor-pointer"
              >
                Continuer <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => finalize(false)}
                  className="min-h-[44px] px-4 py-2.5 bg-white border border-[#E2DFD7] text-[#14191D] text-sm font-medium rounded-lg cursor-pointer"
                >
                  Enregistrer
                </button>
                <button
                  type="button"
                  onClick={() => finalize(true)}
                  className="min-h-[44px] px-5 py-2.5 bg-[#1C5D4E] text-white text-sm font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  Lancer Synapter <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
