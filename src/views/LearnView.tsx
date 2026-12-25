import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  Play,
  FileText,
  Lock,
  Calendar,
  UserPlus,
} from 'lucide-react';
import { CourseModule, EspPillar, EspState, MentorProfile, VideoPack } from '../types';
import { COURSE_MODULES, ESP_IMAGES, VIDEO_PACKS } from '../data/espData';
import { MediaImage } from '../components/MediaImage';

interface LearnViewProps {
  state: EspState;
  onToggleLesson: (lessonId: string) => void;
  onToggleExercise: (exerciseId: string) => void;
  onMarkCheckPassed: (moduleId: string) => void;
  onSaveNote: (moduleId: string, text: string) => void;
  onUnlockPack: (packId: string) => void;
  onToggleChapter: (chapterId: string) => void;
  onBookTutor: (tutor: MentorProfile, diagnosticSummary?: string, defaultNote?: string) => void;
  onOpenTutorStudio: () => void;
  onOpenAi: (prompt?: string) => void;
}

const PILLAR_LABELS: Record<EspPillar, string> = {
  apprendre: 'Apprendre à apprendre',
  faire: 'Apprendre à faire',
  creer: 'Apprendre à créer',
};

export function LearnView({
  state,
  onToggleLesson,
  onToggleExercise,
  onMarkCheckPassed,
  onSaveNote,
  onUnlockPack,
  onToggleChapter,
  onBookTutor,
  onOpenTutorStudio,
  onOpenAi,
}: LearnViewProps) {
  const [sectionTab, setSectionTab] = useState<'courses' | 'packs' | 'tutors'>('packs');
  const [filter, setFilter] = useState<'all' | EspPillar>('all');
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const visibleModules =
    filter === 'all'
      ? COURSE_MODULES
      : COURSE_MODULES.filter((m) => m.pillar === filter);

  const visiblePacks =
    filter === 'all'
      ? VIDEO_PACKS
      : VIDEO_PACKS.filter((p) => p.pillar === filter);

  const activeModule: CourseModule | undefined = COURSE_MODULES.find(
    (m) => m.id === selectedModuleId,
  );
  const activePack: VideoPack | undefined = VIDEO_PACKS.find(
    (p) => p.id === selectedPackId,
  );

  // Module detail view
  if (activeModule) {
    const exerciseDone = state.learning.completedExercises.includes(
      activeModule.exercise.id,
    );
    const checkPassed = state.learning.passedChecks.includes(activeModule.id);
    const noteText = state.learning.personalNotes[activeModule.id] ?? '';
    const relatedTutor = state.mentors[0];

    const handleAnswer = (idx: number) => {
      setSelectedAnswer(idx);
      if (idx === activeModule.checkQuestion.correctIndex && !checkPassed) {
        onMarkCheckPassed(activeModule.id);
      }
    };

    return (
      <div className="max-w-4xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
        <button
          type="button"
          onClick={() => {
            setSelectedModuleId(null);
            setSelectedAnswer(null);
          }}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux formations
        </button>

        <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 space-y-5">
          <div className="text-xs text-[#6C757D] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-[#1C5D4E]">
              {PILLAR_LABELS[activeModule.pillar]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeModule.domain}</span>
            <span aria-hidden="true">·</span>
            <span>{activeModule.level}</span>
            <span aria-hidden="true">·</span>
            <span>{activeModule.durationLabel}</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-medium text-[#14191D]">
            {activeModule.title}
          </h1>
          <p className="text-[15px] text-[#4D5760] leading-relaxed">
            {activeModule.objective}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-5 border-t border-[#E2DFD7] text-sm">
            <div>
              <div className="font-medium text-[#14191D] mb-1">
                Pourquoi apprendre ceci ?
              </div>
              <p className="text-[#4D5760] leading-relaxed">{activeModule.whyLearn}</p>
            </div>
            <div>
              <div className="font-medium text-[#14191D] mb-1">
                Comment le mobiliser ?
              </div>
              <p className="text-[#4D5760] leading-relaxed">
                {activeModule.howToMobilize}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                onOpenAi(
                  `Aide-moi à appliquer le module « ${activeModule.title} » à ma situation actuelle.`,
                )
              }
              className="min-h-[44px] px-4 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] rounded-lg text-sm font-medium text-[#14191D] inline-flex items-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#1C5D4E]" />
              Approfondir avec l’IA
            </button>
            {relatedTutor && (
              <button
                type="button"
                onClick={() =>
                  onBookTutor(
                    relatedTutor,
                    undefined,
                    `Accompagnement souhaité sur le module : ${activeModule.title}`,
                  )
                }
                className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                Réserver un encadreur
              </button>
            )}
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-[#14191D]">
            Contenus structurés
          </h2>
          {activeModule.lessons.map((lesson, idx) => {
            const done = state.learning.completedLessons.includes(lesson.id);
            return (
              <article
                key={lesson.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#6C757D] font-mono tabular-nums mb-1">
                      Leçon 0{idx + 1} · {lesson.duration}
                    </div>
                    <h3 className="text-lg font-medium text-[#14191D]">
                      {lesson.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleLesson(lesson.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium border flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                      done
                        ? 'bg-[#E6EFEC] border-[#1C5D4E]/30 text-[#1C5D4E]'
                        : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#4D5760] hover:text-[#14191D]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                    {done ? 'Explorée' : 'Marquer'}
                  </button>
                </div>
                <p className="text-[15px] text-[#4D5760] leading-relaxed">
                  {lesson.content}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E2DFD7] text-xs text-[#4D5760]">
                  <div>
                    <span className="font-semibold text-[#14191D]">Intérêt : </span>
                    {lesson.whyItMatters}
                  </div>
                  <div>
                    <span className="font-semibold text-[#14191D]">Application : </span>
                    {lesson.howToApply}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-medium text-[#14191D]">
              Exercice pratique
            </h3>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              {activeModule.exercise.prompt}
            </p>
            <div className="text-xs text-[#6C757D]">
              Livrable attendu : {activeModule.exercise.deliverable}
            </div>
            <button
              type="button"
              onClick={() => onToggleExercise(activeModule.exercise.id)}
              className={`min-h-[44px] w-full rounded-lg border text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                exerciseDone
                  ? 'bg-[#1C5D4E] text-white border-[#1C5D4E]'
                  : 'bg-[#F7F6F2] text-[#14191D] border-[#E2DFD7] hover:border-[#1C5D4E]'
              }`}
            >
              {exerciseDone ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Exercice réalisé
                </>
              ) : (
                <>Marquer l’exercice comme réalisé</>
              )}
            </button>
          </div>

          <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-xl font-medium text-[#14191D]">
              Notes personnelles
            </h3>
            <textarea
              rows={5}
              value={noteText}
              onChange={(e) => onSaveNote(activeModule.id, e.target.value)}
              placeholder="Notez vos reformulations, questions ouvertes ou idées d’application…"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm text-[#14191D] focus:outline-none focus:border-[#1C5D4E]"
            />
          </div>
        </section>

        <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-medium text-[#14191D]">
              Vérifier sa compréhension
            </h3>
            {checkPassed && (
              <span className="text-xs font-medium text-[#1C5D4E]">Validé</span>
            )}
          </div>
          <p className="text-sm font-medium text-[#14191D]">
            {activeModule.checkQuestion.prompt}
          </p>
          <div className="space-y-2.5">
            {activeModule.checkQuestion.options.map((opt, idx) => {
              const isPicked = selectedAnswer === idx;
              const isRight = idx === activeModule.checkQuestion.correctIndex;
              let style =
                'bg-[#F7F6F2] border-[#E2DFD7] text-[#14191D] hover:border-[#14191D]/30';
              if (isPicked && isRight) {
                style = 'bg-[#E6EFEC] border-[#1C5D4E] text-[#14191D]';
              } else if (isPicked && !isRight) {
                style = 'bg-[#FDF4F3] border-[#C97B70] text-[#7D2E24]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className={`w-full text-left min-h-[44px] px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${style}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selectedAnswer !== null && (
            <p className="text-sm text-[#4D5760] pt-2 border-t border-[#E2DFD7]">
              {activeModule.checkQuestion.explanation}
            </p>
          )}
        </section>
      </div>
    );
  }

  // Video Pack detail viewer
  if (activePack) {
    const unlocked = state.unlockedPackIds.includes(activePack.id);
    const instructorTutor =
      state.mentors.find((m) => m.name === activePack.instructor) ?? state.mentors[0];
    const currentChapter =
      activePack.chapters.find((c) => c.id === activeChapterId) ??
      activePack.chapters[0];
    const watchedCount = activePack.chapters.filter((c) =>
      state.watchedChapterIds.includes(c.id),
    ).length;

    return (
      <div className="max-w-6xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
        <button
          type="button"
          onClick={() => {
            setSelectedPackId(null);
            setActiveChapterId(null);
          }}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Retour aux packs vidéo
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Video Stage */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E2DFD7] bg-[#14191D]">
              <MediaImage
                src={ESP_IMAGES[activePack.imageKey]}
                alt={activePack.title}
                className="w-full h-full opacity-70"
                fallbackTitle={activePack.title}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14191D]/90 via-[#14191D]/30 to-transparent flex flex-col justify-between p-6 text-white">
                <div className="flex items-center justify-between text-xs text-white/85">
                  <span>{activePack.level} · {activePack.totalDuration}</span>
                  <span>{activePack.videosCount} séances</span>
                </div>
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs text-white/85">
                    {unlocked ? (
                      <Play className="w-4 h-4 fill-white" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                    <span>
                      {unlocked
                        ? `Chapitre actif · ${currentChapter.format} (${currentChapter.duration})`
                        : 'Aperçu du pack vidéo'}
                    </span>
                  </div>
                  <h1 className="font-display text-2xl md:text-3xl font-medium leading-snug">
                    {unlocked ? currentChapter.title : activePack.title}
                  </h1>
                  <p className="text-sm text-white/80 max-w-xl">
                    {unlocked ? currentChapter.summary : activePack.summary}
                  </p>
                </div>
              </div>
            </div>

            {unlocked && (
              <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#6C757D]">Progression du pack</div>
                  <div className="text-base font-medium text-[#14191D] tabular-nums">
                    {watchedCount} sur {activePack.chapters.length} chapitres consultés
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleChapter(currentChapter.id)}
                  className={`min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    state.watchedChapterIds.includes(currentChapter.id)
                      ? 'bg-[#E6EFEC] border-[#1C5D4E]/30 text-[#1C5D4E]'
                      : 'bg-[#1C5D4E] border-[#1C5D4E] text-white hover:bg-[#15483C]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {state.watchedChapterIds.includes(currentChapter.id)
                    ? 'Chapitre terminé'
                    : 'Marquer comme vu'}
                </button>
              </div>
            )}

            <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-medium text-[#14191D]">
                Ce que vous saurez faire
              </h2>
              <ul className="space-y-2 text-sm text-[#4D5760] list-disc pl-4">
                {activePack.outcomes.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <div className="pt-4 border-t border-[#E2DFD7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#6C757D]">
                  Encadré par{' '}
                  <span className="font-medium text-[#14191D]">{activePack.instructor}</span> ·{' '}
                  {activePack.instructorRole}
                </div>
                {instructorTutor && (
                  <button
                    type="button"
                    onClick={() =>
                      onBookTutor(
                        instructorTutor,
                        undefined,
                        `Question ou accompagnement sur le pack : ${activePack.title}`,
                      )
                    }
                    className="min-h-[40px] px-4 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] rounded-lg text-xs font-medium text-[#14191D] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#1C5D4E]" />
                    Réserver avec {activePack.instructor.split(' ')[0]}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Deck: Unlock & Chapter List */}
          <div className="lg:col-span-5 space-y-5">
            {!unlocked && (
              <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#6C757D]">Accès complet au pack</div>
                    <div className="font-mono text-3xl font-medium text-[#14191D] tabular-nums mt-0.5">
                      {activePack.priceEur} €
                    </div>
                  </div>
                  {activePack.includesTutorSession && (
                    <span className="text-xs font-medium text-[#1C5D4E]">
                      1 échange offert inclus
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onUnlockPack(activePack.id)}
                  className="w-full min-h-[46px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Débloquer ce pack vidéo
                </button>
                <p className="text-xs text-[#6C757D] leading-relaxed">
                  Déblocage immédiat dans cet espace de démonstration (le paiement en ligne sécurisé sera branché en production).
                </p>
              </div>
            )}

            <div className="bg-white border border-[#E2DFD7] rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2DFD7] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#14191D]">
                  Programme du pack
                </h3>
                <span className="text-xs text-[#6C757D] tabular-nums">
                  {activePack.chapters.length} chapitres
                </span>
              </div>
              <div className="divide-y divide-[#E2DFD7]">
                {activePack.chapters.map((ch, idx) => {
                  const isWatched = state.watchedChapterIds.includes(ch.id);
                  const isCurrent = currentChapter.id === ch.id && unlocked;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={!unlocked && idx > 0}
                      onClick={() => setActiveChapterId(ch.id)}
                      className={`w-full text-left px-5 py-4 flex items-start gap-3 transition-colors ${
                        isCurrent ? 'bg-[#E6EFEC]/50' : 'hover:bg-[#F7F6F2]'
                      } ${!unlocked && idx > 0 ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <span className="mt-0.5 text-[#1C5D4E] shrink-0">
                        {isWatched ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : !unlocked && idx > 0 ? (
                          <Lock className="w-4 h-4 text-[#6C757D]" />
                        ) : ch.format === 'Fiche PDF' ? (
                          <FileText className="w-4 h-4 text-[#4D5760]" />
                        ) : (
                          <Play className="w-4 h-4 text-[#4D5760]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[#14191D] leading-snug">
                          {ch.title}
                        </div>
                        <div className="text-xs text-[#6C757D] mt-0.5">
                          {ch.format} · {ch.duration}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      {/* Header & Section Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Se développer · Apprendre (100% Academy)
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            Formations en ligne, packs vidéo & encadreurs
          </h1>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg self-start lg:self-auto overflow-x-auto no-scrollbar max-w-full">
          {[
            { id: 'packs' as const, label: 'Packs vidéo' },
            { id: 'courses' as const, label: 'Parcours guidés' },
            { id: 'tutors' as const, label: 'Encadreurs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionTab === tab.id
                  ? 'bg-white text-[#14191D] shadow-sm'
                  : 'text-[#4D5760] hover:text-[#14191D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pillar filter row for Packs & Courses */}
      {sectionTab !== 'tutors' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all' as const, label: 'Tous les piliers' },
            { id: 'apprendre' as const, label: 'Apprendre à apprendre' },
            { id: 'faire' as const, label: 'Apprendre à faire' },
            { id: 'creer' as const, label: 'Apprendre à créer' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#14191D] text-white border-[#14191D]'
                  : 'bg-white text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* PACKS VIDÉO */}
      {sectionTab === 'packs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visiblePacks.map((pack) => {
            const unlocked = state.unlockedPackIds.includes(pack.id);
            return (
              <article
                key={pack.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/9] bg-[#EFEDE7] overflow-hidden">
                  <MediaImage
                    src={ESP_IMAGES[pack.imageKey]}
                    alt={pack.title}
                    className="w-full h-full"
                    fallbackTitle={pack.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14191D]/70 via-transparent to-transparent flex items-end justify-between p-4 text-white text-xs">
                    <span>
                      {pack.videosCount} vidéos · {pack.totalDuration}
                    </span>
                    <span className="font-mono font-medium tabular-nums">
                      {unlocked ? 'Accès actif' : `${pack.priceEur} €`}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#6C757D]">
                      <span className="text-[#1C5D4E] font-medium">
                        {PILLAR_LABELS[pack.pillar]}
                      </span>{' '}
                      · {pack.level} · {pack.instructor}
                    </div>
                    <h2 className="font-display text-2xl font-medium text-[#14191D] leading-snug">
                      {pack.title}
                    </h2>
                    <p className="text-sm text-[#4D5760] leading-relaxed">
                      {pack.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#6C757D]">
                      {pack.includesTutorSession
                        ? 'Inclut 1 séance découverte encadreur'
                        : 'Accès autonome complet'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedPackId(pack.id)}
                      className={`min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        unlocked
                          ? 'bg-[#1C5D4E] text-white hover:bg-[#15483C]'
                          : 'bg-[#14191D] text-white hover:bg-[#262e34]'
                      }`}
                    >
                      {unlocked ? 'Regarder' : 'Voir le pack'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PARCOURS GUIDÉS (MODULES) */}
      {sectionTab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleModules.map((mod) => {
            const doneLessons = mod.lessons.filter((l) =>
              state.learning.completedLessons.includes(l.id),
            ).length;
            const pct = Math.round((doneLessons / mod.lessons.length) * 100);
            return (
              <article
                key={mod.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="text-xs text-[#6C757D] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="text-[#1C5D4E] font-medium">
                      {PILLAR_LABELS[mod.pillar]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{mod.durationLabel}</span>
                  </div>
                  <h2 className="font-display text-xl font-medium text-[#14191D] leading-snug">
                    {mod.title}
                  </h2>
                  <p className="text-sm text-[#4D5760] leading-relaxed">
                    {mod.objective}
                  </p>
                  <div className="text-xs text-[#6C757D] pt-1">
                    Compétences : {mod.skills.join(' · ')}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E2DFD7]">
                  <div className="flex items-center justify-between text-xs text-[#6C757D] tabular-nums">
                    <span>
                      {doneLessons}/{mod.lessons.length} leçon
                      {mod.lessons.length > 1 ? 's' : ''}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1 bg-[#EFEDE7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1C5D4E] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedModuleId(mod.id)}
                    className="min-h-[44px] w-full flex items-center justify-between px-4 py-2 bg-[#F7F6F2] hover:bg-[#EFEDE7] border border-[#E2DFD7] rounded-lg text-sm font-medium text-[#14191D] cursor-pointer transition-colors"
                  >
                    <span>{doneLessons > 0 ? 'Continuer' : 'Ouvrir le module'}</span>
                    <ArrowRight className="w-4 h-4 text-[#1C5D4E]" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ENCADREURS */}
      {sectionTab === 'tutors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#EFEDE7] border border-[#E2DFD7] rounded-2xl p-5">
            <div>
              <h2 className="text-base font-medium text-[#14191D]">
                Vous accompagnez ou enseignez un savoir-faire ?
              </h2>
              <p className="text-xs text-[#4D5760] mt-0.5">
                Créez votre profil encadreur, fixez votre tarif horaire et gérez vos séances (85 % de revenu net pour le tuteur).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTutorStudio}
              className="min-h-[44px] px-4 py-2 bg-[#14191D] text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              {state.tutorAccount?.enabled ? 'Mon espace tuteur' : 'Devenir encadreur'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {state.mentors.map((tutor) => (
              <article
                key={tutor.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-medium text-[#14191D]">
                        {tutor.name}
                      </h3>
                      <div className="text-xs text-[#6C757D] mt-0.5">
                        {tutor.role} · {tutor.experienceYears} ans d’expérience
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-base font-medium text-[#14191D] tabular-nums">
                        {tutor.sessionRateEur} € / h
                      </div>
                      {tutor.discoveryFree && (
                        <div className="text-[11px] font-medium text-[#1C5D4E]">
                          Découverte offerte
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-[#4D5760] leading-relaxed">
                    {tutor.approach}
                  </p>
                  <div className="text-xs text-[#6C757D]">
                    Domaines :{' '}
                    <span className="text-[#14191D]">{tutor.focusAreas.join(' · ')}</span>
                  </div>
                  <div className="text-xs text-[#6C757D]">
                    Prochains créneaux : {tutor.nextSlots.join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBookTutor(tutor)}
                  className="min-h-[44px] w-full px-4 py-2.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  Réserver une séance
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
