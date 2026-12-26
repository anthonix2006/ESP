import {
  Download,
  RotateCcw,
  ArrowRight,
  UserPlus,
  ShieldCheck,
  Bell,
  LogIn,
  LogOut,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { AppRoute, EspState, TutorApplication } from '../types';
import { DECLICS_ESP, POSSIBILITY_TRACKS, VIDEO_PACKS } from '../data/espData';
import { describeLevelLabel } from '../services/synapterEngine';
import {
  formatFcfa,
  getPaymentMethodMeta,
  resolvePriceFcfa,
} from '../utils/currency';

interface ProfileViewProps {
  state: EspState;
  authUser: User | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  latestTutorApplication?: TutorApplication;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onEditOnboarding: () => void;
  onCancelBooking: (bookingId: string) => void;
  onOpenTutorStudio: () => void;
  onOpenAdmin: () => void;
  onExportJson: () => void;
  onResetState: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProfileView({
  state,
  authUser,
  isAdmin,
  authBusy,
  authError,
  latestTutorApplication,
  onSignInGoogle,
  onSignOutGoogle,
  onEditOnboarding,
  onCancelBooking,
  onOpenTutorStudio,
  onOpenAdmin,
  onExportJson,
  onResetState,
  onNavigate,
}: ProfileViewProps) {
  const savedTracks = POSSIBILITY_TRACKS.filter((t) =>
    state.selectedPossibilityIds.includes(t.id),
  );
  const unlockedPacks = VIDEO_PACKS.filter((p) =>
    state.unlockedPackIds.includes(p.id),
  );
  const enrolledCourses = state.practicalCourses.filter((c) =>
    state.enrolledCourseIds.includes(c.id),
  );
  const reflectionEntries = Object.entries(state.declicReflections).filter(
    ([, txt]) => txt.trim().length > 0,
  );

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs text-[#6C757D]">
            {authUser ? `Compte Google connecté · ${authUser.email}` : 'Profil local · Non connecté'}
          </div>
          <h1 className="font-display text-3xl font-medium text-[#14191D]">
            {authUser?.displayName || state.profile.name}
          </h1>
          <p className="text-sm text-[#4D5760]">{state.profile.roleLabel}</p>
          <div className="text-xs text-[#6C757D] pt-1">
            Disponibilité déclarée :{' '}
            <span className="font-mono text-[#14191D] tabular-nums">
              {state.profile.weeklyHours} h / semaine
            </span>
          </div>
          {authError && (
            <p className="text-xs text-[#7D2E24] pt-1">{authError}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          {authUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOutGoogle}
              className="min-h-[44px] px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] text-[#14191D] text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              Déconnexion
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInGoogle}
              className="min-h-[44px] px-4 py-2.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              Se connecter avec Google
            </button>
          )}
          <button
            type="button"
            onClick={onEditOnboarding}
            className="min-h-[44px] px-5 py-2.5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            Mettre à jour mon contexte
          </button>
        </div>
      </div>

      {/* Capabilities & Context */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-medium text-[#14191D]">
            Capacités & intérêts déclarés
          </h2>
          <div>
            <div className="text-xs text-[#6C757D] mb-1">Capacités</div>
            <p className="text-sm text-[#14191D]">
              {state.profile.declaredCapabilities.length > 0
                ? state.profile.declaredCapabilities.join(' · ')
                : 'Non renseigné'}
            </p>
          </div>
          <div>
            <div className="text-xs text-[#6C757D] mb-1">Centres d’intérêt</div>
            <p className="text-sm text-[#14191D]">
              {state.profile.interests.length > 0
                ? state.profile.interests.join(' · ')
                : 'Non renseigné'}
            </p>
          </div>
          <div>
            <div className="text-xs text-[#6C757D] mb-1">Contrainte réelle</div>
            <p className="text-sm text-[#4D5760]">
              {state.profile.constraints || 'Aucune contrainte précisée.'}
            </p>
          </div>
        </section>

        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-medium text-[#14191D]">
            Pistes explorées
          </h2>
          {savedTracks.length > 0 ? (
            <ul className="space-y-3 divide-y divide-[#E2DFD7]">
              {savedTracks.map((t) => (
                <li key={t.id} className="pt-3 first:pt-0">
                  <div className="text-sm font-medium text-[#14191D]">{t.title}</div>
                  <div className="text-xs text-[#6C757D] mt-0.5">{t.domain}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#4D5760]">
              Aucune piste mise de côté pour le moment.
            </p>
          )}
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="text-xs font-medium text-[#1C5D4E] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Ouvrir Explorer <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* Tutor Studio Card & Reserved Sessions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Mes séances réservées
            </h2>
            <span className="font-mono text-xs text-[#6C757D] tabular-nums">
              {state.bookings.filter((b) => b.status === 'Confirmée').length}
            </span>
          </div>
          {state.bookings.length > 0 ? (
            <ul className="divide-y divide-[#E2DFD7]">
              {state.bookings.map((bk) => (
                <li key={bk.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#14191D]">
                      {bk.tutorName} · {bk.slotLabel}
                    </div>
                    <div className="text-xs text-[#6C757D] mt-0.5">
                      {bk.format} ·{' '}
                      {formatFcfa(resolvePriceFcfa(bk.priceFcfa, bk.priceEur))} ·{' '}
                      <span
                        className={
                          bk.status === 'Confirmée' ? 'text-[#1C5D4E]' : 'text-[#7D2E24]'
                        }
                      >
                        {bk.status}
                      </span>
                    </div>
                    {bk.paymentMethod && bk.paymentRef && (
                      <div className="text-[11px] text-[#6C757D] mt-0.5 font-mono">
                        {getPaymentMethodMeta(bk.paymentMethod)?.shortLabel ?? bk.paymentMethod} ·{' '}
                        {bk.paymentRef}
                        {bk.paymentStatus ? ` · ${bk.paymentStatus}` : ''}
                      </div>
                    )}
                  </div>
                  {bk.status === 'Confirmée' && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(bk.id)}
                      className="text-xs text-[#7D2E24] hover:underline shrink-0 cursor-pointer"
                    >
                      Annuler
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#4D5760]">
              Aucune séance réservée pour le moment. Vous pouvez réserver après votre diagnostic Synapter ou depuis Apprendre.
            </p>
          )}
        </section>

        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#1C5D4E]">
              {latestTutorApplication
                ? `Demande encadreur : ${latestTutorApplication.status}`
                : state.tutorAccount?.enabled
                  ? 'Profil tuteur actif'
                  : 'Devenir encadreur'}
            </div>
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Espace tuteur & revenus
            </h2>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              {latestTutorApplication
                ? latestTutorApplication.status === 'Approuvée'
                  ? `Votre profil ${latestTutorApplication.specialty} est validé (${formatFcfa(
                      latestTutorApplication.agreedRateFcfa ??
                        latestTutorApplication.desiredRateFcfa,
                      { perHour: true },
                    )}).`
                  : latestTutorApplication.status === 'Refusée'
                    ? 'Votre dernière demande n’a pas été retenue. Vous pouvez proposer une nouvelle fiche.'
                    : `Demande pour « ${latestTutorApplication.specialty} » transmise à l’administrateur ESP pour validation et échange sur la rémunération.`
                : state.tutorAccount?.enabled
                  ? `${state.tutorAccount.specialty} · ${formatFcfa(
                      resolvePriceFcfa(
                        state.tutorAccount.sessionRateFcfa,
                        state.tutorAccount.sessionRateEur,
                      ),
                      { perHour: true },
                    )} · ${state.tutorAccount.availability}`
                  : 'Proposez votre profil encadreur : l’administrateur ESP vous contactera pour discuter de votre rôle et de votre rémunération avant publication.'}
            </p>
            {latestTutorApplication?.adminNote && (
              <div className="text-xs text-[#4D5760] bg-[#F7F6F2] border border-[#E2DFD7] rounded-lg px-3 py-2 italic">
                Note admin : « {latestTutorApplication.adminNote} »
              </div>
            )}
            {unlockedPacks.length > 0 && (
              <div className="text-xs text-[#6C757D] pt-2 border-t border-[#E2DFD7]">
                Packs vidéo débloqués : {unlockedPacks.map((p) => p.title.split(':')[0]).join(' · ')}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenTutorStudio}
            className="min-h-[44px] px-4 py-2 bg-[#14191D] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer self-start"
          >
            <UserPlus className="w-4 h-4" />
            {latestTutorApplication
              ? 'Voir ma demande encadreur'
              : 'Demander un compte tuteur'}
          </button>
        </section>
      </div>

      {/* Diagnostic Timeline */}
      <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-medium text-[#14191D]">
          Historique des diagnostics Synapter
        </h2>
        <div className="divide-y divide-[#E2DFD7]">
          {state.diagnostics.map((d) => (
            <div
              key={d.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm font-medium text-[#14191D]">
                  {d.situationLabel}
                </div>
                <div className="text-xs text-[#6C757D] mt-0.5">
                  Énergie : {describeLevelLabel(d.levels.energie)} · Système :{' '}
                  {describeLevelLabel(d.levels.systeme)} · Performance :{' '}
                  {describeLevelLabel(d.levels.performance)}
                </div>
              </div>
              <span className="font-mono text-xs text-[#6C757D] tabular-nums shrink-0">
                {new Date(d.createdAt).toLocaleDateString('fr-FR')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Déclics reflections */}
      {reflectionEntries.length > 0 && (
        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-medium text-[#14191D]">
            Mes réflexions · Déclics ESP
          </h2>
          <div className="divide-y divide-[#E2DFD7]">
            {reflectionEntries.map(([declicId, text]) => {
              const declic = DECLICS_ESP.find((d) => d.id === declicId);
              return (
                <div key={declicId} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-xs font-medium text-[#1C5D4E] mb-1">
                    {declic?.title ?? 'Déclic ESP'}
                  </div>
                  <p className="text-sm text-[#4D5760] leading-relaxed">{text}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Actualités & Administration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#1C5D4E]">
              {state.notificationPrefs.enabled
                ? `Rappel matinal actif · ${state.notificationPrefs.time}`
                : 'Rendez-vous du matin'}
            </div>
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Actualités & formations suivies
            </h2>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              {enrolledCourses.length > 0
                ? `${enrolledCourses.length} formation${enrolledCourses.length > 1 ? 's' : ''} enregistrée${enrolledCourses.length > 1 ? 's' : ''} : ${enrolledCourses.map((c) => c.title).slice(0, 2).join(' · ')}${enrolledCourses.length > 2 ? '…' : ''}`
                : 'Consultez les conseils pratiques du matin (beauté, tech, études, business) et vos inscriptions.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="min-h-[44px] px-4 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] text-[#14191D] text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#1C5D4E]" />
              Ouvrir Actualités
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="min-h-[44px] px-3 text-xs font-medium text-[#1C5D4E] hover:underline cursor-pointer"
            >
              Voir le catalogue
            </button>
          </div>
        </section>

        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-[#1C5D4E]">
              {isAdmin
                ? 'Accès administrateur vérifié'
                : 'Accès réservé au propriétaire'}
            </div>
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Administration
            </h2>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              {isAdmin
                ? 'Gérez les formations en ligne, les encadreurs, les réservations reçues, les profils membres et les conseils du matin.'
                : authUser
                  ? 'Cet espace est protégé et réservé exclusivement au compte Google administrateur.'
                  : 'Connectez-vous avec votre compte Google administrateur pour ouvrir le tableau de gestion.'}
            </p>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer self-start"
            >
              <ShieldCheck className="w-4 h-4" />
              Ouvrir l’administration
            </button>
          ) : !authUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInGoogle}
              className="min-h-[44px] px-4 py-2 bg-[#14191D] hover:bg-[#262e34] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer self-start disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              Connexion Admin (Google)
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-4 py-2 bg-[#F7F6F2] border border-[#E2DFD7] text-[#6C757D] text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer self-start"
            >
              <ShieldCheck className="w-4 h-4" />
              Vérifier l’accès
            </button>
          )}
        </section>
      </div>

      {/* Data Controls */}
      <section className="bg-[#EFEDE7] border border-[#E2DFD7] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#14191D]">
            Vos données locales
          </h2>
          <p className="text-xs text-[#4D5760] mt-0.5">
            Votre parcours est actuellement enregistré dans votre navigateur. Vous pouvez l’exporter à tout moment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="min-h-[44px] px-4 py-2 bg-white border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#14191D] cursor-pointer"
          >
            Revoir la présentation
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[44px] px-4 py-2 bg-white border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#14191D] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exporter JSON
          </button>
          <button
            type="button"
            onClick={onResetState}
            className="min-h-[44px] px-4 py-2 bg-white border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#7D2E24] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser
          </button>
        </div>
      </section>
    </div>
  );
}
