import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  ChevronDown,
  ChevronUp,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { AppRoute, EspState } from '../types';
import { COURSE_MODULES, DECLICS_ESP, ESP_IMAGES } from '../data/espData';
import { describeLevelLabel } from '../services/synapterEngine';
import { MediaImage } from '../components/MediaImage';
import {
  getDailyTipForUser,
  getPersonaMeta,
  getRecommendedCourses,
  safeExternalUrl,
} from '../utils/personalization';
import { formatFcfa, resolvePriceFcfa } from '../utils/currency';

interface HomeViewProps {
  state: EspState;
  onNavigate: (route: AppRoute) => void;
  onOpenDiagnostic: () => void;
  onToggleObjective: (id: string) => void;
  onSaveDeclicReflection: (declicId: string, text: string) => void;
  onOpenAi: (prompt?: string) => void;
  onOpenOnboarding: () => void;
}

export function HomeView({
  state,
  onNavigate,
  onOpenDiagnostic,
  onToggleObjective,
  onSaveDeclicReflection,
  onOpenAi,
  onOpenOnboarding,
}: HomeViewProps) {
  const [declicOpen, setDeclicOpen] = useState(false);
  const [declicIdx, setDeclicIdx] = useState(0);

  const latestDiag = state.diagnostics[0];
  const pendingObjectives = state.objectives.filter((o) => !o.done);
  const activeProject = state.projects.find((p) => p.stage === 'En cours') ?? state.projects[0];
  const currentDeclic = DECLICS_ESP[declicIdx % DECLICS_ESP.length];
  const reflectionDraft = state.declicReflections[currentDeclic.id] ?? '';
  const personaMeta = getPersonaMeta(state.profile.persona);
  const dailyTip = getDailyTipForUser(
    state.newsItems,
    state.profile,
    state.notificationPrefs,
  );
  const recommendedCourses = getRecommendedCourses(
    state.practicalCourses,
    state.profile,
    2,
  );

  // Determine the single clearest recommended next step
  const nextRecommendation = (() => {
    if (!latestDiag) {
      return {
        kicker: 'Prochaine étape recommandée',
        title: 'Réaliser votre premier diagnostic Synapter',
        desc: 'Prenez 4 minutes pour situer votre énergie, votre système actuel et vos aspirations sans aucune étiquette figée.',
        cta: 'Commencer le diagnostic',
        action: onOpenDiagnostic,
      };
    }
    if (pendingObjectives.length > 0) {
      return {
        kicker: 'Priorité actuelle',
        title: pendingObjectives[0].title,
        desc: pendingObjectives[0].why,
        cta: 'Ouvrir Construire',
        action: () => onNavigate('build'),
      };
    }
    return {
      kicker: 'Continuer votre progression',
      title: COURSE_MODULES[0].title,
      desc: COURSE_MODULES[0].objective,
      cta: 'Poursuivre dans Apprendre',
      action: () => onNavigate('learn'),
    };
  })();

  const completedLessonsCount = state.learning.completedLessons.length;
  const totalLessonsCount = COURSE_MODULES.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-10">
      {/* Greeting & Focal Next Step */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6C757D] mb-4">
              <span>Bonjour {state.profile.name}</span>
              <span aria-hidden="true">·</span>
              <span>{state.profile.roleLabel}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="text-[#1C5D4E] hover:underline cursor-pointer"
              >
                Ajuster mon contexte
              </button>
            </div>
            <p className="text-xs font-medium text-[#1C5D4E] mb-2">
              {nextRecommendation.kicker}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium text-[#14191D] leading-tight mb-3">
              {nextRecommendation.title}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#4D5760] max-w-2xl mb-6">
              {nextRecommendation.desc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={nextRecommendation.action}
              className="min-h-[44px] px-5 py-2.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {nextRecommendation.cta}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAi(
                  `En tenant compte de mon contexte actuel (${state.profile.weeklyHours} h/semaine), quelle devrait être ma prochaine étape concrète cette semaine ?`,
                )
              }
              className="min-h-[44px] px-4 py-2.5 bg-[#F7F6F2] hover:bg-[#EFEDE7] text-[#14191D] border border-[#E2DFD7] text-sm font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4 text-[#1C5D4E]" />
              Clarifier avec l’IA
            </button>
          </div>
        </div>

        {/* Synapter Situation Snapshot */}
        <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-[#6C757D]">
                État actuel · Diagnostic Synapter
              </span>
              {latestDiag && (
                <span className="font-mono text-xs text-[#6C757D] tabular-nums">
                  {new Date(latestDiag.createdAt).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
              )}
            </div>

            {latestDiag ? (
              <>
                <h2 className="font-display text-xl font-medium text-[#14191D] mb-4 leading-snug">
                  {latestDiag.situationLabel}
                </h2>
                <div className="space-y-3.5">
                  {[
                    {
                      label: 'Énergie',
                      value: latestDiag.levels.energie,
                      color: '#9A6324',
                    },
                    {
                      label: 'Système',
                      value: latestDiag.levels.systeme,
                      color: '#244F6B',
                    },
                    {
                      label: 'Performance',
                      value: latestDiag.levels.performance,
                      color: '#1C5D4E',
                    },
                  ].map((dim) => (
                    <div key={dim.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs gap-2">
                        <span className="font-medium text-[#14191D]">{dim.label}</span>
                        <span className="text-[#6C757D]">
                          {describeLevelLabel(dim.value)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#EFEDE7] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${(dim.value / 4) * 100}%`,
                            backgroundColor: dim.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#4D5760] leading-relaxed">
                Aucun diagnostic enregistré pour le moment. Commencez par un premier état des lieux de votre situation.
              </p>
            )}
          </div>

          <div className="pt-5 mt-5 border-t border-[#E2DFD7] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="min-h-[40px] text-sm font-medium text-[#1C5D4E] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              Voir le rapport <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenDiagnostic}
              className="min-h-[40px] text-xs font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
            >
              Actualiser Synapter
            </button>
          </div>
        </div>
      </section>

      {/* Secondary Row: Priorities & Active Project */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Priorities */}
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-xl font-medium text-[#14191D]">
                Priorités en cours
              </h2>
              <p className="text-xs text-[#6C757D] mt-0.5 tabular-nums">
                {state.objectives.filter((o) => o.done).length} sur {state.objectives.length} réalisées
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('build')}
              className="min-h-[40px] text-xs font-medium text-[#1C5D4E] hover:underline cursor-pointer whitespace-nowrap"
            >
              Gérer mes objectifs
            </button>
          </div>

          <ul className="divide-y divide-[#E2DFD7]">
            {state.objectives.slice(0, 4).map((obj) => (
              <li key={obj.id} className="py-3.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onToggleObjective(obj.id)}
                  className="w-full flex items-start gap-3 text-left min-h-[44px] group cursor-pointer"
                >
                  {obj.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#1C5D4E] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#6C757D] group-hover:text-[#1C5D4E] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${
                        obj.done ? 'line-through text-[#6C757D]' : 'text-[#14191D]'
                      }`}
                    >
                      {obj.title}
                    </div>
                    <div className="text-xs text-[#6C757D] mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>{obj.horizon}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{obj.dimension}</span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Active Project + Learning Snapshot */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {activeProject && (
            <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6">
              <div className="text-xs text-[#6C757D] mb-1">
                Projet actif · {activeProject.mode}
              </div>
              <h3 className="font-display text-xl font-medium text-[#14191D] mb-2">
                {activeProject.title}
              </h3>
              <p className="text-sm text-[#4D5760] leading-relaxed mb-4">
                {activeProject.problem}
              </p>
              <div className="flex items-center justify-between text-xs text-[#6C757D] pt-3 border-t border-[#E2DFD7]">
                <span className="tabular-nums">
                  {activeProject.milestones.filter((m) => m.done).length} /{' '}
                  {activeProject.milestones.length} jalons accomplis
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('build')}
                  className="font-medium text-[#1C5D4E] hover:underline cursor-pointer"
                >
                  Continuer
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#EFEDE7] border border-[#E2DFD7] rounded-2xl p-6 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#6C757D] mb-1">100% Academy</div>
              <div className="text-base font-medium text-[#14191D] tabular-nums">
                {completedLessonsCount} leçon{completedLessonsCount > 1 ? 's' : ''} sur {totalLessonsCount} · {state.enrolledCourseIds.length} formation{state.enrolledCourseIds.length > 1 ? 's' : ''}
              </div>
              <p className="text-xs text-[#4D5760] mt-1">
                Tech, design, beauté, business, soutien & encadreurs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="min-h-[44px] px-4 py-2 bg-white border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#14191D] hover:border-[#1C5D4E] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              Apprendre
            </button>
          </div>
        </div>
      </section>

      {/* Actualité / Conseil du jour personnalisé */}
      {dailyTip && (
        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E6EFEC] text-[#1C5D4E] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-xs text-[#6C757D] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="font-medium text-[#1C5D4E]">
                  Votre conseil du jour · {state.notificationPrefs.time}
                </span>
                <span aria-hidden="true">·</span>
                <span>{dailyTip.category}</span>
              </div>
              <h2 className="font-display text-xl font-medium text-[#14191D] leading-snug">
                {dailyTip.title}
              </h2>
              <p className="text-sm text-[#4D5760] leading-relaxed max-w-3xl">
                {dailyTip.actionTip}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="min-h-[44px] px-4 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#14191D] inline-flex items-center gap-1.5 shrink-0 self-start md:self-center cursor-pointer whitespace-nowrap"
          >
            Voir mes conseils
            <ArrowRight className="w-3.5 h-3.5 text-[#1C5D4E]" />
          </button>
        </section>
      )}

      {/* Formations & vidéos recommandées selon le profil */}
      {recommendedCourses.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#1C5D4E]">
                {personaMeta ? `Recommandé · ${personaMeta.label}` : 'Recommandé pour vous'}
              </p>
              <h2 className="font-display text-2xl font-medium text-[#14191D]">
                Ressources et vidéos adaptées à votre objectif
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="text-xs font-medium text-[#1C5D4E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Tout voir <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendedCourses.map((course) => {
              const videoHref = safeExternalUrl(course.videoUrl);
              return (
                <article
                  key={course.id}
                  className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-[#6C757D]">
                      <span className="font-medium text-[#1C5D4E]">{course.domain}</span> ·{' '}
                      {course.hoursLabel} ·{' '}
                      {formatFcfa(resolvePriceFcfa(course.priceFcfa, course.priceEur))}
                    </div>
                    <h3 className="font-display text-xl font-medium text-[#14191D] leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-sm text-[#4D5760] leading-relaxed">{course.summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#E2DFD7]">
                    {videoHref && (
                      <a
                        href={videoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Voir la vidéo
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('learn')}
                      className="min-h-[40px] px-3.5 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] text-[#14191D] text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Ouvrir la formation
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Déclic ESP du jour */}
      <section className="bg-white border border-[#E2DFD7] rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 min-h-[200px] bg-[#EFEDE7]">
            <MediaImage
              src={ESP_IMAGES.declic}
              alt="Lumière matinale et carnet fermé sur une console minimaliste"
              className="w-full h-full"
              fallbackTitle="Déclic ESP"
            />
          </div>
          <div className="md:col-span-8 p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="text-xs text-[#6C757D] flex items-center gap-1.5">
                  <span className="font-medium text-[#1C5D4E]">Déclic ESP</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentDeclic.theme}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentDeclic.readTime}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeclicIdx((prev) => prev + 1);
                    setDeclicOpen(false);
                  }}
                  className="text-xs font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer whitespace-nowrap"
                >
                  Autre déclic
                </button>
              </div>
              <h2 className="font-display text-2xl font-medium text-[#14191D] mb-2 leading-snug">
                {currentDeclic.title}
              </h2>
              <p className="text-sm text-[#4D5760] leading-relaxed mb-3">
                <span className="font-medium text-[#14191D]">Idée clé :</span>{' '}
                {currentDeclic.insight}
              </p>
            </div>

            {declicOpen && (
              <div className="space-y-4 pt-4 mt-4 border-t border-[#E2DFD7] text-sm leading-relaxed text-[#4D5760]">
                <div>
                  <span className="font-medium text-[#14191D]">Situation : </span>
                  {currentDeclic.situation}
                </div>
                <div>
                  <span className="font-medium text-[#14191D]">Explication : </span>
                  {currentDeclic.explanation}
                </div>
                <div>
                  <span className="font-medium text-[#14191D]">Mécanisme : </span>
                  {currentDeclic.mechanism}
                </div>
                <div>
                  <span className="font-medium text-[#14191D]">Expérience à tester : </span>
                  {currentDeclic.experiment}
                </div>
                <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-4">
                  <label className="block text-xs font-medium text-[#14191D] mb-2">
                    Question de réflexion : {currentDeclic.reflectionQuestion}
                  </label>
                  <textarea
                    rows={2}
                    value={reflectionDraft}
                    onChange={(e) =>
                      onSaveDeclicReflection(currentDeclic.id, e.target.value)
                    }
                    placeholder="Notez une réflexion personnelle (enregistrée automatiquement)…"
                    className="w-full p-2.5 rounded-lg border border-[#E2DFD7] bg-white text-sm text-[#14191D] focus:outline-none focus:border-[#1C5D4E]"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDeclicOpen((o) => !o)}
              className="mt-4 self-start min-h-[40px] text-sm font-medium text-[#1C5D4E] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              {declicOpen ? (
                <>
                  Réduire le déclic <ChevronUp className="w-4 h-4" />
                </>
              ) : (
                <>
                  Lire la fiche complète & l’expérience <ChevronDown className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
