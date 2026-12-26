export type AppRoute =
  | 'landing'
  | 'home'
  | 'explorer'
  | 'learn'
  | 'build'
  | 'news'
  | 'community'
  | 'profile'
  | 'admin';

export type EspDimension = 'energie' | 'systeme' | 'performance';

export type EspPillar = 'apprendre' | 'faire' | 'creer';

export type LearnerPersona =
  | 'eleve'
  | 'etudiant'
  | 'entrepreneur'
  | 'professionnel'
  | 'createur';

export interface UserProfile {
  name: string;
  roleLabel: string;
  persona?: LearnerPersona;
  specialty?: string;
  goal?: string;
  contextSummary: string;
  weeklyHours: number;
  currentFocus: string;
  aspirations: string[];
  declaredCapabilities: string[];
  interests: string[];
  constraints: string;
  onboarded: boolean;
  createdAt: string;
}

export interface DiagnosticQuestion {
  id: string;
  dimension: EspDimension;
  prompt: string;
  helper: string;
  options: {
    value: number; // 1 to 4
    label: string;
    detail: string;
  }[];
}

export interface DiagnosticContextInput {
  weeklyHours: number;
  mainConstraint: string;
  currentAspiration: string;
  declaredSkills: string;
  toDiscoverNote: string;
}

export interface AiDiagnosticSynthesis {
  synthesis: string;
  leveragePoints: string[];
  obstacles: string[];
  toExplore: string[];
  recommendations: {
    title: string;
    rationale: string;
    dimension: string;
  }[];
  epistemicNote: string;
  generatedAt: string;
}

export interface SynapterDiagnostic {
  id: string;
  createdAt: string;
  answers: Record<string, number>;
  context: DiagnosticContextInput;
  // Interpretable averages (1–4 scale, never presented as fixed human value)
  levels: {
    energie: number;
    systeme: number;
    performance: number;
  };
  situationLabel: string;
  synthesis: string;
  strengths: string[];
  obstacles: string[];
  declaredCapabilities: string[];
  needsExploration: string[];
  possibilities: string[];
  priorities: string[];
  recommendations: {
    title: string;
    why: string;
    dimension: EspDimension;
    action: string;
  }[];
  indicators: string[];
  aiSynthesis?: AiDiagnosticSynthesis;
}

export interface PossibilityTrack {
  id: string;
  title: string;
  domain: string;
  summary: string;
  coreAptitudes: string[];
  paths: {
    name: string;
    nature: string;
    description: string;
  }[];
  note: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  summary: string;
  content: string;
  whyItMatters: string;
  howToApply: string;
}

export interface CourseExercise {
  id: string;
  prompt: string;
  deliverable: string;
}

export interface CourseModule {
  id: string;
  title: string;
  pillar: EspPillar;
  domain: string;
  level: 'Fondamentaux' | 'Intermédiaire' | 'Approfondissement';
  durationLabel: string;
  objective: string;
  whyLearn: string;
  howToMobilize: string;
  skills: string[];
  lessons: CourseLesson[];
  exercise: CourseExercise;
  checkQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface LearningProgress {
  completedLessons: string[];
  completedExercises: string[];
  passedChecks: string[];
  personalNotes: Record<string, string>;
}

export interface Objective {
  id: string;
  title: string;
  horizon: 'Cette semaine' | 'Ce mois' | 'Trimestre';
  dimension: EspDimension;
  why: string;
  indicator: string;
  done: boolean;
  createdAt: string;
}

export interface ProjectMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  mode: 'Individuel' | 'Collectif';
  stage: 'Exploration' | 'En cours' | 'Finalisé';
  problem: string;
  description: string;
  skillsUsed: string[];
  milestones: ProjectMilestone[];
  retrospective: string;
  updatedAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  problemSolved: string;
  whatWasBuilt: string;
  lessonsLearned: string;
  projectId?: string;
}

export interface DeclicESP {
  id: string;
  theme: string;
  title: string;
  readTime: string;
  situation: string;
  insight: string;
  explanation: string;
  mechanism: string;
  experiment: string;
  reflectionQuestion: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  role: string;
  category: 'Discussion' | 'Ressource' | 'Collaboration' | 'Réalisation';
  title: string;
  body: string;
  createdAt: string;
  replies: {
    id: string;
    author: string;
    role: string;
    text: string;
    createdAt: string;
  }[];
  interestedCount: number;
}

export type PaymentMethodId =
  | 'mtn_momo'
  | 'orange_money'
  | 'express_union'
  | 'wave'
  | 'card';

export interface MentorProfile {
  id: string;
  name: string;
  role: string;
  focusAreas: string[];
  approach: string;
  availability: string;
  sessionRateEur: number;
  sessionRateFcfa?: number;
  discoveryFree?: boolean;
  experienceYears: number;
  nextSlots: string[];
  requested?: boolean;
  isUserCreated?: boolean;
}

export interface VideoPackChapter {
  id: string;
  title: string;
  duration: string;
  format: 'Vidéo' | 'Atelier' | 'Fiche PDF';
  summary: string;
}

export interface VideoPack {
  id: string;
  title: string;
  pillar: EspPillar;
  instructor: string;
  instructorRole: string;
  level: 'Débutant' | 'Intermédiaire' | 'Complet';
  totalDuration: string;
  videosCount: number;
  priceEur: number;
  priceFcfa?: number;
  imageKey: 'learn' | 'build' | 'community' | 'declic' | 'hero';
  summary: string;
  outcomes: string[];
  includesTutorSession: boolean;
  videoUrl?: string;
  targetPersonas?: LearnerPersona[];
  chapters: VideoPackChapter[];
}

export interface TutorBooking {
  id: string;
  tutorId: string;
  tutorName: string;
  tutorRole: string;
  format: 'Découverte · 30 min' | 'Accompagnement · 60 min' | 'Revue projet · 45 min';
  slotLabel: string;
  priceEur: number;
  priceFcfa?: number;
  paymentMethod?: PaymentMethodId;
  paymentRef?: string;
  paymentPhoneMasked?: string;
  paymentStatus?: 'Gratuit' | 'En attente de validation' | 'Payé';
  attachedDiagnosticSummary?: string;
  note: string;
  status: 'Confirmée' | 'Annulée';
  createdAt: string;
}

export type TutorApplicationStatus =
  | 'En attente'
  | 'En discussion'
  | 'Approuvée'
  | 'Refusée';

export type CompensationPreference =
  | 'Partage 85% / 15%'
  | 'Forfait fixe par séance'
  | 'À discuter avec ESP';

export interface TutorApplication {
  id: string;
  userId: string;
  applicantName: string;
  specialty: string;
  bio: string;
  focusAreas: string[];
  desiredRateFcfa: number;
  agreedRateFcfa?: number;
  compensationPreference: CompensationPreference;
  availability: string;
  nextSlots: string[];
  contactChannel: 'WhatsApp' | 'Téléphone' | 'E-mail';
  contactValue: string;
  message: string;
  status: TutorApplicationStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TutorAccount {
  enabled: boolean;
  tutorId: string;
  bio: string;
  specialty: string;
  focusAreas: string[];
  sessionRateEur: number;
  sessionRateFcfa?: number;
  availability: string;
  nextSlots: string[];
  approvalStatus?: TutorApplicationStatus;
}

export interface AiStructuredResponse {
  answer: string;
  knownFacts: string[];
  deductions: string[];
  hypotheses: string[];
  unknowns: string[];
  nextStep: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: AiStructuredResponse;
  error?: string;
  createdAt: string;
}

export type CourseDomain =
  | 'Tech & Dev'
  | 'Design'
  | 'Data & IA'
  | 'Beauté & Bien-être'
  | 'Business'
  | 'Soutien & Langues'
  | 'Organisation';

export interface PracticalCourse {
  id: string;
  title: string;
  domain: CourseDomain;
  instructor: string;
  hoursLabel: string;
  learnersCount: number;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé';
  priceEur: number; // 0 = gratuit
  priceFcfa?: number; // 0 = gratuit
  featured?: boolean;
  iconKey: 'code' | 'palette' | 'database' | 'sparkles' | 'briefcase' | 'languages' | 'compass';
  summary: string;
  audience: string;
  videoUrl?: string;
  targetPersonas?: LearnerPersona[];
}

export type NewsCategory =
  | 'Tech & IA'
  | 'Beauté & Bien-être'
  | 'Études & Carrière'
  | 'Entrepreneuriat'
  | 'Design & Création';

export interface NewsItem {
  id: string;
  category: NewsCategory;
  title: string;
  morningLine: string;
  body: string;
  actionTip: string;
  publishedLabel: string;
  relatedDomain?: CourseDomain;
  targetPersonas?: LearnerPersona[];
}

export interface NotificationPrefs {
  enabled: boolean;
  time: string; // e.g. '07:30'
  topics: NewsCategory[];
}

export interface EspState {
  profile: UserProfile;
  diagnostics: SynapterDiagnostic[];
  learning: LearningProgress;
  objectives: Objective[];
  projects: ProjectItem[];
  portfolio: PortfolioItem[];
  declicReflections: Record<string, string>;
  readDeclics: string[];
  communityPosts: CommunityPost[];
  mentors: MentorProfile[];
  bookings: TutorBooking[];
  unlockedPackIds: string[];
  watchedChapterIds: string[];
  practicalCourses: PracticalCourse[];
  videoPacks: VideoPack[];
  enrolledCourseIds: string[];
  newsItems: NewsItem[];
  notificationPrefs: NotificationPrefs;
  tutorAccount?: TutorAccount;
  selectedPossibilityIds: string[];
  hasSeenLanding: boolean;
}
