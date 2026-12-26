import { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, X, LogIn, Bell } from 'lucide-react';
import { User } from 'firebase/auth';
import { LearnerPersona, NewsCategory, NotificationPrefs, UserProfile } from '../types';
import { PERSONA_OPTIONS } from '../utils/personalization';

interface OnboardingModalProps {
  open: boolean;
  initialProfile: UserProfile;
  initialNotificationPrefs: NotificationPrefs;
  authUser: User | null;
  authBusy: boolean;
  onSignInGoogle: () => void;
  onClose: () => void;
  onComplete: (
    updated: UserProfile,
    updatedPrefs: NotificationPrefs,
    goToDiagnostic: boolean,
  ) => void;
}

const ALL_TOPICS: NewsCategory[] = [
  'Études & Carrière',
  'Tech & IA',
  'Entrepreneuriat',
  'Beauté & Bien-être',
  'Design & Création',
];

export function OnboardingModal({
  open,
  initialProfile,
  initialNotificationPrefs,
  authUser,
  authBusy,
  onSignInGoogle,
  onClose,
  onComplete,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialProfile.name);
  const [persona, setPersona] = useState<LearnerPersona>(
    initialProfile.persona ?? 'etudiant',
  );
  const [specialty, setSpecialty] = useState(initialProfile.specialty ?? '');
  const [goal, setGoal] = useState(initialProfile.goal ?? initialProfile.currentFocus);
  const [weeklyHours, setWeeklyHours] = useState(initialProfile.weeklyHours);
  const [constraints, setConstraints] = useState(initialProfile.constraints);
  const [notifTime, setNotifTime] = useState(initialNotificationPrefs.time);
  const [notifEnabled, setNotifEnabled] = useState(initialNotificationPrefs.enabled);
  const [topics, setTopics] = useState<NewsCategory[]>(initialNotificationPrefs.topics);

  useEffect(() => {
    if (open) {
      setStep(0);
      setName(authUser?.displayName || initialProfile.name);
      setPersona(initialProfile.persona ?? 'etudiant');
      setSpecialty(initialProfile.specialty ?? '');
      setGoal(initialProfile.goal ?? initialProfile.currentFocus);
      setWeeklyHours(initialProfile.weeklyHours);
      setConstraints(initialProfile.constraints);
      setNotifTime(initialNotificationPrefs.time);
      setNotifEnabled(initialNotificationPrefs.enabled);
      setTopics(initialNotificationPrefs.topics);
    }
  }, [open, authUser, initialProfile, initialNotificationPrefs]);

  if (!open) return null;

  const selectedPersonaMeta =
    PERSONA_OPTIONS.find((p) => p.id === persona) ?? PERSONA_OPTIONS[1];

  const handleSelectPersona = (nextPersona: LearnerPersona) => {
    setPersona(nextPersona);
    const meta = PERSONA_OPTIONS.find((p) => p.id === nextPersona);
    if (meta) {
      setTopics(meta.defaultTopics);
      if (!goal.trim()) setGoal(meta.sampleGoal);
    }
  };

  const toggleTopic = (cat: NewsCategory) => {
    setTopics((prev) =>
      prev.includes(cat) ? prev.filter((t) => t !== cat) : [...prev, cat],
    );
  };

  const finalize = async (goToDiagnostic: boolean) => {
    const roleLabel = specialty.trim()
      ? `${selectedPersonaMeta.label} · ${specialty.trim()}`
      : selectedPersonaMeta.label;

    let finalEnabled = notifEnabled;
    if (notifEnabled && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          if (perm !== 'granted') finalEnabled = true; // Still show in-app daily tip card
        } catch {
          // Keep in-app tip enabled
        }
      }
    }

    onComplete(
      {
        ...initialProfile,
        name: name.trim() || initialProfile.name,
        persona,
        specialty: specialty.trim(),
        goal: goal.trim(),
        roleLabel,
        weeklyHours,
        constraints: constraints.trim(),
        currentFocus: goal.trim() || selectedPersonaMeta.sampleGoal,
        interests: topics,
        onboarded: true,
      },
      {
        enabled: finalEnabled,
        time: notifTime || '07:30',
        topics: topics.length > 0 ? topics : selectedPersonaMeta.defaultTopics,
      },
      goToDiagnostic,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Personnaliser votre compte et votre espace ESP"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div className="text-xs font-mono text-[#6C757D] tabular-nums">
            Personnalisation · Étape 0{step + 1} / 03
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

        <div className="p-6 space-y-5 overflow-y-auto">
          {step === 0 && (
            <div className="space-y-4">
              {!authUser && (
                <div className="bg-[#E6EFEC]/70 border border-[#1C5D4E]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#14191D] leading-relaxed">
                    <span className="font-semibold">Créez ou liez votre compte Google</span> pour retrouver vos formations, réservations et conseils quotidiens partout.
                  </div>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={onSignInGoogle}
                    className="min-h-[40px] px-3.5 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Continuer avec Google
                  </button>
                </div>
              )}

              <div>
                <h2 className="font-display text-2xl font-medium text-[#14191D]">
                  Personnalisons votre espace ESP
                </h2>
                <p className="text-sm text-[#4D5760] mt-1 leading-relaxed">
                  Votre accueil, vos vidéos recommandées et vos conseils du matin s’adaptent immédiatement à votre profil.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Prénom ou nom affiché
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
                <label className="block text-sm font-medium text-[#14191D] mb-2">
                  Votre profil principal
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PERSONA_OPTIONS.map((opt) => {
                    const active = persona === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectPersona(opt.id)}
                        className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E6EFEC] border-[#1C5D4E] text-[#14191D]'
                            : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#4D5760] hover:border-[#14191D]/30'
                        }`}
                      >
                        <div className="text-sm font-medium text-[#14191D]">{opt.label}</div>
                        <div className="text-xs text-[#4D5760] mt-0.5 leading-snug">
                          {opt.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#14191D]">
                  Peaufinons votre domaine
                </h2>
                <p className="text-sm text-[#4D5760] mt-1 leading-relaxed">
                  Ces précisions nous permettent de vous suggérer les bonnes vidéos explicatives et les bonnes formations.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Votre filière, matière ou activité
                </label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder={selectedPersonaMeta.sampleSpecialty}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#14191D] mb-1.5">
                  Ce que vous voulez accomplir en priorité
                </label>
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder={selectedPersonaMeta.sampleGoal}
                />
              </div>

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
                  Principale contrainte actuelle (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={constraints}
                  onChange={(e) => setConstraints(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm focus:outline-none focus:border-[#1C5D4E]"
                  placeholder="Ex : Examens dans 3 semaines, travail à temps plein…"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E6EFEC] text-[#1C5D4E] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#14191D]">
                    Vos conseils quotidiens
                  </h2>
                  <p className="text-sm text-[#4D5760] mt-1 leading-relaxed">
                    Choisissez les sujets et l’heure à laquelle votre conseil du jour s’affiche et déclenche votre rappel.
                  </p>
                </div>
              </div>

              <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#14191D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifEnabled}
                    onChange={(e) => setNotifEnabled(e.target.checked)}
                    className="accent-[#1C5D4E] w-4 h-4"
                  />
                  Activer mon conseil quotidien
                </label>
                <input
                  type="time"
                  value={notifTime}
                  onChange={(e) => setNotifTime(e.target.value)}
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-[#E2DFD7] font-mono text-sm tabular-nums"
                  aria-label="Heure du conseil quotidien"
                />
              </div>

              <div>
                <div className="text-sm font-medium text-[#14191D] mb-2">
                  Thématiques souhaitées
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_TOPICS.map((cat) => {
                    const active = topics.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleTopic(cat)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#14191D] text-white border-[#14191D]'
                            : 'bg-[#F7F6F2] text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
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
                  onClick={() => void finalize(false)}
                  className="min-h-[44px] px-4 py-2.5 bg-white border border-[#E2DFD7] text-[#14191D] text-sm font-medium rounded-lg cursor-pointer"
                >
                  Enregistrer
                </button>
                <button
                  type="button"
                  onClick={() => void finalize(true)}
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
