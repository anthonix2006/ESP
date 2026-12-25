import { ArrowRight } from 'lucide-react';
import { ESP_IMAGES } from '../data/espData';
import { MediaImage } from '../components/MediaImage';
import { EspCycleDiagram } from '../components/EspCycleDiagram';
import { AppRoute } from '../types';

interface LandingViewProps {
  onStartDiagnostic: () => void;
  onEnterApp: (route?: AppRoute) => void;
}

export function LandingView({ onStartDiagnostic, onEnterApp }: LandingViewProps) {
  return (
    <div className="bg-[#F7F6F2] text-[#14191D]">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 pt-8 md:pt-14 pb-16 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#1C5D4E] tracking-wide mb-4">
              Humain d’abord. Systèmes ensuite.
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.08] font-medium tracking-[-0.02em] text-[#14191D] mb-6 max-w-xl">
              Découvrir son potentiel et le transformer en réalisations concrètes.
            </h1>
            <p className="text-base md:text-[17px] leading-relaxed text-[#4D5760] max-w-lg mb-8">
              ESP rassemble le diagnostic évolutif Synapter, l’exploration de vos possibilités, l’apprentissage ciblé, la construction de projets et l’entraide entre bâtisseurs — sans jamais enfermer personne dans un score figé.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onStartDiagnostic}
                className="min-h-[48px] px-6 py-3 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                Faire le diagnostic Synapter
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEnterApp('home')}
                className="min-h-[48px] px-6 py-3 bg-white hover:bg-[#EFEDE7] text-[#14191D] border border-[#E2DFD7] text-sm font-medium rounded-lg transition-colors flex items-center justify-center cursor-pointer whitespace-nowrap"
              >
                Accéder à mon espace
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-[320px] sm:h-[420px] lg:h-full lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E2DFD7] bg-[#EFEDE7]">
              <MediaImage
                src={ESP_IMAGES.hero}
                alt="Un étudiant et bâtisseur travaillant avec clarté dans un atelier lumineux"
                className="w-full h-full"
                fallbackTitle="Atelier ESP"
              />
            </div>
          </div>
        </div>

        {/* 4 Fundamental Questions Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12 pt-8 border-t border-[#E2DFD7]">
          {[
            { num: '01', text: 'Qui suis-je et où en suis-je actuellement ?' },
            { num: '02', text: 'Quelles sont mes capacités, aspirations et possibilités ?' },
            { num: '03', text: 'Comment développer mes capacités durablement ?' },
            { num: '04', text: 'Comment transformer ce chemin en réalisations ?' },
          ].map((item) => (
            <div key={item.num} className="space-y-1.5">
              <div className="font-mono text-xs text-[#1C5D4E] tabular-nums">{item.num}</div>
              <p className="text-sm font-medium text-[#14191D] leading-snug">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive ESP Cycle Section */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 pb-16 md:pb-24">
        <EspCycleDiagram />
      </section>

      {/* Three Pillars */}
      <section className="bg-white border-y border-[#E2DFD7] py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#1C5D4E] tracking-wide mb-2">
              Philosophie pédagogique
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#14191D] leading-tight">
              Trois piliers pour passer de la compréhension à la création.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <article className="flex flex-col">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E2DFD7] mb-5 bg-[#EFEDE7]">
                <MediaImage
                  src={ESP_IMAGES.learn}
                  alt="Carnets d'étude et schémas structurés sur une table en pierre claire"
                  className="w-full h-full"
                  fallbackTitle="Apprendre à apprendre"
                />
              </div>
              <div className="text-xs text-[#6C757D] mb-1">Pilier 01 · Clarté & méthode</div>
              <h3 className="font-display text-2xl font-medium text-[#14191D] mb-2">
                Apprendre à apprendre
              </h3>
              <p className="text-sm leading-relaxed text-[#4D5760] mb-4">
                Développer la curiosité intellectuelle, l’esprit critique et l’autonomie face aux savoirs pour comprendre durablement au lieu d’accumuler passivement.
              </p>
              <button
                type="button"
                onClick={() => onEnterApp('learn')}
                className="mt-auto self-start min-h-[40px] text-sm font-medium text-[#1C5D4E] hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                Explorer les parcours <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            <article className="flex flex-col">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E2DFD7] mb-5 bg-[#EFEDE7]">
                <MediaImage
                  src={ESP_IMAGES.build}
                  alt="Maquette d'architecture en bois et plans de conception sur un établi"
                  className="w-full h-full"
                  fallbackTitle="Apprendre à faire"
                />
              </div>
              <div className="text-xs text-[#6C757D] mb-1">Pilier 02 · Pratique & exécution</div>
              <h3 className="font-display text-2xl font-medium text-[#14191D] mb-2">
                Apprendre à faire
              </h3>
              <p className="text-sm leading-relaxed text-[#4D5760] mb-4">
                Convertir une connaissance en capacité opérationnelle par des exercices ciblés, un système léger, des projets concrets et la résolution de problèmes réels.
              </p>
              <button
                type="button"
                onClick={() => onEnterApp('build')}
                className="mt-auto self-start min-h-[40px] text-sm font-medium text-[#1C5D4E] hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                Ouvrir l’espace projets <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            <article className="flex flex-col">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E2DFD7] mb-5 bg-[#EFEDE7]">
                <MediaImage
                  src={ESP_IMAGES.community}
                  alt="Groupe de mentors, étudiants et créateurs échangeant autour de schémas"
                  className="w-full h-full"
                  fallbackTitle="Apprendre à créer"
                />
              </div>
              <div className="text-xs text-[#6C757D] mb-1">Pilier 03 · Invention & collaboration</div>
              <h3 className="font-display text-2xl font-medium text-[#14191D] mb-2">
                Apprendre à créer
              </h3>
              <p className="text-sm leading-relaxed text-[#4D5760] mb-4">
                Expérimenter, documenter ses réalisations et collaborer avec d’autres apprenants, mentors et bâtisseurs pour faire émerger des réponses nouvelles.
              </p>
              <button
                type="button"
                onClick={() => onEnterApp('community')}
                className="mt-auto self-start min-h-[40px] text-sm font-medium text-[#1C5D4E] hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                Rejoindre la communauté <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* Four Dimensions Overview */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#1C5D4E] tracking-wide mb-2">
              Positionnement
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#14191D] leading-tight mb-4">
              Révéler les possibilités, éclairer les choix, respecter chaque aspiration.
            </h2>
            <p className="text-sm leading-relaxed text-[#4D5760]">
              L’entrepreneuriat est une possibilité parmi d’autres, jamais une norme imposée. Étudiants, enseignants, scientifiques, créateurs, ingénieurs ou personnes en recherche de direction construisent chacun leur propre trajectoire.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E2DFD7] border-t border-b border-[#E2DFD7]">
            {[
              {
                name: 'Se connaître — Explorer',
                desc: 'Diagnostic évolutif Synapter, exploration des aptitudes, aspirations et pistes professionnelles ouvertes.',
                route: 'explorer' as AppRoute,
              },
              {
                name: 'Se développer — Apprendre',
                desc: 'Environnement 100% Academy : cours structurés, exercices pratiques, vérifications et notes personnelles.',
                route: 'learn' as AppRoute,
              },
              {
                name: 'Passer à l’action — Construire',
                desc: 'Objectifs hebdomadaires, projets individuels ou collectifs, et portfolio de réalisations concrètes.',
                route: 'build' as AppRoute,
              },
              {
                name: 'Grandir avec les autres — Communauté',
                desc: 'Discussions utiles, partage de méthodes, recherche de collaborateurs et demandes de mentorat.',
                route: 'community' as AppRoute,
              },
            ].map((dim) => (
              <button
                key={dim.name}
                type="button"
                onClick={() => onEnterApp(dim.route)}
                className="w-full py-5 flex items-center justify-between gap-4 text-left group cursor-pointer"
              >
                <div>
                  <h3 className="text-lg font-medium text-[#14191D] group-hover:text-[#1C5D4E] transition-colors">
                    {dim.name}
                  </h3>
                  <p className="text-sm text-[#4D5760] mt-1">{dim.desc}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-[#6C757D] group-hover:text-[#1C5D4E] group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
