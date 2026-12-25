import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
} from 'lucide-react';
import { CourseModule, EspPillar, EspState } from '../types';
import { COURSE_MODULES } from '../data/espData';

interface LearnViewProps {
  state: EspState;
  onToggleLesson: (lessonId: string) => void;
  onToggleExercise: (exerciseId: string) => void;
  onMarkCheckPassed: (moduleId: string) => void;
  onSaveNote: (moduleId: string, text: string) => void;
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
  onOpenAi,
}: LearnViewProps) {
  const [filter, setFilter] = useState<'all' | EspPillar>('all');
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const visibleModules =
    filter === 'all'
      ? COURSE_MODULES
      : COURSE_MODULES.filter((m) => m.pillar === filter);

  const activeModule: CourseModule | undefined = COURSE_MODULES.find(
    (m) => m.id === selectedModuleId,
  );

  if (activeModule) {
    const exerciseDone = state.learning.completedExercises.includes(
      activeModule.exercise.id,
    );
    const checkPassed = state.learning.passedChecks.includes(activeModule.id);
    const noteText = state.learning.personalNotes[activeModule.id] ?? '';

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
          <ArrowLeft className="w-4 h-4" /> Retour au catalogue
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
            Expliquer ou approfondir avec le tuteur IA
          </button>
        </div>

        {/* Lessons */}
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

        {/* Exercise & Notes */}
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

        {/* Verification question */}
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

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Se développer · Apprendre (100% Academy)
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            Comprendre quoi apprendre, pourquoi et comment
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg overflow-x-auto no-scrollbar max-w-full">
          {[
            { id: 'all' as const, label: 'Tous' },
            { id: 'apprendre' as const, label: 'Apprendre' },
            { id: 'faire' as const, label: 'Faire' },
            { id: 'creer' as const, label: 'Créer' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-[#14191D] shadow-sm'
                  : 'text-[#4D5760] hover:text-[#14191D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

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
    </div>
  );
}
