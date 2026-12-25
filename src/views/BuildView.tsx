import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  EspDimension,
  EspState,
  Objective,
  PortfolioItem,
  ProjectItem,
} from '../types';

interface BuildViewProps {
  state: EspState;
  onToggleObjective: (id: string) => void;
  onAddObjective: (obj: Objective) => void;
  onDeleteObjective: (id: string) => void;
  onAddProject: (project: ProjectItem) => void;
  onToggleMilestone: (projectId: string, milestoneId: string) => void;
  onUpdateProjectStage: (projectId: string, stage: ProjectItem['stage']) => void;
  onAddPortfolio: (item: PortfolioItem) => void;
}

export function BuildView({
  state,
  onToggleObjective,
  onAddObjective,
  onDeleteObjective,
  onAddProject,
  onToggleMilestone,
  onUpdateProjectStage,
  onAddPortfolio,
}: BuildViewProps) {
  const [tab, setTab] = useState<'objectives' | 'projects' | 'portfolio'>('objectives');

  // Objective form
  const [objOpen, setObjOpen] = useState(false);
  const [objTitle, setObjTitle] = useState('');
  const [objHorizon, setObjHorizon] = useState<Objective['horizon']>('Cette semaine');
  const [objDimension, setObjDimension] = useState<EspDimension>('systeme');
  const [objWhy, setObjWhy] = useState('');

  // Project form
  const [projOpen, setProjOpen] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projMode, setProjMode] = useState<ProjectItem['mode']>('Individuel');
  const [projProblem, setProjProblem] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projMilestonesText, setProjMilestonesText] = useState('');

  // Portfolio form
  const [portOpen, setPortOpen] = useState(false);
  const [portTitle, setPortTitle] = useState('');
  const [portCategory, setPortCategory] = useState('Prototype');
  const [portProblem, setPortProblem] = useState('');
  const [portBuilt, setPortBuilt] = useState('');
  const [portLessons, setPortLessons] = useState('');

  const handleCreateObjective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!objTitle.trim()) return;
    onAddObjective({
      id: `obj-${Date.now()}`,
      title: objTitle.trim(),
      horizon: objHorizon,
      dimension: objDimension,
      why: objWhy.trim() || 'Action concrète choisie en cohérence avec ma situation.',
      indicator: 'Avancée vérifiable',
      done: false,
      createdAt: new Date().toISOString(),
    });
    setObjTitle('');
    setObjWhy('');
    setObjOpen(false);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    const milestones = projMilestonesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6)
      .map((label, i) => ({
        id: `ms-${Date.now()}-${i}`,
        label,
        done: false,
      }));
    onAddProject({
      id: `proj-${Date.now()}`,
      title: projTitle.trim(),
      mode: projMode,
      stage: 'Exploration',
      problem: projProblem.trim() || 'Problème en cours de clarification.',
      description: projDesc.trim() || 'Première version expérimentale.',
      skillsUsed: [],
      milestones:
        milestones.length > 0
          ? milestones
          : [{ id: `ms-${Date.now()}`, label: 'Formuler la première version simple', done: false }],
      retrospective: '',
      updatedAt: new Date().toISOString(),
    });
    setProjTitle('');
    setProjProblem('');
    setProjDesc('');
    setProjMilestonesText('');
    setProjOpen(false);
  };

  const handleCreatePortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!portTitle.trim()) return;
    onAddPortfolio({
      id: `port-${Date.now()}`,
      title: portTitle.trim(),
      category: portCategory.trim() || 'Réalisation',
      dateLabel: new Date().toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric',
      }),
      problemSolved: portProblem.trim() || 'Besoin identifié sur le terrain.',
      whatWasBuilt: portBuilt.trim() || 'Réalisation documentée.',
      lessonsLearned: portLessons.trim() || 'Apprentissages en cours de consolidation.',
    });
    setPortTitle('');
    setPortProblem('');
    setPortBuilt('');
    setPortLessons('');
    setPortOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs font-medium text-[#1C5D4E] mb-1">
            Passer à l’action · Construire
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
            Transformer les intentions en réalisations
          </h1>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg self-start md:self-auto">
          {[
            { id: 'objectives' as const, label: 'Objectifs' },
            { id: 'projects' as const, label: 'Projets' },
            { id: 'portfolio' as const, label: 'Portfolio' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#14191D] shadow-sm'
                  : 'text-[#4D5760] hover:text-[#14191D]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* OBJECTIFS */}
      {tab === 'objectives' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#4D5760]">
              Privilégiez peu d’objectifs clairs, réalistes et reliés à votre énergie réelle.
            </p>
            <button
              type="button"
              onClick={() => setObjOpen((v) => !v)}
              className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter
            </button>
          </div>

          {objOpen && (
            <form
              onSubmit={handleCreateObjective}
              className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-medium text-[#14191D]">
                Nouvel objectif concret
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={objTitle}
                  onChange={(e) => setObjTitle(e.target.value)}
                  placeholder="Titre de l’objectif"
                  className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={objHorizon}
                    onChange={(e) => setObjHorizon(e.target.value as Objective['horizon'])}
                    className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                  >
                    <option value="Cette semaine">Cette semaine</option>
                    <option value="Ce mois">Ce mois</option>
                    <option value="Trimestre">Trimestre</option>
                  </select>
                  <select
                    value={objDimension}
                    onChange={(e) => setObjDimension(e.target.value as EspDimension)}
                    className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                  >
                    <option value="energie">Énergie</option>
                    <option value="systeme">Système</option>
                    <option value="performance">Performance</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={objWhy}
                onChange={(e) => setObjWhy(e.target.value)}
                placeholder="Pourquoi est-ce pertinent pour vous en ce moment ?"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setObjOpen(false)}
                  className="min-h-[44px] px-4 text-sm text-[#4D5760] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
            {state.objectives.map((obj) => (
              <div
                key={obj.id}
                className="p-5 flex items-start justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onToggleObjective(obj.id)}
                  className="flex items-start gap-3 text-left flex-1 min-h-[44px] cursor-pointer"
                >
                  {obj.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#1C5D4E] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#6C757D] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div
                      className={`text-base font-medium ${
                        obj.done ? 'line-through text-[#6C757D]' : 'text-[#14191D]'
                      }`}
                    >
                      {obj.title}
                    </div>
                    <p className="text-sm text-[#4D5760] mt-0.5">{obj.why}</p>
                    <div className="text-xs text-[#6C757D] mt-1">
                      {obj.horizon} · Axe {obj.dimension}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteObjective(obj.id)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer shrink-0"
                  aria-label="Supprimer l’objectif"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROJETS */}
      {tab === 'projects' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#4D5760]">
              Documentez le problème de départ, avancez par petits jalons et notez vos apprentissages.
            </p>
            <button
              type="button"
              onClick={() => setProjOpen((v) => !v)}
              className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nouveau projet
            </button>
          </div>

          {projOpen && (
            <form
              onSubmit={handleCreateProject}
              className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-medium text-[#14191D]">
                Structurer un projet
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Nom du projet"
                  className="md:col-span-2 min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
                <select
                  value={projMode}
                  onChange={(e) => setProjMode(e.target.value as ProjectItem['mode'])}
                  className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                >
                  <option value="Individuel">Individuel</option>
                  <option value="Collectif">Collectif</option>
                </select>
              </div>
              <input
                type="text"
                value={projProblem}
                onChange={(e) => setProjProblem(e.target.value)}
                placeholder="Quel problème réel cherchez-vous à mieux comprendre ou résoudre ?"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <textarea
                rows={2}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Description courte de la première version"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <textarea
                rows={3}
                value={projMilestonesText}
                onChange={(e) => setProjMilestonesText(e.target.value)}
                placeholder="Jalons (un par ligne)"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProjOpen(false)}
                  className="min-h-[44px] px-4 text-sm text-[#4D5760] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  Créer le projet
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {state.projects.map((proj) => (
              <article
                key={proj.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#6C757D] mb-1">
                      {proj.mode} · {proj.stage}
                    </div>
                    <h2 className="font-display text-2xl font-medium text-[#14191D]">
                      {proj.title}
                    </h2>
                  </div>
                  <select
                    value={proj.stage}
                    onChange={(e) =>
                      onUpdateProjectStage(
                        proj.id,
                        e.target.value as ProjectItem['stage'],
                      )
                    }
                    className="min-h-[40px] px-2.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-xs font-medium text-[#14191D]"
                  >
                    <option value="Exploration">Exploration</option>
                    <option value="En cours">En cours</option>
                    <option value="Finalisé">Finalisé</option>
                  </select>
                </div>

                <div className="text-sm text-[#4D5760] leading-relaxed">
                  <span className="font-medium text-[#14191D]">Problème : </span>
                  {proj.problem}
                </div>
                <p className="text-sm text-[#4D5760] leading-relaxed">
                  {proj.description}
                </p>

                <div className="pt-3 border-t border-[#E2DFD7] space-y-2">
                  <div className="text-xs font-medium text-[#14191D]">
                    Jalons
                  </div>
                  {proj.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => onToggleMilestone(proj.id, ms.id)}
                      className="w-full flex items-center gap-2.5 text-left min-h-[40px] cursor-pointer"
                    >
                      {ms.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1C5D4E] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#6C757D] shrink-0" />
                      )}
                      <span
                        className={`text-sm ${
                          ms.done ? 'line-through text-[#6C757D]' : 'text-[#14191D]'
                        }`}
                      >
                        {ms.label}
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* PORTFOLIO */}
      {tab === 'portfolio' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#4D5760]">
              Rendez visible ce que vous avez réellement construit et appris, même à petite échelle.
            </p>
            <button
              type="button"
              onClick={() => setPortOpen((v) => !v)}
              className="min-h-[44px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter une réalisation
            </button>
          </div>

          {portOpen && (
            <form
              onSubmit={handleCreatePortfolio}
              className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-medium text-[#14191D]">
                Documenter une réalisation
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={portTitle}
                  onChange={(e) => setPortTitle(e.target.value)}
                  placeholder="Titre de la réalisation"
                  className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
                <input
                  type="text"
                  value={portCategory}
                  onChange={(e) => setPortCategory(e.target.value)}
                  placeholder="Catégorie (ex : Guide, Prototype, Atelier)"
                  className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
                />
              </div>
              <input
                type="text"
                value={portProblem}
                onChange={(e) => setPortProblem(e.target.value)}
                placeholder="Problème résolu ou exploré"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <textarea
                rows={2}
                value={portBuilt}
                onChange={(e) => setPortBuilt(e.target.value)}
                placeholder="Ce que vous avez concrètement produit"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <textarea
                rows={2}
                value={portLessons}
                onChange={(e) => setPortLessons(e.target.value)}
                placeholder="Ce que cette réalisation vous a appris"
                className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPortOpen(false)}
                  className="min-h-[44px] px-4 text-sm text-[#4D5760] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-[#14191D] text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  Publier dans mon portfolio
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {state.portfolio.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
              >
                <div>
                  <div className="text-xs text-[#6C757D] mb-1">
                    {item.category} · {item.dateLabel}
                  </div>
                  <h2 className="font-display text-2xl font-medium text-[#14191D]">
                    {item.title}
                  </h2>
                </div>
                <div className="space-y-3 text-sm leading-relaxed text-[#4D5760]">
                  <div>
                    <span className="font-medium text-[#14191D]">Problème abordé : </span>
                    {item.problemSolved}
                  </div>
                  <div>
                    <span className="font-medium text-[#14191D]">Réalisation : </span>
                    {item.whatWasBuilt}
                  </div>
                  <div className="pt-3 border-t border-[#E2DFD7]">
                    <span className="font-medium text-[#1C5D4E]">Leçon retenue : </span>
                    {item.lessonsLearned}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
