import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Star,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
  ExternalLink,
  CheckCircle2,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CourseDomain,
  EspPillar,
  EspState,
  LearnerPersona,
  MentorProfile,
  NewsCategory,
  NewsItem,
  PracticalCourse,
  TutorApplication,
  TutorApplicationStatus,
  VideoPack,
} from '../types';
import { CloudBooking, CloudUserMember } from '../services/espCloud';
import { PERSONA_OPTIONS, safeExternalUrl } from '../utils/personalization';
import { generateUniqueId } from '../utils/id';
import {
  formatFcfa,
  getPaymentMethodMeta,
  resolvePriceFcfa,
  toEurApproxFromFcfa,
} from '../utils/currency';

interface AdminViewProps {
  state: EspState;
  authUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  cloudSeeded: boolean;
  cloudBusy: boolean;
  cloudError: string | null;
  cloudBookings: CloudBooking[];
  cloudMembers: CloudUserMember[];
  tutorApplications: TutorApplication[];
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSeedCatalog: () => void;
  onRefreshAdminData: () => void;
  onBack: () => void;
  onAddCourse: (course: PracticalCourse) => void;
  onToggleCourseFeatured: (id: string) => void;
  onUpdateCoursePrice: (id: string, priceFcfa: number) => void;
  onDeleteCourse: (id: string) => void;
  onAddPack: (pack: VideoPack) => void;
  onUpdatePackPrice: (id: string, priceFcfa: number) => void;
  onDeletePack: (id: string) => void;
  onAddTutor: (tutor: MentorProfile) => void;
  onDeleteTutor: (id: string) => void;
  onUpdateTutorRate: (id: string, rate: number) => void;
  onReviewTutorApplication: (
    application: TutorApplication,
    status: TutorApplicationStatus,
    agreedRateFcfa: number,
    adminNote: string,
  ) => void;
  onDeleteTutorApplication: (id: string) => void;
  onAddNews: (item: NewsItem) => void;
  onDeleteNews: (id: string) => void;
}

const COURSE_DOMAINS: CourseDomain[] = [
  'Tech & Dev',
  'Design',
  'Data & IA',
  'Beauté & Bien-être',
  'Business',
  'Soutien & Langues',
  'Organisation',
];

const NEWS_CATEGORIES: NewsCategory[] = [
  'Tech & IA',
  'Beauté & Bien-être',
  'Études & Carrière',
  'Entrepreneuriat',
  'Design & Création',
];

const DOMAIN_ICON_MAP: Record<CourseDomain, PracticalCourse['iconKey']> = {
  'Tech & Dev': 'code',
  Design: 'palette',
  'Data & IA': 'database',
  'Beauté & Bien-être': 'sparkles',
  Business: 'briefcase',
  'Soutien & Langues': 'languages',
  Organisation: 'compass',
};

function PersonaPicker({
  selected,
  onToggle,
}: {
  selected: LearnerPersona[];
  onToggle: (p: LearnerPersona) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-[#4D5760]">
        Profils cibles (recommandations automatiques)
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PERSONA_OPTIONS.map((opt) => {
          const active = selected.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onToggle(opt.id)}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#14191D] text-white border-[#14191D]'
                  : 'bg-[#F7F6F2] text-[#4D5760] border-[#E2DFD7] hover:text-[#14191D]'
              }`}
            >
              {opt.label.split(' ')[0]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InlinePriceEditor({
  valueFcfa,
  label,
  onSave,
}: {
  valueFcfa: number;
  label: string;
  onSave: (nextFcfa: number) => void;
}) {
  const [draft, setDraft] = useState(String(valueFcfa));
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setDraft(String(valueFcfa));
  }, [valueFcfa]);

  const parsed = Math.max(0, Math.round(Number(draft) || 0));
  const dirty = parsed !== valueFcfa;

  const commit = () => {
    onSave(parsed);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] text-[#6C757D] whitespace-nowrap">{label}</span>
      <input
        type="number"
        min={0}
        step={500}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (dirty) commit();
          }
        }}
        className="w-24 min-h-[36px] px-2 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-xs font-mono tabular-nums focus:outline-none focus:border-[#1C5D4E]"
      />
      <button
        type="button"
        disabled={!dirty}
        onClick={commit}
        className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
          dirty
            ? 'bg-[#1C5D4E] hover:bg-[#15483C] text-white cursor-pointer'
            : savedFlash
              ? 'bg-[#E6EFEC] text-[#1C5D4E]'
              : 'bg-[#EFEDE7] text-[#8E959C] cursor-default'
        }`}
      >
        {savedFlash && !dirty ? 'Enregistré' : 'OK'}
      </button>
    </div>
  );
}

function buildContactHref(app: TutorApplication): string | null {
  const raw = app.contactValue.trim();
  if (!raw) return null;
  if (app.contactChannel === 'E-mail' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    return `mailto:${encodeURIComponent(raw)}?subject=${encodeURIComponent('ESP — Votre demande d’encadreur')}`;
  }
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 8) {
    const waDigits = digits.length === 9 && digits.startsWith('6') ? `237${digits}` : digits;
    if (app.contactChannel === 'WhatsApp') {
      return `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Bonjour ${app.applicantName}, merci pour votre demande d’encadreur sur ESP (${app.specialty}).`,
      )}`;
    }
    return `tel:+${waDigits}`;
  }
  return null;
}

function TutorApplicationCard({
  application,
  busy,
  onReview,
  onDelete,
}: {
  application: TutorApplication;
  busy: boolean;
  onReview: (
    status: TutorApplicationStatus,
    agreedRateFcfa: number,
    adminNote: string,
  ) => void;
  onDelete: () => void;
}) {
  const [agreedRate, setAgreedRate] = useState(
    application.agreedRateFcfa ?? application.desiredRateFcfa,
  );
  const [note, setNote] = useState(application.adminNote ?? '');
  const contactHref = buildContactHref(application);

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#14191D]">
              {application.applicantName}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                application.status === 'Approuvée'
                  ? 'bg-[#E6EFEC] text-[#1C5D4E]'
                  : application.status === 'Refusée'
                    ? 'bg-[#FDF4F3] text-[#7D2E24]'
                    : 'bg-[#FFFBEB] text-[#7A5908]'
              }`}
            >
              {application.status}
            </span>
          </div>
          <div className="text-xs text-[#6C757D] mt-0.5">
            {application.specialty} · Souhaité :{' '}
            <span className="font-mono text-[#14191D]">
              {formatFcfa(application.desiredRateFcfa, { perHour: true })}
            </span>{' '}
            · {application.compensationPreference}
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer"
          aria-label="Supprimer la demande"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-[#4D5760] leading-relaxed">{application.bio}</p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6C757D]">
        <span>
          Contact privé ({application.contactChannel}) :{' '}
          <strong className="text-[#14191D]">{application.contactValue}</strong>
        </span>
        {contactHref && (
          <a
            href={contactHref}
            target={application.contactChannel === 'WhatsApp' ? '_blank' : undefined}
            rel={
              application.contactChannel === 'WhatsApp'
                ? 'noopener noreferrer'
                : undefined
            }
            className="text-[#1C5D4E] font-medium hover:underline inline-flex items-center gap-1"
          >
            <ExternalLink className="w-3 h-3" />
            Contacter sur {application.contactChannel}
          </a>
        )}
      </div>

      {application.message && (
        <div className="text-xs text-[#4D5760] bg-[#F7F6F2] rounded-lg px-3 py-2">
          Message : « {application.message} »
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <div>
          <label className="block text-[11px] text-[#6C757D] mb-1">
            Tarif convenu (FCFA / h)
          </label>
          <input
            type="number"
            min={0}
            step={500}
            value={agreedRate}
            onChange={(e) => setAgreedRate(Math.max(0, Number(e.target.value) || 0))}
            className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-xs font-mono tabular-nums"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-[#6C757D] mb-1">
            Note visible par le candidat (rémunération, créneau d’échange…)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex : Échange WhatsApp prévu jeudi, accord 10 000 FCFA/h"
            className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          disabled={busy}
          onClick={() => onReview('En discussion', agreedRate, note)}
          className="min-h-[38px] px-3 bg-[#FFFBEB] border border-[#E4C97A] text-[#5C4406] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          En discussion
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onReview('Approuvée', agreedRate, note)}
          className="min-h-[38px] px-3.5 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approuver & publier
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onReview('Refusée', agreedRate, note)}
          className="min-h-[38px] px-3 bg-white border border-[#C97B70] text-[#7D2E24] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <XCircle className="w-3.5 h-3.5" />
          Refuser
        </button>
      </div>
    </div>
  );
}

export function AdminView({
  state,
  authUser,
  authReady,
  isAdmin,
  authBusy,
  authError,
  cloudSeeded,
  cloudBusy,
  cloudError,
  cloudBookings,
  cloudMembers,
  tutorApplications,
  onSignInGoogle,
  onSignOutGoogle,
  onSeedCatalog,
  onRefreshAdminData,
  onBack,
  onAddCourse,
  onToggleCourseFeatured,
  onUpdateCoursePrice,
  onDeleteCourse,
  onAddPack,
  onUpdatePackPrice,
  onDeletePack,
  onAddTutor,
  onDeleteTutor,
  onUpdateTutorRate,
  onReviewTutorApplication,
  onDeleteTutorApplication,
  onAddNews,
  onDeleteNews,
}: AdminViewProps) {
  const [tab, setTab] = useState<'overview' | 'courses' | 'packs' | 'profiles' | 'news'>('overview');
  const pendingAppsCount = tutorApplications.filter(
    (a) => a.status === 'En attente' || a.status === 'En discussion',
  ).length;

  // New Course form
  const [cTitle, setCTitle] = useState('');
  const [cDomain, setCDomain] = useState<CourseDomain>('Soutien & Langues');
  const [cInstructor, setCInstructor] = useState('');
  const [cHours, setCHours] = useState('15 h');
  const [cLevel, setCLevel] = useState<PracticalCourse['level']>('Débutant');
  const [cPrice, setCPrice] = useState(0);
  const [cSummary, setCSummary] = useState('');
  const [cAudience, setCAudience] = useState('');
  const [cVideoUrl, setCVideoUrl] = useState('');
  const [cPersonas, setCPersonas] = useState<LearnerPersona[]>(['eleve', 'etudiant']);
  const [cFeatured, setCFeatured] = useState(true);

  // New Video Pack form
  const [pTitle, setPTitle] = useState('');
  const [pPillar, setPPillar] = useState<EspPillar>('apprendre');
  const [pInstructor, setPInstructor] = useState('');
  const [pDuration, setPDuration] = useState('3 h');
  const [pVideosCount, setPVideosCount] = useState(4);
  const [pPrice, setPPrice] = useState(12000);
  const [pLevel, setPLevel] = useState<VideoPack['level']>('Débutant');
  const [pSummary, setPSummary] = useState('');
  const [pOutcomes, setPOutcomes] = useState('');
  const [pVideoUrl, setPVideoUrl] = useState('');
  const [pIncludeTutor, setPIncludeTutor] = useState(true);
  const [pPersonas, setPPersonas] = useState<LearnerPersona[]>(['eleve', 'etudiant']);

  // New Tutor form
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tRate, setTRate] = useState(12000);
  const [tFocus, setTFocus] = useState('');
  const [tApproach, setTApproach] = useState('');

  // New News form
  const [nTitle, setNTitle] = useState('');
  const [nCat, setNCat] = useState<NewsCategory>('Études & Carrière');
  const [nBody, setNBody] = useState('');
  const [nTip, setNTip] = useState('');
  const [nPersonas, setNPersonas] = useState<LearnerPersona[]>(['eleve', 'etudiant']);

  const togglePersona = (
    list: LearnerPersona[],
    setter: (v: LearnerPersona[]) => void,
    id: LearnerPersona,
  ) => {
    setter(list.includes(id) ? list.filter((p) => p !== id) : [...list, id]);
  };

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center text-sm text-[#4D5760]">
        Vérification de la session Google…
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto px-5 py-12 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Retour au profil
        </button>

        <div className="bg-white border border-[#E2DFD7] rounded-2xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E6EFEC] text-[#1C5D4E] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-medium text-[#14191D]">
              Administration protégée
            </h1>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              Cet espace est réservé exclusivement au compte Google du propriétaire. Connectez-vous pour gérer les formations, packs vidéo, encadreurs et conseils du matin.
            </p>
          </div>
          {authError && <p className="text-xs text-[#7D2E24]">{authError}</p>}
          <button
            type="button"
            disabled={authBusy}
            onClick={onSignInGoogle}
            className="w-full min-h-[46px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            Se connecter avec Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-12 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Retour au profil
        </button>

        <div className="bg-white border border-[#E2DFD7] rounded-2xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#FDF4F3] text-[#7D2E24] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-medium text-[#14191D]">
              Accès refusé
            </h1>
            <p className="text-sm text-[#4D5760] leading-relaxed">
              Le compte <span className="font-medium text-[#14191D]">{authUser.email}</span> n’est pas autorisé à accéder à l’administration ESP.
            </p>
          </div>
          <button
            type="button"
            disabled={authBusy}
            onClick={async () => {
              await onSignOutGoogle();
              onSignInGoogle();
            }}
            className="w-full min-h-[44px] bg-[#14191D] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Changer de compte Google
          </button>
        </div>
      </div>
    );
  }

  const confirmedBookings = cloudBookings.filter((b) => b.status === 'Confirmée');

  const submitCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim() || !cInstructor.trim()) return;
    const validVideo = safeExternalUrl(cVideoUrl) ?? undefined;
    onAddCourse({
      id: generateUniqueId('pc'),
      title: cTitle.trim(),
      domain: cDomain,
      instructor: cInstructor.trim(),
      hoursLabel: cHours.trim() || '12 h',
      learnersCount: 1,
      level: cLevel,
      priceFcfa: Math.max(0, Math.round(Number(cPrice) || 0)),
      priceEur: toEurApproxFromFcfa(Math.max(0, Number(cPrice) || 0)),
      featured: cFeatured,
      iconKey: DOMAIN_ICON_MAP[cDomain],
      summary: cSummary.trim() || 'Formation pratique conçue pour progresser étape par étape.',
      audience: cAudience.trim() || 'Élèves, étudiants, entrepreneurs et créateurs.',
      videoUrl: validVideo,
      targetPersonas: cPersonas,
    });
    setCTitle('');
    setCInstructor('');
    setCSummary('');
    setCAudience('');
    setCVideoUrl('');
  };

  const submitPack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pInstructor.trim()) return;
    const outcomes = pOutcomes
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalOutcomes =
      outcomes.length > 0 ? outcomes : ['Comprendre les bases essentielles', 'Passer à la pratique'];
    const id = generateUniqueId('pack');
    onAddPack({
      id,
      title: pTitle.trim(),
      pillar: pPillar,
      instructor: pInstructor.trim(),
      instructorRole: 'Formateur ESP',
      level: pLevel,
      totalDuration: pDuration.trim() || '3 h',
      videosCount: Math.max(1, Number(pVideosCount) || 1),
      priceFcfa: Math.max(0, Math.round(Number(pPrice) || 0)),
      priceEur: toEurApproxFromFcfa(Math.max(0, Number(pPrice) || 0)),
      imageKey: pPillar === 'faire' ? 'build' : pPillar === 'creer' ? 'community' : 'learn',
      summary: pSummary.trim() || 'Pack vidéo pratique structuré pour progresser à votre rythme.',
      outcomes: finalOutcomes,
      includesTutorSession: pIncludeTutor,
      videoUrl: safeExternalUrl(pVideoUrl) ?? undefined,
      targetPersonas: pPersonas,
      chapters: finalOutcomes.map((o, idx) => ({
        id: `${id}-ch-${idx + 1}`,
        title: o,
        duration: idx === 0 ? pDuration.trim() || '25 min' : 'Module pratique',
        format: idx === finalOutcomes.length - 1 ? 'Fiche PDF' : 'Vidéo',
        summary: pSummary.trim() || o,
      })),
    });
    setPTitle('');
    setPInstructor('');
    setPSummary('');
    setPOutcomes('');
    setPVideoUrl('');
  };

  const submitTutor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim() || !tRole.trim()) return;
    onAddTutor({
      id: generateUniqueId('mentor-admin'),
      name: tName.trim(),
      role: tRole.trim(),
      focusAreas: tFocus
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      approach:
        tApproach.trim() ||
        'Accompagnement personnalisé centré sur vos objectifs concrets.',
      availability: 'Sur rendez-vous · visio',
      sessionRateFcfa: Math.max(0, Math.round(Number(tRate) || 12000)),
      sessionRateEur: toEurApproxFromFcfa(Math.max(0, Number(tRate) || 12000)),
      discoveryFree: true,
      experienceYears: 4,
      nextSlots: ['Mar. 18h00', 'Jeu. 18h30', 'Sam. 10h00'],
    });
    setTName('');
    setTRole('');
    setTFocus('');
    setTApproach('');
  };

  const submitNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim() || !nBody.trim()) return;
    onAddNews({
      id: generateUniqueId('news'),
      category: nCat,
      title: nTitle.trim(),
      morningLine: `Conseil du matin · ${nCat}`,
      body: nBody.trim(),
      actionTip: nTip.trim() || 'Appliquez ce conseil une fois dès aujourd’hui.',
      publishedLabel: 'Publié à l’instant',
      relatedDomain:
        nCat === 'Beauté & Bien-être'
          ? 'Beauté & Bien-être'
          : nCat === 'Tech & IA'
            ? 'Tech & Dev'
            : nCat === 'Entrepreneuriat'
              ? 'Business'
              : nCat === 'Design & Création'
                ? 'Design'
                : 'Soutien & Langues',
      targetPersonas: nPersonas,
    });
    setNTitle('');
    setNBody('');
    setNTip('');
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 md:py-12 space-y-8">
      <div className="space-y-4 border-b border-[#E2DFD7] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#4D5760] hover:text-[#14191D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Retour au profil
          </button>
          <div className="flex items-center gap-2 text-xs text-[#6C757D]">
            <span>{authUser.email}</span>
            <button
              type="button"
              onClick={onRefreshAdminData}
              disabled={cloudBusy}
              className="min-h-[36px] px-3 bg-white border border-[#E2DFD7] rounded-lg text-[#14191D] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cloudBusy ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
            <button
              type="button"
              onClick={onSignOutGoogle}
              className="min-h-[36px] px-3 bg-white border border-[#E2DFD7] rounded-lg text-[#7D2E24] cursor-pointer"
            >
              Déconnexion
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1C5D4E] mb-1">
              Administration · Base de données connectée
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-medium text-[#14191D]">
              Espace administrateur ESP
            </h1>
            <p className="text-xs text-[#6C757D] mt-1">
              Ajoutez vos formations, packs vidéo (avec liens YouTube/Khan Academy/etc.), encadreurs et conseils ciblés par profil.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EFEDE7] rounded-lg overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'overview' as const, label: 'Vue globale' },
              { id: 'courses' as const, label: 'Formations' },
              { id: 'packs' as const, label: 'Packs vidéo' },
              {
                id: 'profiles' as const,
                label:
                  pendingAppsCount > 0
                    ? `Profils & tuteurs (${pendingAppsCount})`
                    : 'Profils & tuteurs',
              },
              { id: 'news' as const, label: 'Actualités' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] px-3.5 py-1.5 text-sm font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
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

        {!cloudSeeded && (
          <div className="bg-[#E6EFEC] border border-[#1C5D4E]/25 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-[#14191D]">
              <span className="font-semibold">Première mise en ligne :</span> publiez le catalogue de départ (formations, packs vidéo, encadreurs et actualités) dans Firestore en un clic.
            </div>
            <button
              type="button"
              disabled={cloudBusy}
              onClick={onSeedCatalog}
              className="min-h-[42px] px-4 py-2 bg-[#1C5D4E] hover:bg-[#15483C] text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Publier le catalogue initial
            </button>
          </div>
        )}

        {cloudError && (
          <div className="text-xs text-[#7D2E24] bg-[#FDF4F3] border border-[#C97B70] rounded-xl px-4 py-3">
            {cloudError}
          </div>
        )}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Formations actives', value: state.practicalCourses.length },
              { label: 'Packs vidéo', value: state.videoPacks.length },
              { label: 'Demandes tuteurs', value: pendingAppsCount },
              { label: 'Réservations reçues', value: confirmedBookings.length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-[#E2DFD7] rounded-2xl p-5"
              >
                <div className="text-xs text-[#6C757D]">{stat.label}</div>
                <div className="font-mono text-3xl font-medium text-[#14191D] tabular-nums mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-xl font-medium text-[#14191D]">
                Séances réservées (cloud)
              </h2>
              {confirmedBookings.length > 0 ? (
                <ul className="divide-y divide-[#E2DFD7] text-xs">
                  {confirmedBookings.slice(0, 8).map((b) => (
                    <li key={b.id} className="py-2.5 flex justify-between gap-2">
                      <div>
                        <div className="text-[#14191D] font-medium">
                          {b.learnerName || 'Testeur'} → {b.tutorName}
                        </div>
                        <div className="text-[#6C757D] mt-0.5">
                          {b.slotLabel} · {b.format}
                        </div>
                        {b.paymentMethod && b.paymentRef && (
                          <div className="text-[11px] text-[#6C757D] mt-0.5 font-mono">
                            {getPaymentMethodMeta(b.paymentMethod)?.shortLabel ?? b.paymentMethod} ·{' '}
                            {b.paymentRef}
                            {b.paymentPhoneMasked ? ` · ${b.paymentPhoneMasked}` : ''}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-[#1C5D4E] tabular-nums shrink-0">
                        {formatFcfa(resolvePriceFcfa(b.priceFcfa, b.priceEur))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#4D5760]">
                  Aucune réservation enregistrée dans Firestore pour le moment.
                </p>
              )}
            </section>

            <section className="bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-xl font-medium text-[#14191D]">
                Derniers testeurs connectés
              </h2>
              {cloudMembers.length > 0 ? (
                <ul className="divide-y divide-[#E2DFD7] text-xs">
                  {cloudMembers.slice(0, 8).map((m) => (
                    <li key={m.uid} className="py-2.5 flex justify-between gap-2">
                      <div>
                        <div className="text-[#14191D] font-medium">{m.displayName}</div>
                        <div className="text-[#6C757D] mt-0.5">
                          {m.roleLabel}
                          {m.specialty ? ` · ${m.specialty}` : ''}
                        </div>
                      </div>
                      <span className="text-[#6C757D] tabular-nums shrink-0">
                        {m.enrolledCourseIds.length} cours · {m.diagnosticsCount} diag.
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#4D5760]">
                  Partagez le lien de l’application : chaque testeur connecté avec Google apparaîtra ici.
                </p>
              )}
            </section>
          </div>
        </div>
      )}

      {/* COURSES MANAGEMENT */}
      {tab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={submitCourse}
            className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Ajouter une formation
            </h2>
            <input
              type="text"
              required
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="Titre (ex : Comprendre les dérivées en maths)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={cDomain}
                onChange={(e) => setCDomain(e.target.value as CourseDomain)}
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              >
                {COURSE_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={cLevel}
                onChange={(e) => setCLevel(e.target.value as PracticalCourse['level'])}
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              >
                <option value="Débutant">Débutant</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Avancé">Avancé</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={cInstructor}
              onChange={(e) => setCInstructor(e.target.value)}
              placeholder="Nom du formateur"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={cHours}
                onChange={(e) => setCHours(e.target.value)}
                placeholder="Durée (ex : 12 h)"
                className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <input
                type="number"
                min={0}
                step={500}
                value={cPrice}
                onChange={(e) => setCPrice(Number(e.target.value))}
                placeholder="Prix (FCFA)"
                className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
              />
            </div>
            <input
              type="url"
              value={cVideoUrl}
              onChange={(e) => setCVideoUrl(e.target.value)}
              placeholder="Lien vidéo explicative (https://youtube.com/... ou Khan Academy)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <textarea
              rows={2}
              value={cSummary}
              onChange={(e) => setCSummary(e.target.value)}
              placeholder="Ce que l’apprenant va comprendre ou savoir faire"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <input
              type="text"
              value={cAudience}
              onChange={(e) => setCAudience(e.target.value)}
              placeholder="Public cible (ex : Élèves de Terminale, entrepreneurs)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <PersonaPicker
              selected={cPersonas}
              onToggle={(id) => togglePersona(cPersonas, setCPersonas, id)}
            />
            <label className="flex items-center gap-2 text-xs text-[#4D5760] cursor-pointer">
              <input
                type="checkbox"
                checked={cFeatured}
                onChange={(e) => setCFeatured(e.target.checked)}
                className="accent-[#1C5D4E] w-4 h-4"
              />
              Mettre « À la une » dans le catalogue
            </label>
            <button
              type="submit"
              disabled={cloudBusy}
              className="w-full min-h-[44px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" /> Publier la formation
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
            {state.practicalCourses.map((course) => (
              <div
                key={course.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#6C757D]">
                    <span className="text-[#1C5D4E] font-medium">{course.domain}</span> ·{' '}
                    {course.instructor} · {course.hoursLabel} ·{' '}
                    <span className="font-mono tabular-nums text-[#14191D]">
                      {formatFcfa(resolvePriceFcfa(course.priceFcfa, course.priceEur))}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#14191D] mt-0.5">
                    {course.title}
                  </div>
                  {safeExternalUrl(course.videoUrl) && (
                    <a
                      href={safeExternalUrl(course.videoUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#1C5D4E] hover:underline mt-1"
                    >
                      <ExternalLink className="w-3 h-3" /> Ressource vidéo liée
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <InlinePriceEditor
                    valueFcfa={resolvePriceFcfa(course.priceFcfa, course.priceEur)}
                    label="FCFA"
                    onSave={(nextFcfa) => onUpdateCoursePrice(course.id, nextFcfa)}
                  />
                  <button
                    type="button"
                    onClick={() => onToggleCourseFeatured(course.id)}
                    className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border cursor-pointer ${
                      course.featured
                        ? 'bg-[#E6EFEC] border-[#1C5D4E]/30 text-[#1C5D4E]'
                        : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#6C757D]'
                    }`}
                    aria-label="Mettre à la une"
                  >
                    <Star className={`w-4 h-4 ${course.featured ? 'fill-[#1C5D4E]' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCourse(course.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer"
                    aria-label="Supprimer la formation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIDEO PACKS MANAGEMENT */}
      {tab === 'packs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={submitPack}
            className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Ajouter un pack vidéo
            </h2>
            <input
              type="text"
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="Titre du pack (ex : Pack Maths Bac : Fonctions)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={pPillar}
                onChange={(e) => setPPillar(e.target.value as EspPillar)}
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              >
                <option value="apprendre">Apprendre à apprendre</option>
                <option value="faire">Apprendre à faire</option>
                <option value="creer">Apprendre à créer</option>
              </select>
              <select
                value={pLevel}
                onChange={(e) => setPLevel(e.target.value as VideoPack['level'])}
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              >
                <option value="Débutant">Débutant</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Complet">Complet</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={pInstructor}
              onChange={(e) => setPInstructor(e.target.value)}
              placeholder="Formateur / encadreur"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                value={pDuration}
                onChange={(e) => setPDuration(e.target.value)}
                placeholder="Durée"
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <input
                type="number"
                min={1}
                value={pVideosCount}
                onChange={(e) => setPVideosCount(Number(e.target.value))}
                placeholder="Nb vidéos"
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
              />
              <input
                type="number"
                min={0}
                step={500}
                value={pPrice}
                onChange={(e) => setPPrice(Number(e.target.value))}
                placeholder="Prix (FCFA)"
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
              />
            </div>
            <input
              type="url"
              value={pVideoUrl}
              onChange={(e) => setPVideoUrl(e.target.value)}
              placeholder="Lien playlist / vidéo principale (https://...)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <textarea
              rows={2}
              value={pSummary}
              onChange={(e) => setPSummary(e.target.value)}
              placeholder="Description du pack vidéo"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <textarea
              rows={3}
              value={pOutcomes}
              onChange={(e) => setPOutcomes(e.target.value)}
              placeholder="Chapitres / résultats (un par ligne)"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <PersonaPicker
              selected={pPersonas}
              onToggle={(id) => togglePersona(pPersonas, setPPersonas, id)}
            />
            <label className="flex items-center gap-2 text-xs text-[#4D5760] cursor-pointer">
              <input
                type="checkbox"
                checked={pIncludeTutor}
                onChange={(e) => setPIncludeTutor(e.target.checked)}
                className="accent-[#1C5D4E] w-4 h-4"
              />
              Inclut 1 séance découverte avec un encadreur
            </label>
            <button
              type="submit"
              disabled={cloudBusy}
              className="w-full min-h-[44px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" /> Publier le pack vidéo
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
            {state.videoPacks.map((pack) => (
              <div
                key={pack.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#6C757D]">
                    {pack.instructor} · {pack.videosCount} vidéos · {pack.totalDuration} ·{' '}
                    <span className="font-mono tabular-nums text-[#1C5D4E]">
                      {formatFcfa(resolvePriceFcfa(pack.priceFcfa, pack.priceEur))}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#14191D] mt-0.5">
                    {pack.title}
                  </div>
                  {safeExternalUrl(pack.videoUrl) && (
                    <a
                      href={safeExternalUrl(pack.videoUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#1C5D4E] hover:underline mt-1"
                    >
                      <ExternalLink className="w-3 h-3" /> Lien vidéo / playlist
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <InlinePriceEditor
                    valueFcfa={resolvePriceFcfa(pack.priceFcfa, pack.priceEur)}
                    label="FCFA"
                    onSave={(nextFcfa) => onUpdatePackPrice(pack.id, nextFcfa)}
                  />
                  <button
                    type="button"
                    onClick={() => onDeletePack(pack.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer shrink-0"
                    aria-label="Supprimer le pack vidéo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROFILES & TUTORS */}
      {tab === 'profiles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={submitTutor}
            className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Ajouter un profil tuteur
            </h2>
            <input
              type="text"
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Nom complet"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={tRole}
                onChange={(e) => setTRole(e.target.value)}
                placeholder="Spécialité"
                className="col-span-2 min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
              />
              <input
                type="number"
                min={0}
                step={500}
                value={tRate}
                onChange={(e) => setTRate(Number(e.target.value))}
                placeholder="FCFA/h"
                className="min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm font-mono tabular-nums"
              />
            </div>
            <input
              type="text"
              value={tFocus}
              onChange={(e) => setTFocus(e.target.value)}
              placeholder="Domaines (virgules)"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <textarea
              rows={2}
              value={tApproach}
              onChange={(e) => setTApproach(e.target.value)}
              placeholder="Présentation courte"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <button
              type="submit"
              disabled={cloudBusy}
              className="w-full min-h-[44px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" /> Créer le profil encadreur
            </button>
          </form>

          <div className="lg:col-span-7 space-y-6">
            {/* Tutor Account Applications Queue */}
            <div className="bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
              <div className="px-5 py-3.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14191D]">
                  Demandes de compte encadreur ({tutorApplications.length})
                </span>
                {pendingAppsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#FFFBEB] text-[#7A5908] text-[11px] font-medium">
                    {pendingAppsCount} à traiter
                  </span>
                )}
              </div>
              {tutorApplications.length > 0 ? (
                tutorApplications.map((app) => (
                  <TutorApplicationCard
                    key={app.id}
                    application={app}
                    busy={cloudBusy}
                    onReview={(status, agreedRateFcfa, adminNote) =>
                      onReviewTutorApplication(app, status, agreedRateFcfa, adminNote)
                    }
                    onDelete={() => onDeleteTutorApplication(app.id)}
                  />
                ))
              ) : (
                <div className="p-5 text-xs text-[#4D5760]">
                  Aucune demande de création de compte encadreur reçue pour le moment. Dès qu’un formateur remplit le formulaire, son dossier privé apparaîtra ici.
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
              <div className="px-5 py-3.5 text-xs font-semibold text-[#14191D]">
                Encadreurs & formateurs publiés ({state.mentors.length})
              </div>
              {state.mentors.map((mentor) => (
                <div
                  key={mentor.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#14191D]">{mentor.name}</div>
                    <div className="text-xs text-[#6C757D] mt-0.5">
                      {mentor.role} · {mentor.focusAreas.join(', ')}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <InlinePriceEditor
                      valueFcfa={resolvePriceFcfa(mentor.sessionRateFcfa, mentor.sessionRateEur)}
                      label="FCFA/h"
                      onSave={(nextFcfa) => onUpdateTutorRate(mentor.id, nextFcfa)}
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteTutor(mentor.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer"
                      aria-label="Retirer ce profil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
              <div className="px-5 py-3.5 text-xs font-semibold text-[#14191D]">
                Profils testeurs inscrits ({cloudMembers.length})
              </div>
              {cloudMembers.length > 0 ? (
                cloudMembers.map((m) => (
                  <div key={m.uid} className="p-5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="text-sm font-medium text-[#14191D]">{m.displayName}</div>
                      <div className="text-[#6C757D] mt-0.5">
                        {m.roleLabel}
                        {m.specialty ? ` · ${m.specialty}` : ''} · Rappel :{' '}
                        {m.notificationEnabled ? m.notificationTime : 'désactivé'}
                      </div>
                    </div>
                    <span className="font-mono text-[#1C5D4E] tabular-nums shrink-0">
                      {m.enrolledCourseIds.length} inscr.
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-5 text-xs text-[#4D5760]">
                  Aucun testeur inscrit pour le moment.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NEWS MANAGEMENT */}
      {tab === 'news' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={submitNews}
            className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-[#14191D]">
              Publier un conseil du matin
            </h2>
            <select
              value={nCat}
              onChange={(e) => setNCat(e.target.value as NewsCategory)}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            >
              {NEWS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder="Titre du conseil / actualité"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <textarea
              rows={3}
              required
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              placeholder="Contenu court et pratique"
              className="w-full p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <input
              type="text"
              value={nTip}
              onChange={(e) => setNTip(e.target.value)}
              placeholder="Action simple à faire aujourd’hui"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-sm"
            />
            <PersonaPicker
              selected={nPersonas}
              onToggle={(id) => togglePersona(nPersonas, setNPersonas, id)}
            />
            <button
              type="submit"
              disabled={cloudBusy}
              className="w-full min-h-[44px] bg-[#1C5D4E] hover:bg-[#15483C] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" /> Publier dans Actualités
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-2xl divide-y divide-[#E2DFD7]">
            {state.newsItems.map((item) => (
              <div key={item.id} className="p-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-[#6C757D]">
                    <span className="text-[#1C5D4E] font-medium">{item.category}</span> ·{' '}
                    {item.publishedLabel}
                  </div>
                  <div className="text-sm font-medium text-[#14191D] mt-0.5">
                    {item.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNews(item.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6C757D] hover:text-[#7D2E24] hover:bg-[#FDF4F3] cursor-pointer shrink-0"
                  aria-label="Supprimer l’actualité"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
