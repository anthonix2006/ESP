import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Compass,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { EspState, MentorProfile, SynapterDiagnostic } from '../types';
import { POSSIBILITY_TRACKS, SYNAPTER_QUESTIONS } from '../data/espData';
import {
  buildSynapterDiagnostic,
  describeLevelLabel,
} from '../services/synapterEngine';
import { formatFcfa, resolvePriceFcfa } from '../utils/currency';

interface ExplorerViewProps {
  state: EspState;
  startInQuiz?: boolean;
  onQuizStarted?: () => void;
  onSaveDiagnostic: (diag: SynapterDiagnostic) => void;
  onUpdateDiagnosticAi: (
    diagId: string,
    aiSynthesis: SynapterDiagnostic['aiSynthesis'],
  ) => void;
  onTogglePossibility: (trackId: string) => void;
  onOpenAi: (prompt?: string) => void;
  onBookTutor: (tutor: MentorProfile, diagnosticSummary?: string) => void;
}

export function ExplorerView({
  state,
  startInQuiz,
  onQuizStarted,
  onSaveDiagnostic,
  onUpdateDiagnosticAi,
  onTogglePossibility,
  onOpenAi,
  onBookTutor,
}: ExplorerViewProps) {
  const [subTab, setSubTab] = useState<'synapter' | 'possibilities'>('synapter');
  const [quizActive, setQuizActive] = useState(Boolean(startInQuiz));
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [weeklyHours, setWeeklyHours] = useState(state.profile.weeklyHours);
  const [mainConstraint, setMainConstraint] = useState(state.profile.constraints);
  const [currentAspiration, setCurrentAspiration] = useState(state.profile.currentFocus);
  const [declaredSkills, setDeclaredSkills] = useState(
    state.profile.declaredCapabilities.join(', '),
  );
  const [toDiscoverNote, setToDiscoverNote] = useState('');

  const [selectedDiagId, setSelectedDiagId] = useState<string | null>(
    state.diagnostics[0]?.id ?? null,
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (startInQuiz) {
      setSubTab('synapter');
      setQuizActive(true);
      setStepIdx(0);
      onQuizStarted?.();
    }
  }, [startInQuiz, onQuizStarted]);

  const activeDiag =
    state.diagnostics.find((d) => d.id === selectedDiagId) ?? state.diagnostics[0];
  const previousDiag =
    state.diagnostics.length > 1
      ? state.diagnostics[state.diagnostics.findIndex((d) => d.id === activeDiag?.id) + 1]
      : undefined;

  const totalSteps = SYNAPTER_QUESTIONS.length + 1; // +1 for real context step
  const isContextStep = stepIdx === SYNAPTER_QUESTIONS.length;
  const currentQ = SYNAPTER_QUESTIONS[stepIdx];

  const handleSelectOption = (questionId: string, val: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  };

  const handleCompleteQuiz = () => {
    const diag = buildSynapterDiagnostic(answers, {
      weeklyHours,
      mainConstraint,
      currentAspiration,
      declaredSkills,
      toDiscoverNote,
    });
    onSaveDiagnostic(diag);
    setSelectedDiagId(diag.id);
    setQuizActive(false);
    setAiError(null);
  };

  const handleRequestAiSynthesis = async (diag: SynapterDiagnostic) => {
    setAiLoading(true);
    setAiError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch('/api/ai/diagnostic-synthesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          diagnostic: {
            situationLabel: diag.situationLabel,
            levels: diag.levels,
            context: diag.context,
            strengths: diag.strengths,
            obstacles: diag.obstacles,
            answers: diag.answers,
          },
          profile: {
            name: state.profile.name,
            roleLabel: state.profile.roleLabel,
            aspirations: state.profile.aspirations,
            interests: state.profile.interests,
          },
        }),
      });
      const rawText = await response.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        data = {};
      }
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Service de synthèse IA temporairement indisponible. Merci de réessayer.',
        );
      }
      onUpdateDiagnosticAi(diag.id, {
        ...(data as unknown as NonNullable<SynapterDiagnostic['aiSynthesis']>),
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setAiError('La synthèse a pris trop de temps. Vérifiez votre connexion et réessayez.');
      } else {
        setAiError(err instanceof Error ? err.message : 'Erreur lors de la synthèse IA.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Se connaître · Explorer
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            Comprendre votre situation actuelle
          </h1>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('synapter')}
            className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'synapter'
                ? 'bg-white text-[#14191D] shadow-sm'
                : 'text-[#4D5760] hover:text-[#14191D]'
            }`}
          >
            Diagnostic Synapter
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('possibilities');
              setQuizActive(false);
            }}
            className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'possibilities'
                ? 'bg-white text-[#14191D] shadow-sm'
                : 'text-[#4D5760] hover:text-[#14191D]'
            }`}
          >
            Pistes & possibilités
          </button>
        </div>
      </div>

      {/* SYNAPTER TAB */}
      {subTab === 'synapter' && (
        <>
          {quizActive ? (
            <div className="max-w-3xl mx-auto bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs text-[#6C757D]">
                <span className="font-mono tabular-nums">
                  Étape {stepIdx + 1} sur {totalSteps}
                </span>
                <span>
                  {isContextStep
                    ? 'Contexte & contraintes'
                    : `Dimension : ${
                        currentQ.dimension === 'energie'
                          ? 'Énergie'
                          : currentQ.dimension === 'systeme'
                            ? 'Système'
                            : 'Performance'
                      }`}
                </span>
              </div>

              <div className="h-1 bg-[#EFEDE7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1C5D4E] transition-all"
                  style={{ width: `${((stepIdx + 1) / totalSteps) * 100}%` }}
                />
              </div>

              {!isContextStep && currentQ ? (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#14191D] leading-snug mb-2">
                      {currentQ.prompt}
                    </h2>
                    <p className="text-sm text-[#6C757D]">{currentQ.helper}</p>
                  </div>

                  <div className="space-y-3">
                    {currentQ.options.map((opt) => {
                      const selected = answers[currentQ.id] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectOption(currentQ.id, opt.value)}
                          className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer min-h-[56px] ${
                            selected
                              ? 'border-[#1C5D4E] bg-[#E6EFEC]/50'
                              : 'border-[#E2DFD7] bg-[#F7F6F2]/60 hover:border-[#14191D]/30'
                          }`}
                        >
                          <div className="text-sm font-semibold text-[#14191D]">
                            {opt.label}
                          </div>
                          <div className="text-xs text-[#4D5760] mt-0.5">{opt.detail}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#14191D] mb-2">
                      Relions ce diagnostic à votre réalité
                    </h2>
                    <p className="text-sm text-[#4D5760]">
                      Les recommandations doivent respecter votre temps, vos ressources et ce que vous souhaitez vraiment explorer.
                    </p>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <label className="font-medium text-[#14191D]">
                        Temps disponible réaliste par semaine
                      </label>
                      <span className="font-mono text-[#1C5D4E] tabular-nums">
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
                    <label className="block text-sm font-medium text-[#14191D] mb-1">
                      Principale contrainte actuelle
                    </label>
                    <input
                      type="text"
                      value={mainConstraint}
                      onChange={(e) => setMainConstraint(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm"
                      placeholder="Ex : Charge de cours, travail, fatigue…"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#14191D] mb-1">
                      Aspiration ou objectif du moment
                    </label>
                    <input
                      type="text"
                      value={currentAspiration}
                      onChange={(e) => setCurrentAspiration(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm"
                      placeholder="Ce que vous souhaitez clarifier ou bâtir"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#14191D] mb-1">
                      Capacités que vous vous reconnaissez (séparées par des virgules)
                    </label>
                    <input
                      type="text"
                      value={declaredSkills}
                      onChange={(e) => setDeclaredSkills(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#14191D] mb-1">
                      Une question ou piste qui mérite d’être explorée
                    </label>
                    <textarea
                      rows={2}
                      value={toDiscoverNote}
                      onChange={(e) => setToDiscoverNote(e.target.value)}
                      className="w-full p-3 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] text-sm"
                      placeholder="Optionnel"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-[#E2DFD7] gap-3">
                <button
                  type="button"
                  onClick={() => (stepIdx === 0 ? setQuizActive(false) : setStepIdx(stepIdx - 1))}
                  className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#4D5760] hover:text-[#14191D] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {stepIdx === 0 ? 'Annuler' : 'Précédent'}
                </button>

                {!isContextStep ? (
                  <button
                    type="button"
                    disabled={!answers[currentQ.id]}
                    onClick={() => setStepIdx(stepIdx + 1)}
                    className="min-h-[44px] px-5 py-2.5 bg-[#14191D] text-white text-sm font-medium rounded-lg flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                  >
                    Suivant <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCompleteQuiz}
                    className="min-h-[44px] px-5 py-2.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    Générer mon rapport Synapter
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* History Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {state.diagnostics.map((d, i) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDiagId(d.id);
                        setAiError(null);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                        activeDiag?.id === d.id
                          ? 'bg-[#14191D] text-white border-[#14191D]'
                          : 'bg-white text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
                      }`}
                    >
                      {i === 0 ? 'Dernier · ' : ''}
                      <span className="font-mono tabular-nums">
                        {new Date(d.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuizActive(true);
                    setStepIdx(0);
                    setAnswers({});
                  }}
                  className="min-h-[44px] px-5 py-2.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  Nouveau diagnostic
                </button>
              </div>

              {activeDiag && (
                <div className="space-y-8">
                  {/* Synthesis & Dimensions */}
                  <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      <div className="lg:col-span-7 space-y-3">
                        <div className="text-xs text-[#6C757D]">
                          Photographie évolutive · {new Date(activeDiag.createdAt).toLocaleDateString('fr-FR')}
                        </div>
                        <h2 className="font-display text-2xl md:text-3xl font-medium text-[#14191D] leading-snug">
                          {activeDiag.situationLabel}
                        </h2>
                        <p className="text-[15px] leading-relaxed text-[#4D5760]">
                          {activeDiag.synthesis}
                        </p>
                      </div>

                      <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-[#E2DFD7] lg:pl-8 flex flex-col justify-center">
                        {[
                          {
                            key: 'energie' as const,
                            label: 'Énergie',
                            color: '#9A6324',
                          },
                          {
                            key: 'systeme' as const,
                            label: 'Système',
                            color: '#244F6B',
                          },
                          {
                            key: 'performance' as const,
                            label: 'Performance',
                            color: '#1C5D4E',
                          },
                        ].map((dim) => {
                          const val = activeDiag.levels[dim.key];
                          const prevVal = previousDiag?.levels[dim.key];
                          const delta =
                            prevVal !== undefined ? Number((val - prevVal).toFixed(1)) : null;
                          return (
                            <div key={dim.key}>
                              <div className="flex items-baseline justify-between text-xs mb-1">
                                <span className="font-semibold text-[#14191D]">{dim.label}</span>
                                <span className="text-[#6C757D]">
                                  {describeLevelLabel(val)}
                                  {delta !== null && delta !== 0 && (
                                    <span className="font-mono ml-2 text-[#1C5D4E] tabular-nums">
                                      ({delta > 0 ? '+' : ''}
                                      {delta})
                                    </span>
                                  )}
                                </span>
                              </div>
                              <div className="h-2 bg-[#EFEDE7] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${(val / 4) * 100}%`,
                                    backgroundColor: dim.color,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                        <p className="text-xs text-[#6C757D] pt-1">
                          Ces repères situent un moment précis et ne mesurent jamais la valeur d’une personne.
                        </p>
                      </div>
                    </div>

                    {/* AI Synthesis Action */}
                    <div className="pt-6 border-t border-[#E2DFD7]">
                      {activeDiag.aiSynthesis ? (
                        <div className="bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#1C5D4E]">
                              Lecture approfondie par l’accompagnateur IA
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRequestAiSynthesis(activeDiag)}
                              disabled={aiLoading}
                              className="text-xs text-[#4D5760] hover:text-[#14191D] cursor-pointer"
                            >
                              Actualiser
                            </button>
                          </div>
                          <p className="text-sm leading-relaxed text-[#14191D]">
                            {activeDiag.aiSynthesis.synthesis}
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#4D5760]">
                            <div>
                              <div className="font-semibold text-[#14191D] mb-1">
                                Points d’appui repérés
                              </div>
                              <ul className="list-disc pl-4 space-y-1">
                                {activeDiag.aiSynthesis.leveragePoints.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="font-semibold text-[#14191D] mb-1">
                                À explorer davantage
                              </div>
                              <ul className="list-disc pl-4 space-y-1">
                                {activeDiag.aiSynthesis.toExplore.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <p className="text-xs text-[#6C757D] italic">
                            Limite de l’analyse : {activeDiag.aiSynthesis.epistemicNote}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-sm text-[#4D5760]">
                            Souhaitez-vous une lecture nuancée générée par l’accompagnateur IA en distinguant faits déclarés et hypothèses ?
                          </p>
                          <button
                            type="button"
                            onClick={() => handleRequestAiSynthesis(activeDiag)}
                            disabled={aiLoading}
                            className="min-h-[44px] px-4 py-2 bg-white border border-[#E2DFD7] hover:border-[#1C5D4E] text-sm font-medium text-[#14191D] rounded-lg flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {aiLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin text-[#1C5D4E]" />
                                Analyse…
                              </>
                            ) : (
                              <>
                                <Compass className="w-4 h-4 text-[#1C5D4E]" />
                                Approfondir avec l’IA
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {aiError && (
                        <div className="mt-3 p-3.5 bg-[#FDF4F3] border border-[#E7C6C1] rounded-lg text-xs text-[#7D2E24] flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{aiError}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Detailed Structured Report Grid (10 elements from spec) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-lg font-medium text-[#14191D]">
                        Points d’appui & capacités déclarées
                      </h3>
                      <ul className="space-y-2 text-sm text-[#4D5760] list-disc pl-4">
                        {activeDiag.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                      {activeDiag.declaredCapabilities.length > 0 && (
                        <div className="pt-3 border-t border-[#E2DFD7]">
                          <div className="text-xs text-[#6C757D] mb-1">
                            Capacités déclarées
                          </div>
                          <p className="text-sm text-[#14191D]">
                            {activeDiag.declaredCapabilities.join(' · ')}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-lg font-medium text-[#14191D]">
                        Obstacles potentiels & points à explorer
                      </h3>
                      <ul className="space-y-2 text-sm text-[#4D5760] list-disc pl-4">
                        {activeDiag.obstacles.map((o, i) => (
                          <li key={i}>{o}</li>
                        ))}
                      </ul>
                      <div className="pt-3 border-t border-[#E2DFD7]">
                        <div className="text-xs text-[#6C757D] mb-1">
                          À clarifier avec le temps
                        </div>
                        <ul className="space-y-1.5 text-sm text-[#4D5760] list-disc pl-4">
                          {activeDiag.needsExploration.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Justified Recommendations & Evolution Indicators */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-xl font-medium text-[#14191D]">
                        Plan d’action & recommandations justifiées
                      </h3>
                      <div className="divide-y divide-[#E2DFD7]">
                        {activeDiag.recommendations.map((rec, i) => (
                          <div key={i} className="py-4 first:pt-0 last:pb-0">
                            <div className="text-xs text-[#1C5D4E] capitalize mb-1">
                              Axe {rec.dimension}
                            </div>
                            <h4 className="text-base font-medium text-[#14191D] mb-1">
                              {rec.title}
                            </h4>
                            <p className="text-sm text-[#4D5760] mb-1.5">{rec.why}</p>
                            <p className="text-xs text-[#14191D]">
                              <span className="font-medium">Action :</span> {rec.action}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-[#EFEDE7] border border-[#E2DFD7] rounded-2xl p-6 space-y-4">
                      <h3 className="font-display text-lg font-medium text-[#14191D]">
                        Indicateurs pour suivre l’évolution
                      </h3>
                      <ul className="space-y-2.5 text-sm text-[#4D5760] list-disc pl-4">
                        {activeDiag.indicators.map((ind, i) => (
                          <li key={i}>{ind}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAi(
                            `Aide-moi à discuter de mon diagnostic Synapter (${activeDiag.situationLabel}) et à vérifier mes hypothèses.`,
                          )
                        }
                        className="w-full min-h-[44px] mt-2 px-4 py-2.5 bg-white border border-[#E2DFD7] rounded-lg text-sm font-medium text-[#14191D] hover:border-[#1C5D4E] transition-colors cursor-pointer"
                      >
                        Discuter de ce rapport
                      </button>
                    </div>
                  </div>

                  {/* Post-diagnostic Tutor Booking CTA */}
                  <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8 space-y-5">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#1C5D4E] mb-1">
                          Accompagnement humain optionnel
                        </p>
                        <h3 className="font-display text-2xl font-medium text-[#14191D]">
                          Réserver une séance avec un tuteur après votre diagnostic
                        </h3>
                        <p className="text-sm text-[#4D5760] mt-1 max-w-2xl">
                          Si vous souhaitez être guidé pour transformer ces recommandations en plan concret, choisissez un encadreur ci-dessous. Votre synthèse Synapter sera jointe si vous le souhaitez.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {state.mentors.slice(0, 2).map((tutor) => (
                        <div
                          key={tutor.id}
                          className="p-5 bg-[#F7F6F2] border border-[#E2DFD7] rounded-xl flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <div>
                                <h4 className="text-base font-medium text-[#14191D]">
                                  {tutor.name}
                                </h4>
                                <p className="text-xs text-[#6C757D]">{tutor.role}</p>
                              </div>
                              <span className="font-mono text-xs font-medium text-[#1C5D4E] tabular-nums shrink-0">
                                {tutor.discoveryFree
                                  ? '1re séance offerte'
                                  : formatFcfa(
                                      resolvePriceFcfa(tutor.sessionRateFcfa, tutor.sessionRateEur),
                                      { perHour: true },
                                    )}
                              </span>
                            </div>
                            <p className="text-xs text-[#4D5760] leading-relaxed mt-2">
                              {tutor.approach}
                            </p>
                            <p className="text-xs text-[#6C757D] mt-2">
                              Prochain créneau : {tutor.nextSlots[0] ?? tutor.availability}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onBookTutor(
                                tutor,
                                `${activeDiag.situationLabel} — ${activeDiag.priorities[0] ?? 'Clarifier mes priorités.'}`,
                              )
                            }
                            className="min-h-[44px] w-full px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                          >
                            Réserver une place
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* POSSIBILITIES TAB */}
      {subTab === 'possibilities' && (
        <div className="space-y-6">
          <p className="text-[15px] text-[#4D5760] max-w-3xl leading-relaxed">
            Révéler les possibilités, éclairer les choix et respecter les aspirations individuelles. Explorez plusieurs horizons sans obligation de choisir une voie entrepreneuriale.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {POSSIBILITY_TRACKS.map((track) => {
              const saved = state.selectedPossibilityIds.includes(track.id);
              return (
                <article
                  key={track.id}
                  className="bg-white border border-[#E2DFD7] rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-[#6C757D] mb-1">{track.domain}</div>
                        <h2 className="font-display text-2xl font-medium text-[#14191D] leading-snug">
                          {track.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePossibility(track.id)}
                        className={`min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                          saved
                            ? 'bg-[#E6EFEC] border-[#1C5D4E]/30 text-[#1C5D4E]'
                            : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#4D5760] hover:text-[#14191D]'
                        }`}
                        aria-label={saved ? 'Retirer des pistes suivies' : 'Explorer cette piste'}
                      >
                        {saved ? (
                          <BookmarkCheck className="w-5 h-5" />
                        ) : (
                          <Bookmark className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <p className="text-sm text-[#4D5760] leading-relaxed">{track.summary}</p>

                    <div className="text-xs text-[#6C757D]">
                      Aptitudes sollicitées :{' '}
                      <span className="text-[#14191D]">{track.coreAptitudes.join(' · ')}</span>
                    </div>

                    <div className="divide-y divide-[#E2DFD7] border-t border-[#E2DFD7]">
                      {track.paths.map((p) => (
                        <div key={p.name} className="py-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-[#14191D]">{p.name}</span>
                            <span className="text-xs text-[#6C757D] shrink-0">{p.nature}</span>
                          </div>
                          <p className="text-xs text-[#4D5760] mt-0.5 leading-relaxed">
                            {p.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-[#1C5D4E] pt-3 border-t border-[#E2DFD7] leading-relaxed">
                    {track.note}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
