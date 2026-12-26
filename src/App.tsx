import { useState, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Home,
  Compass,
  BookOpen,
  Hammer,
  Users,
  User as UserIcon,
  Bell,
  X,
} from 'lucide-react';
import {
  AppRoute,
  CourseDomain,
  EspState,
  MentorProfile,
  NewsItem,
  TutorApplication,
  TutorBooking,
  VideoPack,
} from './types';
import {
  buildIsolatedUserState,
  exportEspStateJson,
  loadEspState,
  resetEspState,
  saveEspState,
} from './services/storage';
import {
  auth,
  isAdminUser,
  signInWithGoogle,
  signOutGoogle,
} from './services/firebase';
import {
  adminCreateCourse,
  adminCreateMentor,
  adminCreateNews,
  adminCreateVideoPack,
  adminDeleteCourse,
  adminDeleteMentor,
  adminDeleteNews,
  adminDeleteTutorApplication,
  adminDeleteVideoPack,
  adminFetchAllBookings,
  adminFetchMembers,
  adminFetchTutorApplications,
  adminReviewTutorApplication,
  adminSeedInitialCatalog,
  adminToggleCourseFeatured,
  adminUpdateCoursePrice,
  adminUpdateMentorRate,
  adminUpdateVideoPackPrice,
  cancelCloudBooking,
  classifyCloudError,
  CloudBooking,
  CloudUserMember,
  createCloudBooking,
  createTutorApplication,
  fetchPublicCatalog,
  fetchUserBookings,
  fetchUserMemberProfile,
  fetchUserTutorApplications,
  syncUserMemberProfile,
} from './services/espCloud';
import {
  getDailyTipForUser,
  getTodayKey,
  hasReachedPreferredTime,
} from './utils/personalization';
import { toEurApproxFromFcfa } from './utils/currency';
import { LandingView } from './views/LandingView';
import { HomeView } from './views/HomeView';
import { ExplorerView } from './views/ExplorerView';
import { LearnView } from './views/LearnView';
import { BuildView } from './views/BuildView';
import { CommunityView } from './views/CommunityView';
import { ProfileView } from './views/ProfileView';
import { NewsView } from './views/NewsView';
import { AdminView } from './views/AdminView';
import { OnboardingModal } from './views/OnboardingModal';
import { AiCompanionDrawer } from './components/AiCompanionDrawer';
import { BookingModal } from './components/BookingModal';
import { TutorStudioModal } from './components/TutorStudioModal';

const DESKTOP_NAV: { id: AppRoute; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'learn', label: 'Apprendre' },
  { id: 'build', label: 'Construire' },
  { id: 'community', label: 'Communauté' },
];

const MOBILE_TABS: { id: AppRoute; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'explorer', label: 'Explorer', icon: Compass },
  { id: 'learn', label: 'Apprendre', icon: BookOpen },
  { id: 'build', label: 'Construire', icon: Hammer },
  { id: 'community', label: 'Collectif', icon: Users },
];

export default function App() {
  const [state, setState] = useState<EspState>(() => loadEspState());
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#admin') return 'admin';
    return loadEspState().hasSeenLanding ? 'home' : 'landing';
  });
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState<string | undefined>(undefined);
  const [startQuizTrigger, setStartQuizTrigger] = useState(false);
  const [bookingTutor, setBookingTutor] = useState<MentorProfile | null>(null);
  const [bookingDiagSummary, setBookingDiagSummary] = useState<string | undefined>(undefined);
  const [bookingNote, setBookingNote] = useState<string | undefined>(undefined);
  const [tutorStudioOpen, setTutorStudioOpen] = useState(false);
  const [learnDomain, setLearnDomain] = useState<CourseDomain | null>(null);

  // Firebase Auth & Cloud MVP state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSeeded, setCloudSeeded] = useState(true);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudBookings, setCloudBookings] = useState<CloudBooking[]>([]);
  const [cloudMembers, setCloudMembers] = useState<CloudUserMember[]>([]);
  const [myTutorApplications, setMyTutorApplications] = useState<TutorApplication[]>([]);
  const [cloudTutorApplications, setCloudTutorApplications] = useState<TutorApplication[]>([]);
  const [dailyTipBanner, setDailyTipBanner] = useState<NewsItem | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const promptedOnboardingUidRef = useRef<string | null>(null);
  const authRequestIdRef = useRef(0);
  const activeUidRef = useRef<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const isAdmin = isAdminUser(authUser);

  const pushUserSummary = useCallback((nextState: EspState, user: User | null) => {
    if (!user || !user.emailVerified) return;
    void syncUserMemberProfile({
      uid: user.uid,
      displayName: user.displayName || nextState.profile.name,
      roleLabel: nextState.profile.roleLabel,
      persona: nextState.profile.persona,
      specialty: nextState.profile.specialty,
      goal: nextState.profile.goal,
      weeklyHours: nextState.profile.weeklyHours,
      enrolledCourseIds: nextState.enrolledCourseIds,
      unlockedPackIds: nextState.unlockedPackIds,
      diagnosticsCount: nextState.diagnostics.length,
      notificationEnabled: nextState.notificationPrefs.enabled,
      notificationTime: nextState.notificationPrefs.time,
      notificationTopics: nextState.notificationPrefs.topics,
    }).catch(() => undefined);
  }, []);

  const loadCatalogFromCloud = useCallback(async (forceRefresh = false) => {
    try {
      const { courses, videoPacks, mentors, news } = await fetchPublicCatalog({ forceRefresh });
      const hasAny =
        courses.length > 0 || videoPacks.length > 0 || mentors.length > 0 || news.length > 0;
      setCloudSeeded(hasAny);
      if (hasAny) {
        setState((prev) => ({
          ...prev,
          practicalCourses: courses.length > 0 ? courses : prev.practicalCourses,
          videoPacks: videoPacks.length > 0 ? videoPacks : prev.videoPacks,
          mentors: mentors.length > 0 ? mentors : prev.mentors,
          newsItems: news.length > 0 ? news : prev.newsItems,
        }));
      }
    } catch {
      // Keep local starter catalog visible if offline or restricted
    }
  }, []);

  const loadAdminCloudData = useCallback(async () => {
    setCloudBusy(true);
    setCloudError(null);
    try {
      const [bookingsRes, membersRes, appsRes] = await Promise.allSettled([
        adminFetchAllBookings(),
        adminFetchMembers(),
        adminFetchTutorApplications(),
      ]);
      if (bookingsRes.status === 'fulfilled') setCloudBookings(bookingsRes.value);
      if (membersRes.status === 'fulfilled') setCloudMembers(membersRes.value);
      if (appsRes.status === 'fulfilled') setCloudTutorApplications(appsRes.value);
      if (
        bookingsRes.status === 'rejected' ||
        membersRes.status === 'rejected' ||
        appsRes.status === 'rejected'
      ) {
        const firstErr =
          (bookingsRes.status === 'rejected' && bookingsRes.reason) ||
          (membersRes.status === 'rejected' && membersRes.reason) ||
          (appsRes.status === 'rejected' && appsRes.reason);
        setCloudError(
          classifyCloudError(
            firstErr,
            'Certaines données n’ont pas pu être rafraîchies depuis Firestore.',
          ),
        );
      }
      await loadCatalogFromCloud(true);
    } catch (err) {
      setCloudError(
        classifyCloudError(err, 'Impossible de rafraîchir toutes les données depuis Firestore.'),
      );
    } finally {
      setCloudBusy(false);
    }
  }, [loadCatalogFromCloud]);

  useEffect(() => {
    void loadCatalogFromCloud();
  }, [loadCatalogFromCloud]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const requestId = ++authRequestIdRef.current;
      const nextUid = user && user.emailVerified ? user.uid : null;
      const prevUid = activeUidRef.current;

      setAuthUser(user);
      setAuthReady(true);
      setAuthError(null);

      // Strictly isolate local workspace when switching accounts or signing out
      if (prevUid !== nextUid) {
        activeUidRef.current = nextUid;
        setState((prev) => buildIsolatedUserState(nextUid, prev));
        setDailyTipBanner(null);
        setCloudNotice(null);
      }

      if (!user || !user.emailVerified) {
        setCloudBookings([]);
        setCloudMembers([]);
        setMyTutorApplications([]);
        setCloudTutorApplications([]);
        return;
      }

      // Load user's profile, bookings & tutor applications independently
      const [memberRes, bookingsRes, appsRes] = await Promise.allSettled([
        fetchUserMemberProfile(user.uid),
        fetchUserBookings(user.uid),
        fetchUserTutorApplications(user.uid),
      ]);

      // Ignore stale response if user signed out or switched accounts mid-flight
      if (authRequestIdRef.current !== requestId) return;

      const myBookings = bookingsRes.status === 'fulfilled' ? bookingsRes.value : [];
      const myApps = appsRes.status === 'fulfilled' ? appsRes.value : [];
      setMyTutorApplications(myApps);

      if (memberRes.status === 'fulfilled' && memberRes.value) {
        const member = memberRes.value;
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            name: member.displayName || user.displayName || prev.profile.name,
            roleLabel: member.roleLabel || prev.profile.roleLabel,
            persona: member.persona ?? prev.profile.persona,
            specialty: member.specialty ?? prev.profile.specialty,
            goal: member.goal ?? prev.profile.goal,
            weeklyHours: member.weeklyHours || prev.profile.weeklyHours,
          },
          enrolledCourseIds: member.enrolledCourseIds,
          unlockedPackIds: member.unlockedPackIds,
          notificationPrefs: {
            enabled: member.notificationEnabled,
            time: member.notificationTime,
            topics:
              member.notificationTopics.length > 0
                ? member.notificationTopics
                : prev.notificationPrefs.topics,
          },
          bookings: bookingsRes.status === 'fulfilled' ? myBookings : prev.bookings,
        }));
      } else if (memberRes.status === 'fulfilled' && !memberRes.value) {
        // Brand-new account: seed their profile with isolated defaults (never another user's data)
        const isolatedDefaults = buildIsolatedUserState(user.uid, stateRef.current);
        const seededProfileState: EspState = {
          ...isolatedDefaults,
          profile: {
            ...isolatedDefaults.profile,
            name: user.displayName || isolatedDefaults.profile.name,
          },
          bookings: myBookings,
        };
        setState(seededProfileState);
        pushUserSummary(seededProfileState, user);
        const isOpeningAdminHash =
          typeof window !== 'undefined' && window.location.hash === '#admin' && isAdminUser(user);
        if (!isOpeningAdminHash && promptedOnboardingUidRef.current !== user.uid) {
          promptedOnboardingUidRef.current = user.uid;
          setOnboardingOpen(true);
        }
      } else if (bookingsRes.status === 'fulfilled' && myBookings.length > 0) {
        setState((prev) => ({ ...prev, bookings: myBookings }));
      }

      if (memberRes.status === 'rejected' || bookingsRes.status === 'rejected') {
        const err =
          (memberRes.status === 'rejected' && memberRes.reason) ||
          (bookingsRes.status === 'rejected' && bookingsRes.reason);
        setCloudNotice(
          classifyCloudError(
            err,
            'Synchronisation cloud partielle. Vos données locales restent disponibles.',
          ),
        );
      }

      if (isAdminUser(user) && authRequestIdRef.current === requestId) {
        void loadAdminCloudData();
      }
    });
    return () => unsub();
  }, [loadAdminCloudData, pushUserSummary]);

  // Operational daily personalized tip scheduler (runs on mount + every 60s, scoped per user)
  useEffect(() => {
    const checkAndDeliverDailyTip = () => {
      const current = stateRef.current;
      if (!current.notificationPrefs.enabled) return;
      if (!hasReachedPreferredTime(current.notificationPrefs.time)) return;

      const tipScope = activeUidRef.current ?? 'guest';
      const dailyTipStorageKey = `esp_last_daily_tip_date:${tipScope}`;
      const todayKey = getTodayKey();
      try {
        if (window.localStorage.getItem(dailyTipStorageKey) === todayKey) return;
      } catch {
        return;
      }

      const tip = getDailyTipForUser(
        current.newsItems,
        current.profile,
        current.notificationPrefs,
      );
      if (!tip) return;

      try {
        window.localStorage.setItem(dailyTipStorageKey, todayKey);
      } catch {
        // Ignore storage quota issues
      }

      setDailyTipBanner(tip);

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          try {
            new Notification(tip.morningLine, {
              body: tip.title,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Silent fallback to in-app banner above
          }
        }
      }
    };

    checkAndDeliverDailyTip();
    const timer = window.setInterval(checkAndDeliverDailyTip, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'La fenêtre de connexion Google a été bloquée par votre navigateur. Autorisez les pop-ups puis réessayez.',
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError(
          'Connexion réseau instable. Vérifiez votre accès Internet puis réessayez de vous connecter.',
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError(
          'Trop de tentatives récentes. Patientez quelques instants avant de réessayer.',
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Connexion Google annulée.');
      } else {
        setAuthError('Impossible de finaliser la connexion Google. Veuillez réessayer.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutGoogle();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleOpenBooking = useCallback(
    (tutor: MentorProfile, diagnosticSummary?: string, defaultNote?: string) => {
      setBookingTutor(tutor);
      setBookingDiagSummary(diagnosticSummary);
      setBookingNote(defaultNote);
    },
    [],
  );

  const handleConfirmBooking = useCallback(
    (booking: TutorBooking) => {
      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
      }));
      if (authUser && authUser.emailVerified) {
        void createCloudBooking(booking, authUser.displayName || stateRef.current.profile.name)
          .then(() => {
            if (isAdmin) void loadAdminCloudData();
          })
          .catch((err) => {
            setCloudNotice(
              classifyCloudError(
                err,
                'Votre réservation est conservée localement, mais la sauvegarde cloud a échoué.',
              ),
            );
          });
      }
    },
    [authUser, isAdmin, loadAdminCloudData],
  );

  const handleSubmitTutorApplication = useCallback(
    async (
      application: Omit<
        TutorApplication,
        'userId' | 'status' | 'createdAt' | 'updatedAt' | 'agreedRateFcfa' | 'adminNote'
      >,
    ) => {
      const created = await createTutorApplication(application);
      setMyTutorApplications((prev) => [created, ...prev]);
      if (isAdmin) {
        setCloudTutorApplications((prev) => [created, ...prev]);
      }
    },
    [isAdmin],
  );

  // Debounced per-user local persistence so rapid interactions stay fluid on mobile
  useEffect(() => {
    const uidToSave = activeUidRef.current;
    const timer = window.setTimeout(() => {
      saveEspState(state, uidToSave);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  const navigate = useCallback((target: AppRoute) => {
    setRoute(target);
    if (target !== 'landing') {
      setState((prev) => (prev.hasSeenLanding ? prev : { ...prev, hasSeenLanding: true }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenDiagnostic = useCallback(() => {
    setStartQuizTrigger(true);
    navigate('explorer');
  }, [navigate]);

  const handleOpenAi = useCallback((prompt?: string) => {
    setAiPrompt(prompt);
    setAiOpen(true);
  }, []);

  const handleQuizStarted = useCallback(() => {
    setStartQuizTrigger(false);
  }, []);

  const isLanding = route === 'landing';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#14191D]">
      {/* Top Bar — strictly 3 zones on desktop, compact 52px on mobile */}
      <header className="sticky top-0 z-30 h-[52px] md:h-[68px] bg-[#F7F6F2]/92 backdrop-blur-md border-b border-[#E2DFD7]">
        <div className="max-w-7xl mx-auto h-full px-5 md:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigate(isLanding ? 'landing' : 'home')}
            className="font-display text-xl md:text-2xl font-semibold tracking-tight text-[#14191D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ESP
          </button>

          {/* Zone 2: 5 concise single-line text nav links (desktop) */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Navigation principale"
          >
            {DESKTOP_NAV.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#14191D] border-[#1C5D4E]'
                      : 'text-[#4D5760] border-transparent hover:text-[#14191D]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {isLanding ? (
              <button
                type="button"
                onClick={handleOpenDiagnostic}
                className="min-h-[40px] px-4 py-2 bg-[#14191D] hover:bg-[#262e34] text-white text-xs md:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Diagnostic
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className={`min-h-[40px] px-3.5 py-2 text-xs md:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer border ${
                  route === 'profile' || route === 'admin'
                    ? 'bg-[#14191D] text-white border-[#14191D]'
                    : 'bg-white text-[#14191D] border-[#E2DFD7] hover:border-[#14191D]/40'
                }`}
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{authUser ? 'Compte' : 'Profil'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Dismissible in-app daily tip notification banner (non-sticky) */}
      {dailyTipBanner && !isLanding && (
        <div
          role="status"
          className="bg-[#EEF4F1] border-b border-[#D2E2DA] px-5 md:px-10 py-3"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#1C5D4E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1C5D4E]">
                  Votre conseil du jour · {dailyTipBanner.morningLine}
                </p>
                <p className="text-sm text-[#14191D] truncate">
                  {dailyTipBanner.title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDailyTipBanner(null);
                  navigate('news');
                }}
                className="min-h-[36px] px-3 py-1.5 bg-[#1C5D4E] hover:bg-[#164b3f] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Lire le conseil
              </button>
              <button
                type="button"
                onClick={() => setDailyTipBanner(null)}
                aria-label="Fermer la notification du conseil du jour"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#D2E2DA] bg-white text-[#4D5760] hover:text-[#14191D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dismissible cloud sync notice (offline / quota / transient error) */}
      {cloudNotice && !isLanding && (
        <div
          role="alert"
          className="bg-[#FDF4EC] border-b border-[#EED2B8] px-5 md:px-10 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <p className="text-xs text-[#7D4A1F] leading-relaxed">{cloudNotice}</p>
            <button
              type="button"
              onClick={() => setCloudNotice(null)}
              aria-label="Fermer l’avis de synchronisation"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#7D4A1F] hover:bg-[#F5E4D3] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${isLanding ? '' : 'pb-20 md:pb-8'}`}>
        {route === 'landing' && (
          <LandingView
            onStartDiagnostic={handleOpenDiagnostic}
            onEnterApp={(target) => navigate(target ?? 'home')}
          />
        )}

        {route === 'home' && (
          <HomeView
            state={state}
            onNavigate={navigate}
            onOpenDiagnostic={handleOpenDiagnostic}
            onToggleObjective={(id) =>
              setState((prev) => ({
                ...prev,
                objectives: prev.objectives.map((o) =>
                  o.id === id ? { ...o, done: !o.done } : o,
                ),
              }))
            }
            onSaveDeclicReflection={(declicId, text) =>
              setState((prev) => ({
                ...prev,
                declicReflections: { ...prev.declicReflections, [declicId]: text },
              }))
            }
            onOpenAi={handleOpenAi}
            onOpenOnboarding={() => setOnboardingOpen(true)}
          />
        )}

        {route === 'explorer' && (
          <ExplorerView
            state={state}
            startInQuiz={startQuizTrigger}
            onQuizStarted={handleQuizStarted}
            onSaveDiagnostic={(diag) =>
              setState((prev) => {
                const next: EspState = {
                  ...prev,
                  diagnostics: [diag, ...prev.diagnostics],
                  profile: {
                    ...prev.profile,
                    weeklyHours: diag.context.weeklyHours,
                    constraints: diag.context.mainConstraint || prev.profile.constraints,
                    currentFocus: diag.context.currentAspiration || prev.profile.currentFocus,
                    declaredCapabilities:
                      diag.declaredCapabilities.length > 0
                        ? diag.declaredCapabilities
                        : prev.profile.declaredCapabilities,
                  },
                };
                pushUserSummary(next, authUser);
                return next;
              })
            }
            onUpdateDiagnosticAi={(diagId, aiSynthesis) =>
              setState((prev) => ({
                ...prev,
                diagnostics: prev.diagnostics.map((d) =>
                  d.id === diagId ? { ...d, aiSynthesis } : d,
                ),
              }))
            }
            onTogglePossibility={(trackId) =>
              setState((prev) => {
                const exists = prev.selectedPossibilityIds.includes(trackId);
                return {
                  ...prev,
                  selectedPossibilityIds: exists
                    ? prev.selectedPossibilityIds.filter((id) => id !== trackId)
                    : [...prev.selectedPossibilityIds, trackId],
                };
              })
            }
            onOpenAi={handleOpenAi}
            onBookTutor={(tutor, diagSummary) => handleOpenBooking(tutor, diagSummary)}
          />
        )}

        {route === 'learn' && (
          <LearnView
            state={state}
            initialDomain={learnDomain}
            onDomainConsumed={() => setLearnDomain(null)}
            onToggleLesson={(lessonId) =>
              setState((prev) => {
                const exists = prev.learning.completedLessons.includes(lessonId);
                return {
                  ...prev,
                  learning: {
                    ...prev.learning,
                    completedLessons: exists
                      ? prev.learning.completedLessons.filter((id) => id !== lessonId)
                      : [...prev.learning.completedLessons, lessonId],
                  },
                };
              })
            }
            onToggleExercise={(exerciseId) =>
              setState((prev) => {
                const exists = prev.learning.completedExercises.includes(exerciseId);
                return {
                  ...prev,
                  learning: {
                    ...prev.learning,
                    completedExercises: exists
                      ? prev.learning.completedExercises.filter((id) => id !== exerciseId)
                      : [...prev.learning.completedExercises, exerciseId],
                  },
                };
              })
            }
            onMarkCheckPassed={(moduleId) =>
              setState((prev) => ({
                ...prev,
                learning: {
                  ...prev.learning,
                  passedChecks: prev.learning.passedChecks.includes(moduleId)
                    ? prev.learning.passedChecks
                    : [...prev.learning.passedChecks, moduleId],
                },
              }))
            }
            onSaveNote={(moduleId, text) =>
              setState((prev) => ({
                ...prev,
                learning: {
                  ...prev.learning,
                  personalNotes: { ...prev.learning.personalNotes, [moduleId]: text },
                },
              }))
            }
            onUnlockPack={(packId) =>
              setState((prev) => {
                const next: EspState = {
                  ...prev,
                  unlockedPackIds: prev.unlockedPackIds.includes(packId)
                    ? prev.unlockedPackIds
                    : [...prev.unlockedPackIds, packId],
                };
                pushUserSummary(next, authUser);
                return next;
              })
            }
            onToggleChapter={(chapterId) =>
              setState((prev) => {
                const exists = prev.watchedChapterIds.includes(chapterId);
                return {
                  ...prev,
                  watchedChapterIds: exists
                    ? prev.watchedChapterIds.filter((id) => id !== chapterId)
                    : [...prev.watchedChapterIds, chapterId],
                };
              })
            }
            onToggleEnrollCourse={(courseId) =>
              setState((prev) => {
                const exists = prev.enrolledCourseIds.includes(courseId);
                const next: EspState = {
                  ...prev,
                  enrolledCourseIds: exists
                    ? prev.enrolledCourseIds.filter((id) => id !== courseId)
                    : [...prev.enrolledCourseIds, courseId],
                };
                pushUserSummary(next, authUser);
                return next;
              })
            }
            onBookTutor={handleOpenBooking}
            onOpenTutorStudio={() => setTutorStudioOpen(true)}
            onOpenAi={handleOpenAi}
          />
        )}

        {route === 'build' && (
          <BuildView
            state={state}
            onToggleObjective={(id) =>
              setState((prev) => ({
                ...prev,
                objectives: prev.objectives.map((o) =>
                  o.id === id ? { ...o, done: !o.done } : o,
                ),
              }))
            }
            onAddObjective={(obj) =>
              setState((prev) => ({ ...prev, objectives: [obj, ...prev.objectives] }))
            }
            onDeleteObjective={(id) =>
              setState((prev) => ({
                ...prev,
                objectives: prev.objectives.filter((o) => o.id !== id),
              }))
            }
            onAddProject={(proj) =>
              setState((prev) => ({ ...prev, projects: [proj, ...prev.projects] }))
            }
            onToggleMilestone={(projectId, milestoneId) =>
              setState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === projectId
                    ? {
                        ...p,
                        milestones: p.milestones.map((m) =>
                          m.id === milestoneId ? { ...m, done: !m.done } : m,
                        ),
                      }
                    : p,
                ),
              }))
            }
            onUpdateProjectStage={(projectId, stage) =>
              setState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) =>
                  p.id === projectId ? { ...p, stage } : p,
                ),
              }))
            }
            onAddPortfolio={(item) =>
              setState((prev) => ({ ...prev, portfolio: [item, ...prev.portfolio] }))
            }
          />
        )}

        {route === 'community' && (
          <CommunityView
            state={state}
            onAddPost={(post) =>
              setState((prev) => ({
                ...prev,
                communityPosts: [post, ...prev.communityPosts],
              }))
            }
            onAddReply={(postId, text) =>
              setState((prev) => ({
                ...prev,
                communityPosts: prev.communityPosts.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        replies: [
                          ...p.replies,
                          {
                            id: `rep-${Date.now()}`,
                            author: prev.profile.name,
                            role: prev.profile.roleLabel,
                            text,
                            createdAt: 'À l’instant',
                          },
                        ],
                      }
                    : p,
                ),
              }))
            }
            onToggleInterest={(postId) =>
              setState((prev) => ({
                ...prev,
                communityPosts: prev.communityPosts.map((p) =>
                  p.id === postId
                    ? { ...p, interestedCount: p.interestedCount + 1 }
                    : p,
                ),
              }))
            }
            onBookTutor={(tutor) => handleOpenBooking(tutor)}
            onOpenTutorStudio={() => setTutorStudioOpen(true)}
          />
        )}

        {route === 'news' && (
          <NewsView
            state={state}
            onUpdatePrefs={(notificationPrefs) =>
              setState((prev) => {
                const next: EspState = { ...prev, notificationPrefs };
                pushUserSummary(next, authUser);
                return next;
              })
            }
            onExploreDomain={(domain) => {
              if (domain) setLearnDomain(domain);
              navigate('learn');
            }}
            onOpenOnboarding={() => setOnboardingOpen(true)}
          />
        )}

        {route === 'profile' && (
          <ProfileView
            state={state}
            authUser={authUser}
            isAdmin={isAdmin}
            authBusy={authBusy}
            authError={authError}
            latestTutorApplication={myTutorApplications[0]}
            onSignInGoogle={handleSignInGoogle}
            onSignOutGoogle={handleSignOutGoogle}
            onEditOnboarding={() => setOnboardingOpen(true)}
            onCancelBooking={(bookingId) => {
              setState((prev) => ({
                ...prev,
                bookings: prev.bookings.map((b) =>
                  b.id === bookingId ? { ...b, status: 'Annulée' } : b,
                ),
              }));
              if (authUser && authUser.emailVerified) {
                void cancelCloudBooking(bookingId).catch(() => undefined);
              }
            }}
            onOpenTutorStudio={() => setTutorStudioOpen(true)}
            onOpenAdmin={() => navigate('admin')}
            onExportJson={() => exportEspStateJson(state)}
            onResetState={() => {
              const fresh = resetEspState(activeUidRef.current);
              setState(fresh);
              setRoute('landing');
            }}
            onNavigate={navigate}
          />
        )}

        {route === 'admin' && (
          <AdminView
            state={state}
            authUser={authUser}
            authReady={authReady}
            isAdmin={isAdmin}
            authBusy={authBusy}
            authError={authError}
            cloudSeeded={cloudSeeded}
            cloudBusy={cloudBusy}
            cloudError={cloudError}
            cloudBookings={cloudBookings}
            cloudMembers={cloudMembers}
            tutorApplications={cloudTutorApplications}
            onSignInGoogle={handleSignInGoogle}
            onSignOutGoogle={handleSignOutGoogle}
            onSeedCatalog={async () => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminSeedInitialCatalog(
                  state.practicalCourses,
                  state.videoPacks,
                  state.mentors,
                  state.newsItems,
                );
                setCloudSeeded(true);
                await loadAdminCloudData();
              } catch {
                setCloudError('Échec de la publication initiale du catalogue.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onRefreshAdminData={loadAdminCloudData}
            onBack={() => navigate('profile')}
            onAddCourse={async (course) => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminCreateCourse(course);
                setState((prev) => ({
                  ...prev,
                  practicalCourses: [course, ...prev.practicalCourses],
                }));
                setCloudSeeded(true);
              } catch {
                setCloudError('Impossible d’enregistrer cette formation dans Firestore.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onToggleCourseFeatured={async (id) => {
              const target = state.practicalCourses.find((c) => c.id === id);
              if (!target) return;
              try {
                await adminToggleCourseFeatured(id, !target.featured);
                setState((prev) => ({
                  ...prev,
                  practicalCourses: prev.practicalCourses.map((c) =>
                    c.id === id ? { ...c, featured: !c.featured } : c,
                  ),
                }));
              } catch {
                setCloudError('Impossible de modifier le statut À la une.');
              }
            }}
            onUpdateCoursePrice={async (id, priceFcfa) => {
              setState((prev) => ({
                ...prev,
                practicalCourses: prev.practicalCourses.map((c) =>
                  c.id === id
                    ? {
                        ...c,
                        priceFcfa,
                        priceEur: toEurApproxFromFcfa(priceFcfa),
                      }
                    : c,
                ),
              }));
              try {
                await adminUpdateCoursePrice(id, priceFcfa);
              } catch {
                setCloudError('Impossible de mettre à jour le prix de cette formation.');
              }
            }}
            onDeleteCourse={async (id) => {
              try {
                await adminDeleteCourse(id);
                setState((prev) => ({
                  ...prev,
                  practicalCourses: prev.practicalCourses.filter((c) => c.id !== id),
                  enrolledCourseIds: prev.enrolledCourseIds.filter((cid) => cid !== id),
                }));
              } catch {
                setCloudError('Impossible de supprimer cette formation.');
              }
            }}
            onAddPack={async (pack: VideoPack) => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminCreateVideoPack(pack);
                setState((prev) => ({
                  ...prev,
                  videoPacks: [pack, ...prev.videoPacks],
                }));
                setCloudSeeded(true);
              } catch {
                setCloudError('Impossible d’enregistrer ce pack vidéo dans Firestore.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onUpdatePackPrice={async (id, priceFcfa) => {
              setState((prev) => ({
                ...prev,
                videoPacks: prev.videoPacks.map((p) =>
                  p.id === id
                    ? {
                        ...p,
                        priceFcfa,
                        priceEur: toEurApproxFromFcfa(priceFcfa),
                      }
                    : p,
                ),
              }));
              try {
                await adminUpdateVideoPackPrice(id, priceFcfa);
              } catch {
                setCloudError('Impossible de mettre à jour le prix de ce pack vidéo.');
              }
            }}
            onDeletePack={async (id: string) => {
              try {
                await adminDeleteVideoPack(id);
                setState((prev) => ({
                  ...prev,
                  videoPacks: prev.videoPacks.filter((p) => p.id !== id),
                  unlockedPackIds: prev.unlockedPackIds.filter((pid) => pid !== id),
                }));
              } catch {
                setCloudError('Impossible de supprimer ce pack vidéo.');
              }
            }}
            onAddTutor={async (tutor) => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminCreateMentor(tutor);
                setState((prev) => ({
                  ...prev,
                  mentors: [tutor, ...prev.mentors],
                }));
                setCloudSeeded(true);
              } catch {
                setCloudError('Impossible d’ajouter ce profil encadreur.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onDeleteTutor={async (id) => {
              try {
                await adminDeleteMentor(id);
                setState((prev) => ({
                  ...prev,
                  mentors: prev.mentors.filter((m) => m.id !== id),
                }));
              } catch {
                setCloudError('Impossible de supprimer ce profil encadreur.');
              }
            }}
            onUpdateTutorRate={async (id, rateFcfa) => {
              setState((prev) => ({
                ...prev,
                mentors: prev.mentors.map((m) =>
                  m.id === id
                    ? {
                        ...m,
                        sessionRateFcfa: rateFcfa,
                        sessionRateEur: toEurApproxFromFcfa(rateFcfa),
                      }
                    : m,
                ),
              }));
              try {
                await adminUpdateMentorRate(id, rateFcfa);
              } catch {
                setCloudError('Impossible de mettre à jour ce tarif.');
              }
            }}
            onReviewTutorApplication={async (application, status, agreedRateFcfa, adminNote) => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminReviewTutorApplication(application.id, {
                  status,
                  agreedRateFcfa,
                  adminNote,
                });
                setCloudTutorApplications((prev) =>
                  prev.map((a) =>
                    a.id === application.id
                      ? { ...a, status, agreedRateFcfa, adminNote }
                      : a,
                  ),
                );
                setMyTutorApplications((prev) =>
                  prev.map((a) =>
                    a.id === application.id
                      ? { ...a, status, agreedRateFcfa, adminNote }
                      : a,
                  ),
                );
                if (status === 'Approuvée') {
                  const mentorId = `mentor-app-${application.id}`;
                  const publishedTutor: MentorProfile = {
                    id: mentorId,
                    name: application.applicantName,
                    role: application.specialty,
                    focusAreas:
                      application.focusAreas.length > 0
                        ? application.focusAreas
                        : ['Accompagnement'],
                    approach: application.bio,
                    availability: application.availability || 'Sur rendez-vous',
                    sessionRateFcfa: agreedRateFcfa,
                    sessionRateEur: toEurApproxFromFcfa(agreedRateFcfa),
                    discoveryFree: true,
                    experienceYears: 2,
                    nextSlots:
                      application.nextSlots.length > 0
                        ? application.nextSlots
                        : ['Sur rendez-vous'],
                  };
                  await adminCreateMentor(publishedTutor);
                  setState((prev) => {
                    const exists = prev.mentors.some((m) => m.id === mentorId);
                    return {
                      ...prev,
                      mentors: exists
                        ? prev.mentors.map((m) => (m.id === mentorId ? publishedTutor : m))
                        : [publishedTutor, ...prev.mentors],
                    };
                  });
                }
              } catch {
                setCloudError('Impossible de mettre à jour cette demande encadreur.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onDeleteTutorApplication={async (id) => {
              try {
                await adminDeleteTutorApplication(id);
                setCloudTutorApplications((prev) => prev.filter((a) => a.id !== id));
                setMyTutorApplications((prev) => prev.filter((a) => a.id !== id));
              } catch {
                setCloudError('Impossible de supprimer cette demande.');
              }
            }}
            onAddNews={async (item) => {
              setCloudBusy(true);
              setCloudError(null);
              try {
                await adminCreateNews(item);
                setState((prev) => ({
                  ...prev,
                  newsItems: [item, ...prev.newsItems],
                }));
                setCloudSeeded(true);
              } catch {
                setCloudError('Impossible de publier cette actualité.');
              } finally {
                setCloudBusy(false);
              }
            }}
            onDeleteNews={async (id) => {
              try {
                await adminDeleteNews(id);
                setState((prev) => ({
                  ...prev,
                  newsItems: prev.newsItems.filter((n) => n.id !== id),
                }));
              } catch {
                setCloudError('Impossible de supprimer cette actualité.');
              }
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (desktop / landing) */}
      <footer
        className={`border-t border-[#E2DFD7] bg-white ${
          isLanding ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 md:px-10 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6C757D]">
          <div>
            <span className="font-display text-sm font-medium text-[#14191D] mr-2">
              ESP
            </span>
            Humain d’abord. Systèmes ensuite.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('explorer')}
              className="hover:text-[#14191D] cursor-pointer"
            >
              Diagnostic Synapter
            </button>
            <button
              type="button"
              onClick={() => navigate('learn')}
              className="hover:text-[#14191D] cursor-pointer"
            >
              100% Academy
            </button>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="hover:text-[#14191D] cursor-pointer"
            >
              Actualités
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-[#14191D] cursor-pointer"
            >
              {isAdmin ? 'Administration' : 'Accès Admin'}
            </button>
            <button
              type="button"
              onClick={() => handleOpenAi()}
              className="hover:text-[#14191D] cursor-pointer"
            >
              Accompagnateur IA
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px — combined with 52px top bar = 108px < 13% of 844px) */}
      {!isLanding && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#E2DFD7] grid grid-cols-5 items-center"
          aria-label="Navigation mobile"
        >
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-[#1C5D4E]' : 'text-[#6C757D]'
                }`}
              >
                <Icon className="w-[19px] h-[19px] stroke-[1.75]" />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Subtle Floating Transversal AI Trigger (desktop workspace) */}
      {!isLanding && !aiOpen && (
        <button
          type="button"
          onClick={() => handleOpenAi()}
          className="hidden md:flex fixed bottom-6 right-6 z-20 min-h-[48px] px-4 py-2.5 bg-[#14191D] hover:bg-[#1C5D4E] text-white text-sm font-medium rounded-full shadow-lg items-center gap-2 transition-colors cursor-pointer"
          aria-label="Ouvrir l’accompagnateur IA"
        >
          <Compass className="w-4 h-4" />
          Accompagnateur IA
        </button>
      )}

      <OnboardingModal
        open={onboardingOpen}
        initialProfile={state.profile}
        initialNotificationPrefs={state.notificationPrefs}
        authUser={authUser}
        authBusy={authBusy}
        onSignInGoogle={handleSignInGoogle}
        onClose={() => setOnboardingOpen(false)}
        onComplete={(updated, updatedPrefs, goToDiagnostic) => {
          setState((prev) => {
            const next: EspState = {
              ...prev,
              profile: updated,
              notificationPrefs: updatedPrefs,
              hasSeenLanding: true,
            };
            pushUserSummary(next, authUser);
            return next;
          });
          setOnboardingOpen(false);
          if (goToDiagnostic) {
            handleOpenDiagnostic();
          } else {
            navigate('home');
          }
        }}
      />

      <AiCompanionDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        route={route}
        state={state}
        initialPrompt={aiPrompt}
      />

      <BookingModal
        open={Boolean(bookingTutor)}
        tutor={bookingTutor}
        diagnosticSummary={bookingDiagSummary}
        defaultNote={bookingNote}
        onClose={() => setBookingTutor(null)}
        onConfirm={handleConfirmBooking}
      />

      <TutorStudioModal
        open={tutorStudioOpen}
        state={state}
        authUser={authUser}
        authBusy={authBusy}
        myApplications={myTutorApplications}
        onSignInGoogle={handleSignInGoogle}
        onClose={() => setTutorStudioOpen(false)}
        onSubmitApplication={handleSubmitTutorApplication}
      />
    </div>
  );
}
