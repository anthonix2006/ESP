import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface Stage {
  id: string;
  label: string;
  shortDesc: string;
  detail: string;
  question: string;
}

const STAGES: Stage[] = [
  {
    id: 'energie',
    label: 'Énergie',
    shortDesc: 'Ressources physiques & mentales',
    detail:
      'Sommeil, récupération, attention, disponibilité mentale et équilibre. Comprendre dans quelles conditions réelles vous pouvez progresser durablement.',
    question: 'De quelles ressources disposez-vous réellement aujourd’hui ?',
  },
  {
    id: 'systeme',
    label: 'Système',
    shortDesc: 'Organisation & routines',
    detail:
      'Gestion du temps, priorités, habitudes, environnement de travail et rituels de revue. Bâtir un cadre léger adapté à votre réalité, jamais rigide.',
    question: 'Comment organisez-vous vos ressources sans surcharge ?',
  },
  {
    id: 'action',
    label: 'Action',
    shortDesc: 'Mise en mouvement concrète',
    detail:
      'Passer de l’intention à une première étape réaliste et observable : étudier activement, tester un prototype, échanger sur le terrain.',
    question: 'Quelle plus petite action concrète ouvre la suite ?',
  },
  {
    id: 'resultats',
    label: 'Résultats',
    shortDesc: 'Réalisations tangibles',
    detail:
      'Apprentissages appliqués, projets livrés, problèmes résolus. La performance est une conséquence possible d’un développement cohérent, jamais la valeur d’une personne.',
    question: 'Quelles traces concrètes émergent de vos efforts ?',
  },
  {
    id: 'apprentissage',
    label: 'Apprentissage',
    shortDesc: 'Recul & compréhension',
    detail:
      'Analyser honnêtement ce qui a fonctionné, ce qui a résisté et ce que l’expérience révèle sur vos aptitudes et préférences.',
    question: 'Qu’avez-vous compris grâce à cette mise en pratique ?',
  },
  {
    id: 'progression',
    label: 'Progression',
    shortDesc: 'Ajustement continu',
    detail:
      'Réactualiser le diagnostic, affiner votre système et ouvrir des horizons plus ambitieux en respectant votre rythme et vos choix.',
    question: 'Quel ajustement simple rend la prochaine étape plus juste ?',
  },
];

export function EspCycleDiagram() {
  const [activeId, setActiveId] = useState<string>('energie');
  const activeStage = STAGES.find((s) => s.id === activeId) ?? STAGES[0];

  return (
    <div className="bg-white border border-[#E2DFD7] rounded-2xl p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] tracking-wide mb-1">
            Modèle conceptuel ESP
          </p>
          <h3 className="text-2xl font-display font-medium text-[#14191D]">
            Une boucle d’évolution, pas un score figé
          </h3>
        </div>
        <p className="text-sm text-[#4D5760] max-w-sm">
          Sélectionnez chaque étape pour explorer comment les ressources se transforment en progression durable.
        </p>
      </div>

      {/* Horizontal Flow Interactive Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6">
        {STAGES.map((stage, idx) => {
          const isActive = stage.id === activeId;
          return (
            <div key={stage.id} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveId(stage.id)}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#14191D] text-white border-[#14191D]'
                    : 'bg-[#F7F6F2] text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D] hover:border-[#14191D]/30'
                }`}
              >
                <span className="font-mono text-xs opacity-70 mr-2 tabular-nums">
                  0{idx + 1}
                </span>
                {stage.label}
              </button>
              {idx < STAGES.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#6C757D] shrink-0" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      {/* Active Stage Explanation */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-[#E2DFD7]">
        <div className="md:col-span-7">
          <div className="text-xs text-[#6C757D] mb-1">{activeStage.shortDesc}</div>
          <h4 className="text-xl font-display font-medium text-[#14191D] mb-2">
            {activeStage.label}
          </h4>
          <p className="text-[15px] leading-relaxed text-[#4D5760]">
            {activeStage.detail}
          </p>
        </div>
        <div className="md:col-span-5 md:border-l md:border-[#E2DFD7] md:pl-6 flex flex-col justify-center">
          <span className="text-xs font-medium text-[#1C5D4E] mb-1">
            Question directrice
          </span>
          <p className="font-display text-lg text-[#14191D] leading-snug">
            « {activeStage.question} »
          </p>
        </div>
      </div>
    </div>
  );
}
