import {
  CourseDomain,
  LearnerPersona,
  NewsCategory,
  NewsItem,
  NotificationPrefs,
  PracticalCourse,
  UserProfile,
  VideoPack,
} from '../types';

export interface PersonaOption {
  id: LearnerPersona;
  label: string;
  shortDesc: string;
  defaultTopics: NewsCategory[];
  preferredDomains: CourseDomain[];
  sampleSpecialty: string;
  sampleGoal: string;
}

export const PERSONA_OPTIONS: PersonaOption[] = [
  {
    id: 'eleve',
    label: 'Élève (Collège / Lycée)',
    shortDesc: 'Comprendre ses cours, progresser en maths/sciences et réussir ses examens.',
    defaultTopics: ['Études & Carrière', 'Tech & IA'],
    preferredDomains: ['Soutien & Langues', 'Organisation', 'Data & IA'],
    sampleSpecialty: 'Ex : Mathématiques, Physique, Bac',
    sampleGoal: 'Améliorer mes résultats scolaires et mieux réviser',
  },
  {
    id: 'etudiant',
    label: 'Étudiant(e)',
    shortDesc: 'Monter en compétence, préparer ses partiels et trouver sa voie.',
    defaultTopics: ['Études & Carrière', 'Tech & IA', 'Design & Création'],
    preferredDomains: ['Soutien & Langues', 'Tech & Dev', 'Data & IA', 'Organisation'],
    sampleSpecialty: 'Ex : Mathématiques appliquées, Informatique, Droit',
    sampleGoal: 'Maîtriser mes concepts clés et préparer mon insertion',
  },
  {
    id: 'entrepreneur',
    label: 'Entrepreneur / Indépendant',
    shortDesc: 'Se mettre à jour, structurer son offre et trouver des clients.',
    defaultTopics: ['Entrepreneuriat', 'Tech & IA', 'Design & Création'],
    preferredDomains: ['Business', 'Design', 'Tech & Dev'],
    sampleSpecialty: 'Ex : E-commerce, Coaching, Agence locale',
    sampleGoal: 'Développer mon activité et tester une nouvelle offre',
  },
  {
    id: 'professionnel',
    label: 'Professionnel en évolution',
    shortDesc: 'Actualiser ses compétences pratiques sans surcharge.',
    defaultTopics: ['Tech & IA', 'Études & Carrière', 'Entrepreneuriat'],
    preferredDomains: ['Tech & Dev', 'Data & IA', 'Soutien & Langues', 'Organisation'],
    sampleSpecialty: 'Ex : Marketing, Gestion, Ingénierie',
    sampleGoal: 'Monter en niveau sur une compétence concrète',
  },
  {
    id: 'createur',
    label: 'Créateur / Explorateur',
    shortDesc: 'Explorer la beauté, le design, la tech ou un projet personnel.',
    defaultTopics: ['Beauté & Bien-être', 'Design & Création', 'Tech & IA'],
    preferredDomains: ['Design', 'Beauté & Bien-être', 'Business'],
    sampleSpecialty: 'Ex : Soin & beauté, Design web, Contenu',
    sampleGoal: 'Construire un projet personnel ou une routine utile',
  },
];

export function getPersonaMeta(persona?: LearnerPersona): PersonaOption | undefined {
  if (!persona) return undefined;
  return PERSONA_OPTIONS.find((p) => p.id === persona);
}

export function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function tokenizeSpecialty(profile: UserProfile): string[] {
  const combined = [
    profile.specialty ?? '',
    profile.goal ?? '',
    profile.roleLabel ?? '',
    ...profile.interests,
  ]
    .join(' ')
    .toLowerCase();
  return combined
    .split(/[^a-zà-ÿ0-9]+/i)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4);
}

export function scoreCourseForProfile(course: PracticalCourse, profile: UserProfile): number {
  let score = course.featured ? 1 : 0;
  const meta = getPersonaMeta(profile.persona);
  if (profile.persona && course.targetPersonas?.includes(profile.persona)) {
    score += 6;
  }
  if (meta && meta.preferredDomains.includes(course.domain)) {
    score += 3;
  }
  const haystack = `${course.title} ${course.summary} ${course.audience} ${course.domain}`.toLowerCase();
  for (const token of tokenizeSpecialty(profile)) {
    if (haystack.includes(token)) {
      score += 4;
    }
  }
  return score;
}

export function getRecommendedCourses(
  courses: PracticalCourse[],
  profile: UserProfile,
  max = 3,
): PracticalCourse[] {
  return [...courses]
    .map((c) => ({ c, s: scoreCourseForProfile(c, profile) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((x) => x.c);
}

export function getRecommendedPacks(packs: VideoPack[], profile: UserProfile): VideoPack[] {
  return [...packs].sort((a, b) => {
    const sa = profile.persona && a.targetPersonas?.includes(profile.persona) ? 1 : 0;
    const sb = profile.persona && b.targetPersonas?.includes(profile.persona) ? 1 : 0;
    return sb - sa;
  });
}

function daySeed(date = new Date()): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (h * 31 + key.charCodeAt(i)) % 100000;
  }
  return Math.abs(h);
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyTipForUser(
  newsItems: NewsItem[],
  profile: UserProfile,
  prefs: NotificationPrefs,
  date = new Date(),
): NewsItem | null {
  if (newsItems.length === 0) return null;

  // First filter by chosen persona OR chosen topics
  const personaMatches = profile.persona
    ? newsItems.filter((n) => n.targetPersonas?.includes(profile.persona!))
    : [];
  const topicMatches =
    prefs.topics.length > 0
      ? newsItems.filter((n) => prefs.topics.includes(n.category))
      : [];

  // Prefer overlap of persona + topic, then persona, then topic, then full feed
  const strictMatches = personaMatches.filter((n) => prefs.topics.includes(n.category));
  const pool =
    strictMatches.length > 0
      ? strictMatches
      : personaMatches.length > 0
        ? personaMatches
        : topicMatches.length > 0
          ? topicMatches
          : newsItems;

  const idx = daySeed(date) % pool.length;
  return pool[idx];
}

export function hasReachedPreferredTime(preferredHHMM: string, now = new Date()): boolean {
  const [hStr, mStr] = preferredHHMM.split(':');
  const targetH = Number(hStr);
  const targetM = Number(mStr);
  if (Number.isNaN(targetH) || Number.isNaN(targetM)) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = targetH * 60 + targetM;
  return nowMinutes >= targetMinutes;
}
