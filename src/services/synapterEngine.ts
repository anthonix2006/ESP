import {
  DiagnosticContextInput,
  EspDimension,
  SynapterDiagnostic,
} from '../types';
import { SYNAPTER_QUESTIONS } from '../data/espData';

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
}

function band(score: number): 'fragile' | 'en_construction' | 'stable' {
  if (score < 2.2) return 'fragile';
  if (score < 3.1) return 'en_construction';
  return 'stable';
}

export function describeLevelLabel(score: number): string {
  if (score < 2.2) return 'À consolider en priorité';
  if (score < 3.1) return 'En construction progressive';
  return 'Point d’appui actuel';
}

export function buildSynapterDiagnostic(
  answers: Record<string, number>,
  context: DiagnosticContextInput,
): SynapterDiagnostic {
  const byDim: Record<EspDimension, number[]> = {
    energie: [],
    systeme: [],
    performance: [],
  };

  for (const q of SYNAPTER_QUESTIONS) {
    const val = answers[q.id] ?? 2;
    byDim[q.dimension].push(val);
  }

  const levels = {
    energie: avg(byDim.energie),
    systeme: avg(byDim.systeme),
    performance: avg(byDim.performance),
  };

  const bE = band(levels.energie);
  const bS = band(levels.systeme);
  const bP = band(levels.performance);

  // Nuanced situational wording — explicitly temporary, never a permanent identity
  let situationLabel = 'Dynamique actuelle en équilibrage';
  if (bE === 'fragile' && bS === 'fragile') {
    situationLabel = 'Période de surcharge et de dispersion temporaire';
  } else if (bE === 'fragile') {
    situationLabel = 'Ressources d’énergie à préserver avant d’accélérer';
  } else if (bS === 'fragile' && bP !== 'stable') {
    situationLabel = 'Potentiel mobilisable freiné par un système encore flou';
  } else if (bS === 'stable' && bP === 'fragile') {
    situationLabel = 'Bonne organisation en attente de passage à la réalisation';
  } else if (bE === 'stable' && bS === 'stable' && bP === 'stable') {
    situationLabel = 'Base solide propice à des projets plus ambitieux';
  } else if (bE === 'stable' && bS === 'en_construction') {
    situationLabel = 'Élan présent, cadre de suivi à affiner';
  }

  const strengths: string[] = [];
  const obstacles: string[] = [];
  const priorities: string[] = [];
  const recommendations: SynapterDiagnostic['recommendations'] = [];

  if (bE === 'stable') {
    strengths.push('Disponibilité mentale et récupération jugées globalement suffisantes pour soutenir l’effort.');
  } else {
    obstacles.push('Énergie ou attention actuellement fragmentées, ce qui rend la constance difficile.');
    priorities.push('Protéger un socle de récupération et limiter les sollicitations simultanées.');
    recommendations.push({
      title: 'Créer un bloc quotidien protégé de 45 minutes',
      why: `Avec environ ${context.weeklyHours} h disponibles par semaine, une plage sans interruption vaut mieux que plusieurs heures fragmentées.`,
      dimension: 'energie',
      action: 'Choisir un créneau régulier cette semaine et y consacrer une seule priorité.',
    });
  }

  if (bS === 'stable') {
    strengths.push('Routines et priorités structurées permettant de transformer l’intention en action régulière.');
  } else {
    obstacles.push('Absence de mécanisme simple de priorisation ou de revue hebdomadaire stabilisé.');
    priorities.push('Bâtir un système léger adapté à votre rythme réel plutôt qu’un planning rigide.');
    recommendations.push({
      title: 'Instaurer une revue courte de 15 minutes chaque semaine',
      why: 'Permet de distinguer l’essentiel du bruit et d’ajuster le plan selon votre énergie réelle.',
      dimension: 'systeme',
      action: 'Choisir 2 priorités concrètes maximum pour les 7 prochains jours et noter un obstacle anticipé.',
    });
  }

  if (bP === 'stable') {
    strengths.push('Capacité déclarée à livrer des résultats tangibles et à apprendre par la pratique.');
  } else {
    obstacles.push('Passage de la réflexion à une réalisation observable encore hésitant ou trop ambitieux d’un coup.');
    priorities.push('Réduire la taille de la première version d’un projet pour créer une boucle d’apprentissage rapide.');
    recommendations.push({
      title: 'Transformer une aspiration en micro-réalisation de 7 jours',
      why: 'La clarté vient souvent de la mise en pratique réelle plutôt que de la planification prolongée.',
      dimension: 'performance',
      action: 'Définir un livrable visible simple (note, prototype, atelier ou brouillon) à montrer à une personne de confiance.',
    });
  }

  if (strengths.length === 0) {
    strengths.push('Volonté lucide de prendre du recul sur votre fonctionnement actuel grâce à ce point d’étape.');
  }

  if (context.mainConstraint.trim()) {
    obstacles.push(`Contrainte réelle déclarée : ${context.mainConstraint.trim()}.`);
  }

  const declaredCapabilities = context.declaredSkills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const needsExploration: string[] = [
    'Identifier ce qui déclenche naturellement votre curiosité lorsque la pression diminue.',
    'Observer les contextes où vous apprenez le plus vite (lecture, échange, prototype, enseignement).',
  ];
  if (context.toDiscoverNote.trim()) {
    needsExploration.push(`Piste à clarifier déclarée : ${context.toDiscoverNote.trim()}.`);
  }

  const possibilities: string[] = [
    'Tester un mini-projet concret aligné avec votre aspiration sans engagement irréversible.',
    'Explorer une ressource ciblée dans Apprendre liée à votre axe prioritaire actuel.',
    'Partager votre questionnement dans la communauté pour confronter votre hypothèse à d’autres regards.',
  ];

  const indicators: string[] = [
    'Nombre de blocs de travail focalisés réellement protégés sur les 2 prochaines semaines.',
    'Clarté perçue sur votre prochaine étape prioritaire (de « floue » à « explicite »).',
    'Existence d’une réalisation tangible ou d’un retour d’expérience documenté dans Construire.',
  ];

  const synthesis =
    `Ce point d'étape décrit une photographie temporaire de votre situation : « ${situationLabel} ». ` +
    `À partir de vos réponses déclarées (environ ${context.weeklyHours} h/semaine disponibles), ` +
    `la priorité immédiate n'est pas d'en faire davantage, mais d'aligner votre ${
      levels.energie <= levels.systeme && levels.energie <= levels.performance
        ? 'niveau d’énergie et de récupération'
        : levels.systeme <= levels.performance
          ? 'système personnel de priorisation'
          : 'passage de l’idée à une réalisation simple'
    } avec vos contraintes réelles.`;

  return {
    id: `diag-${Date.now()}`,
    createdAt: new Date().toISOString(),
    answers,
    context,
    levels,
    situationLabel,
    synthesis,
    strengths,
    obstacles,
    declaredCapabilities,
    needsExploration,
    possibilities,
    priorities,
    recommendations,
    indicators,
  };
}
