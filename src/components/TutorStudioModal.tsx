import { useState, useEffect } from 'react';
import { X, CheckCircle2, Clock, MessageSquare, LogIn } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CompensationPreference,
  EspState,
  TutorApplication,
} from '../types';
import { formatFcfa, resolvePriceFcfa, roundToNearest500 } from '../utils/currency';
import { generateUniqueId } from '../utils/id';

interface TutorStudioModalProps {
  open: boolean;
  state: EspState;
  authUser: User | null;
  authBusy: boolean;
  myApplications: TutorApplication[];
  onSignInGoogle: () => void;
  onClose: () => void;
  onSubmitApplication: (
    application: Omit<
      TutorApplication,
      'userId' | 'status' | 'createdAt' | 'updatedAt' | 'agreedRateFcfa' | 'adminNote'
    >,
  ) => Promise<void>;
}

const COMPENSATION_OPTIONS: CompensationPreference[] = [
  'Partage 85% / 15%',
  'Forfait fixe par séance',
  'À discuter avec ESP',
];

const CONTACT_CHANNELS: TutorApplication['contactChannel'][] = [
  'WhatsApp',
  'Téléphone',
  'E-mail',
];

export function TutorStudioModal({
  open,
  state,
  authUser,
  authBusy,
  myApplications,
  onSignInGoogle,
  onClose,
  onSubmitApplication,
}: TutorStudioModalProps) {
  const latestApp = myApplications[0];
  const existing = state.tutorAccount;

  const [applicantName, setApplicantName] = useState(
    authUser?.displayName || state.profile.name || '',
  );
  const [specialty, setSpecialty] = useState(
    latestApp?.specialty ?? existing?.specialty ?? state.profile.roleLabel,
  );
  const [bio, setBio] = useState(latestApp?.bio ?? existing?.bio ?? '');
  const [focusText, setFocusText] = useState(
    latestApp?.focusAreas.join(', ') ??
      existing?.focusAreas.join(', ') ??
      'Méthode de travail, Organisation, Mathématiques',
  );
  const [desiredRateFcfa, setDesiredRateFcfa] = useState(
    latestApp?.desiredRateFcfa ??
      (existing
        ? resolvePriceFcfa(existing.sessionRateFcfa, existing.sessionRateEur)
        : 12000),
  );
  const [compensationPref, setCompensationPref] = useState<CompensationPreference>(
    latestApp?.compensationPreference ?? 'À discuter avec ESP',
  );
  const [availability, setAvailability] = useState(
    latestApp?.availability ?? existing?.availability ?? 'Mardi & samedi · visio',
  );
  const [slotsText, setSlotsText] = useState(
    latestApp?.nextSlots.join(', ') ??
      existing?.nextSlots.join(', ') ??
      'Mar. 18h30, Jeu. 19h00, Sam. 10h30',
  );
  const [contactChannel, setContactChannel] = useState<TutorApplication['contactChannel']>(
    latestApp?.contactChannel ?? 'WhatsApp',
  );
  const [contactValue, setContactValue] = useState(
    latestApp?.contactValue ?? authUser?.email ?? '',
  );
  const [message, setMessage] = useState(latestApp?.message ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setApplicantName(authUser?.displayName || state.profile.name || '');
      setContactValue((prev) => prev || latestApp?.contactValue || authUser?.email || '');
      setError(null);
      setSubmittedNotice(false);
    }
  }, [open, authUser, state.profile.name, latestApp?.contactValue]);

  if (!open) return null;

  const tutorId = existing?.tutorId ?? '';
  const tutorBookings = tutorId
    ? state.bookings.filter((b) => b.tutorId === tutorId && b.status === 'Confirmée')
    : [];
  const grossRevenueFcfa = tutorBookings.reduce(
    (sum, b) => sum + resolvePriceFcfa(b.priceFcfa, b.priceEur),
    0,
  );
  const netEstimatedFcfa = roundToNearest500(grossRevenueFcfa * 0.85);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !authUser.emailVerified) {
      setError('Connectez-vous avec votre compte Google pour transmettre votre demande.');
      return;
    }
    if (!contactValue.trim() || contactValue.trim().length < 3) {
      setError('Merci d’indiquer un moyen de contact valide (WhatsApp, téléphone ou e-mail).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmitApplication({
        id: generateUniqueId('app'),
        applicantName: applicantName.trim() || authUser.displayName || 'Candidat ESP',
        specialty: specialty.trim() || 'Accompagnateur ESP',
        bio:
          bio.trim() ||
          'J’aide les apprenants à clarifier leurs objectifs et à progresser concrètement.',
        focusAreas: focusText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        desiredRateFcfa: Math.max(0, Math.round(Number(desiredRateFcfa) || 0)),
        compensationPreference: compensationPref,
        availability: availability.trim() || 'Sur rendez-vous',
        nextSlots: slotsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 6),
        contactChannel,
        contactValue: contactValue.trim(),
        message: message.trim(),
      });
      setSubmittedNotice(true);
    } catch {
      setError('Impossible d’envoyer votre demande pour le moment. Réessayez dans un instant.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14191D]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div
        className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Demande de compte encadreur et tuteur"
      >
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0CCC3]" />
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
          <div>
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Devenir encadreur / tuteur
            </h2>
            <p className="text-xs text-[#6C757D]">
              Soumettez votre demande pour échange et validation par l’administrateur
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

        <div className="overflow-y-auto p-6 space-y-5">
          {/* Active tutor earnings summary if already approved */}
          {latestApp?.status === 'Approuvée' && (
            <div className="grid grid-cols-3 gap-3 bg-[#E6EFEC]/60 border border-[#1C5D4E]/25 rounded-xl p-4">
              <div>
                <div className="text-xs text-[#6C757D]">Séances actives</div>
                <div className="font-mono text-xl font-medium text-[#14191D] tabular-nums mt-0.5">
                  {tutorBookings.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6C757D]">Revenu brut</div>
                <div className="font-mono text-base font-medium text-[#14191D] tabular-nums mt-0.5">
                  {formatFcfa(grossRevenueFcfa, { freeLabel: '0 FCFA' })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6C757D]">Net estimé</div>
                <div className="font-mono text-base font-medium text-[#1C5D4E] tabular-nums mt-0.5">
                  {formatFcfa(netEstimatedFcfa, { freeLabel: '0 FCFA' })}
                </div>
              </div>
            </div>
          )}

          {/* Latest application status banner */}
          {latestApp && (
            <div
              className={`rounded-xl border p-4 space-y-1.5 text-xs ${
                latestApp.status === 'Approuvée'
                  ? 'bg-[#E6EFEC] border-[#1C5D4E]/30 text-[#14191D]'
                  : latestApp.status === 'Refusée'
                    ? 'bg-[#FDF4F3] border-[#C97B70] text-[#7D2E24]'
                    : 'bg-[#FFFBEB] border-[#E4C97A] text-[#5C4406]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {latestApp.status === 'Approuvée' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#1C5D4E]" />
                  ) : latestApp.status === 'En discussion' ? (
                    <MessageSquare className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  Statut de votre dernière demande : {latestApp.status}
                </span>
                {typeof latestApp.agreedRateFcfa === 'number' && (
                  <span className="font-mono tabular-nums">
                    {formatFcfa(latestApp.agreedRateFcfa, { perHour: true })}
                  </span>
                )}
              </div>
              <p className="leading-relaxed">
                {latestApp.status === 'En attente' &&
                  'Votre demande a bien été transmise à l’administrateur ESP. Il vous contactera pour discuter de votre rôle et de votre rémunération avant publication.'}
                {latestApp.status === 'En discussion' &&
                  'Votre dossier est en cours d’échange avec l’équipe ESP.'}
                {latestApp.status === 'Approuvée' &&
                  'Votre profil encadreur est validé et visible dans le catalogue.'}
                {latestApp.status === 'Refusée' &&
                  'Votre demande n’a pas été retenue pour le moment. Vous pouvez en soumettre une nouvelle si votre proposition évolue.'}
              </p>
              {latestApp.adminNote && (
                <p className="pt-1.5 border-t border-current/15 italic">
                  Note de l’administrateur : « {latestApp.adminNote} »
                </p>
              )}
            </div>
          )}

          {/* Require Google Sign-in to submit a real request */}
          {!authUser && (
            <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#4D5760] leading-relaxed">
                <span className="font-semibold text-[#14191D] block mb-0.5">
                  Connexion Google requise
                </span>
                Pour suivre votre demande et permettre à l’administrateur de vous répondre en toute sécurité, connectez-vous d’abord.
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignInGoogle}
                className="min-h-[42px] px-4 bg-[#14191D] hover:bg-[#262e34] text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                {authBusy ? 'Connexion...' : 'Se connecter'}
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Ex : Jean-Paul Kamga"
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Spécialité / matière
                </label>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Ex : Prof de maths Terminale"
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Tarif souhaité (FCFA / h)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  required
                  value={desiredRateFcfa}
                  onChange={(e) => setDesiredRateFcfa(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Rémunération souhaitée
                </label>
                <select
                  value={compensationPref}
                  onChange={(e) =>
                    setCompensationPref(e.target.value as CompensationPreference)
                  }
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                >
                  {COMPENSATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Contact préféré
                </label>
                <select
                  value={contactChannel}
                  onChange={(e) =>
                    setContactChannel(e.target.value as TutorApplication['contactChannel'])
                  }
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                >
                  {CONTACT_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#14191D] mb-1">
                  Coordonnée privée (visible uniquement par l’admin)
                </label>
                <input
                  type="text"
                  required
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  placeholder={
                    contactChannel === 'E-mail'
                      ? 'Ex : nom@exemple.com'
                      : 'Ex : +237 677 00 00 00'
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14191D] mb-1">
                Votre approche d’accompagnement
              </label>
              <textarea
                rows={2}
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Comment aidez-vous concrètement vos élèves ou accompagnés ?"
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
                  Créneaux proposés (virgules)
                </label>
                <input
                  type="text"
                  value={slotsText}
                  onChange={(e) => setSlotsText(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14191D] mb-1">
                Message pour l’administrateur (optionnel)
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Expérience, format préféré, questions sur la rémunération…"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
            </div>

            <p className="text-xs text-[#6C757D] leading-relaxed">
              Votre compte n’est pas publié automatiquement : l’administrateur ESP étudie votre demande, vous contacte pour convenir des conditions et de la rémunération, puis valide votre profil.
            </p>

            {error && (
              <p className="text-xs text-[#7D2E24] bg-[#FDF4F3] border border-[#C97B70] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {submittedNotice && (
              <div className="flex items-center gap-2 text-xs text-[#1C5D4E] bg-[#E6EFEC] px-3.5 py-2.5 rounded-lg">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Demande envoyée à l’administrateur ESP. Vous pourrez suivre son statut ici et dans votre Profil.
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
                disabled={submitting || !authUser}
                className="min-h-[44px] px-5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Envoi...'
                  : latestApp
                    ? 'Envoyer une nouvelle demande'
                    : 'Envoyer ma demande d’encadreur'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
