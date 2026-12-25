import { Download, RotateCcw, ArrowRight } from 'lucide-react';
import { AppRoute, EspState } from '../types';
import { DECLICS_ESP, POSSIBILITY_TRACKS } from '../data/espData';
import { describeLevelLabel } from '../services/synapterEngine';

interface ProfileViewProps {
  state: EspState;
  onEditOnboarding: () => void;
  onExportJson: () => void;
  onResetState: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProfileView({
  state,
  onEditOnboarding,
  onExportJson,
  onResetState,
  onNavigate,
}: ProfileViewProps) {
  const savedTracks = POSSIBILITY_TRACKS.filter((t) =>
    state.selectedPossibilityIds.includes(t.id),
  );
  const reflectionEntries = Object.entries(state.declicReflections).filter(
    ([, txt]) => txt.trim().length > 0,
  );

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs text-[#6C757D]">Profil évolutif</div>
          <h1 className="font-display text-3xl font-medium text-[#14191D]">
            {state.profile.name}
          </h1>
          <p className="text-sm text-[#4D5760]">{state.profile.roleLabel}</p>
          <div className="text-xs text-[#6C757D] pt-1">
            Disponibilité déclarée :{' '}
            <span className="font-mono text-[#14191D] tabular-nums">
              {state.profile.weeklyHours} h / semaine
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditOnboarding}
          className="min-h-[44px] px-5 py-2.5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap self-start sm:self-center"
        >
          Mettre à jour mon contexte
        </button>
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
