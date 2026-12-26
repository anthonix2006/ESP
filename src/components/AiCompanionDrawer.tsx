import { useState, useRef, useEffect } from 'react';
import { X, Send, ArrowUpRight, AlertCircle, Loader2, Compass } from 'lucide-react';
import { AiChatMessage, AppRoute, EspState } from '../types';

interface AiCompanionDrawerProps {
  open: boolean;
  onClose: () => void;
  route: AppRoute;
  state: EspState;
  initialPrompt?: string;
}

const SECTION_LABELS: Record<AppRoute, string> = {
  landing: 'Découverte',
  home: 'Accueil',
  explorer: 'Explorer & Synapter',
  learn: 'Apprendre (100% Academy)',
  build: 'Construire & Portfolio',
  community: 'Communauté & Mentorat',
  news: 'Actualités & conseils du matin',
  profile: 'Profil',
  admin: 'Administration',
};

const QUICK_PROMPTS: Record<AppRoute, string[]> = {
  landing: ['Explique-moi le modèle ESP simplement', 'Par où commencer selon ma situation ?'],
  home: ['Quelle est ma prochaine étape la plus utile ?', 'Aide-moi à alléger ma semaine'],
  explorer: ['Aide-moi à interpréter mon dernier diagnostic', 'Quelles pistes explorer sans m’enfermer ?'],
  learn: ['Que devrais-je apprendre en priorité ?', 'Aide-moi à transformer ce cours en pratique'],
  build: ['Aide-moi à réduire mon projet à une version de 7 jours', 'Comment formuler un problème clair ?'],
  community: ['Comment formuler une bonne demande de mentorat ?', 'Comment présenter mon avancée ?'],
  news: ['Propose-moi une idée de conseil du matin pratique', 'Quelle formation complète ce conseil ?'],
  profile: ['Aide-moi à formuler mes points d’appui actuels', 'Quelles informations manque-t-il pour mieux me connaître ?'],
  admin: ['Propose une nouvelle formation pratique à ajouter', 'Rédige un conseil du matin court et utile'],
};

export function AiCompanionDrawer({
  open,
  onClose,
  route,
  state,
  initialPrompt,
}: AiCompanionDrawerProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && initialPrompt) {
      setInput(initialPrompt);
    }
  }, [open, initialPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const latestDiag = state.diagnostics[0];

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: query,
          section: SECTION_LABELS[route],
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          context: {
            profile: {
              name: state.profile.name,
              roleLabel: state.profile.roleLabel,
              weeklyHours: state.profile.weeklyHours,
              currentFocus: state.profile.currentFocus,
              aspirations: state.profile.aspirations,
              declaredCapabilities: state.profile.declaredCapabilities,
              constraints: state.profile.constraints,
            },
            latestDiagnostic: latestDiag
              ? {
                  date: latestDiag.createdAt.slice(0, 10),
                  situationLabel: latestDiag.situationLabel,
                  levels: latestDiag.levels,
                  priorities: latestDiag.priorities,
                  obstacles: latestDiag.obstacles,
                }
              : null,
            activeObjectives: state.objectives.filter((o) => !o.done).map((o) => o.title),
            activeProjects: state.projects.map((p) => ({
              title: p.title,
              stage: p.stage,
              problem: p.problem,
            })),
            completedLessonsCount: state.learning.completedLessons.length,
          },
        }),
      });

      const rawText = await response.text();
      let data: { error?: string } & Record<string, unknown> = {};
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        data = {};
      }
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Service IA temporairement indisponible. Merci de réessayer dans quelques instants.',
        );
      }

      const structured = data as unknown as AiChatMessage['structured'];
      const assistantMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: typeof data.answer === 'string' ? data.answer : '',
        structured,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'La réponse a pris trop de temps. Vérifiez votre connexion et réessayez.'
          : err instanceof Error
            ? err.message
            : 'Une erreur inattendue est survenue.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: '',
          error: message,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-[#14191D]/40 backdrop-blur-[2px]">
      <div
        className="w-full md:max-w-[460px] h-[88dvh] md:h-full bg-[#F7F6F2] flex flex-col rounded-t-3xl md:rounded-none md:rounded-l-2xl border-t md:border-t-0 md:border-l border-[#E2DFD7] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Accompagnateur IA ESP"
      >
        {/* Drag handle on mobile */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0CCC3]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E2DFD7]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#E6EFEC] text-[#1C5D4E] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#14191D] truncate">
                Accompagnateur ESP
              </h2>
              <p className="text-xs text-[#6C757D] truncate">
                Contexte : {SECTION_LABELS[route]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#4D5760] hover:bg-[#EFEDE7] hover:text-[#14191D] transition-colors cursor-pointer"
            aria-label="Fermer l’accompagnateur"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {messages.length === 0 && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2DFD7] rounded-xl p-4">
                <p className="text-sm text-[#14191D] leading-relaxed mb-2">
                  Je vous aide à clarifier une situation, structurer un projet ou explorer une piste — sans décider à votre place.
                </p>
                <p className="text-xs text-[#6C757D] leading-relaxed">
                  Chaque réponse sépare explicitement ce qui provient de vos données déclarées, ce qui est déduit, ce qui reste une hypothèse et ce qui ne peut pas être déterminé.
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#6C757D] mb-2">
                  Questions rapides pour cette section
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_PROMPTS[route].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="min-h-[44px] flex items-center justify-between text-left px-4 py-2.5 bg-white border border-[#E2DFD7] hover:border-[#1C5D4E] rounded-xl text-sm text-[#14191D] transition-colors cursor-pointer"
                    >
                      <span>{q}</span>
                      <ArrowUpRight className="w-4 h-4 text-[#1C5D4E] shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={msg.role === 'user' ? 'flex justify-end' : 'flex flex-col gap-3'}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[85%] bg-[#14191D] text-white px-4 py-3 rounded-2xl rounded-tr-sm text-sm leading-relaxed">
                  {msg.text}
                </div>
              ) : msg.error ? (
                <div className="bg-[#FDF4F3] border border-[#E7C6C1] rounded-xl p-4 flex gap-3 items-start text-sm text-[#7D2E24]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{msg.error}</p>
                </div>
              ) : (
                <div className="bg-white border border-[#E2DFD7] rounded-2xl p-4 space-y-4">
                  <p className="text-[15px] text-[#14191D] leading-relaxed">
                    {msg.structured?.answer ?? msg.text}
                  </p>

                  {msg.structured && (
                    <div className="space-y-3 pt-3 border-t border-[#E2DFD7] text-xs">
                      {msg.structured.knownFacts.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#1C5D4E] mb-1">
                            Ce que je sais (données déclarées)
                          </div>
                          <ul className="space-y-1 text-[#4D5760] list-disc pl-4">
                            {msg.structured.knownFacts.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.structured.deductions.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#244F6B] mb-1">
                            Ce que je déduis
                          </div>
                          <ul className="space-y-1 text-[#4D5760] list-disc pl-4">
                            {msg.structured.deductions.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.structured.hypotheses.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#9A6324] mb-1">
                            Ce que je suppose (à vérifier)
                          </div>
                          <ul className="space-y-1 text-[#4D5760] list-disc pl-4">
                            {msg.structured.hypotheses.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.structured.unknowns.length > 0 && (
                        <div>
                          <div className="font-semibold text-[#6C757D] mb-1">
                            Ce que je ne peux pas déterminer
                          </div>
                          <ul className="space-y-1 text-[#6C757D] list-disc pl-4">
                            {msg.structured.unknowns.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.structured.nextStep && (
                        <div className="pt-2 border-t border-[#E2DFD7]">
                          <div className="font-semibold text-[#14191D] mb-0.5">
                            Piste d’action autonome
                          </div>
                          <p className="text-[#4D5760] leading-relaxed">
                            {msg.structured.nextStep}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="bg-white border border-[#E2DFD7] rounded-xl px-4 py-3 flex items-center gap-2.5 text-sm text-[#4D5760]">
              <Loader2 className="w-4 h-4 animate-spin text-[#1C5D4E]" />
              <span>Analyse contextualisée en cours…</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 bg-white border-t border-[#E2DFD7] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez une question ou exposez un blocage…"
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#F7F6F2] border border-[#E2DFD7] text-sm text-[#14191D] placeholder:text-[#6C757D] focus:outline-none focus:border-[#1C5D4E]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1C5D4E] text-white flex items-center justify-center hover:bg-[#15483C] disabled:opacity-40 transition-colors cursor-pointer"
            aria-label="Envoyer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
