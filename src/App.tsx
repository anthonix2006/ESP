import { useState, useEffect, useCallback } from 'react';
import {
  Home,
  Compass,
  BookOpen,
  Hammer,
  Users,
  User,
} from 'lucide-react';
import { AppRoute, EspState, MentorProfile, TutorAccount, TutorBooking } from './types';
import {
  exportEspStateJson,
  loadEspState,
  resetEspState,
  saveEspState,
} from './services/storage';
import { LandingView } from './views/LandingView';
import { HomeView } from './views/HomeView';
import { ExplorerView } from './views/ExplorerView';
import { LearnView } from './views/LearnView';
import { BuildView } from './views/BuildView';
import { CommunityView } from './views/CommunityView';
import { ProfileView } from './views/ProfileView';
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
  const [route, setRoute] = useState<AppRoute>(() =>
    loadEspState().hasSeenLanding ? 'home' : 'landing',
  );
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState<string | undefined>(undefined);
  const [startQuizTrigger, setStartQuizTrigger] = useState(false);
  const [bookingTutor, setBookingTutor] = useState<MentorProfile | null>(null);
  const [bookingDiagSummary, setBookingDiagSummary] = useState<string | undefined>(undefined);
  const [bookingNote, setBookingNote] = useState<string | undefined>(undefined);
  const [tutorStudioOpen, setTutorStudioOpen] = useState(false);

  const handleOpenBooking = useCallback(
    (tutor: MentorProfile, diagnosticSummary?: string, defaultNote?: string) => {
      setBookingTutor(tutor);
      setBookingDiagSummary(diagnosticSummary);
      setBookingNote(defaultNote);
    },
    [],
  );

  const handleConfirmBooking = useCallback((booking: TutorBooking) => {
    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
  }, []);

  const handleSaveTutorAccount = useCallback((account: TutorAccount) => {
    setState((prev) => {
      const mentorEntry: MentorProfile = {
        id: account.tutorId,
        name: prev.profile.name,
        role: account.specialty,
        focusAreas: account.focusAreas,
        approach: account.bio,
        availability: account.availability,
        sessionRateEur: account.sessionRateEur,
        discoveryFree: true,
        experienceYears: 1,
        nextSlots: account.nextSlots.length > 0 ? account.nextSlots : ['Sur rendez-vous'],
        isUserCreated: true,
      };
      const exists = prev.mentors.some((m) => m.id === account.tutorId);
      const mentors = exists
        ? prev.mentors.map((m) => (m.id === account.tutorId ? mentorEntry : m))
        : [mentorEntry, ...prev.mentors];
      return {
        ...prev,
        tutorAccount: account,
        mentors,
      };
    });
  }, []);

  useEffect(() => {
    saveEspState(state);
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
                  route === 'profile'
                    ? 'bg-[#14191D] text-white border-[#14191D]'
                    : 'bg-white text-[#14191D] border-[#E2DFD7] hover:border-[#14191D]/40'
                }`}
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Profil</span>
              </button>
            )}
          </div>
        </div>
      </header>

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
              setState((prev) => ({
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
              }))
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
              setState((prev) => ({
                ...prev,
                unlockedPackIds: prev.unlockedPackIds.includes(packId)
                  ? prev.unlockedPackIds
                  : [...prev.unlockedPackIds, packId],
              }))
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

        {route === 'profile' && (
          <ProfileView
            state={state}
            onEditOnboarding={() => setOnboardingOpen(true)}
            onCancelBooking={(bookingId) =>
              setState((prev) => ({
                ...prev,
                bookings: prev.bookings.map((b) =>
                  b.id === bookingId ? { ...b, status: 'Annulée' } : b,
                ),
              }))
            }
            onOpenTutorStudio={() => setTutorStudioOpen(true)}
            onExportJson={() => exportEspStateJson(state)}
            onResetState={() => {
              const fresh = resetEspState();
              setState(fresh);
              setRoute('landing');
            }}
            onNavigate={navigate}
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
        onClose={() => setOnboardingOpen(false)}
        onComplete={(updated, goToDiagnostic) => {
          setState((prev) => ({ ...prev, profile: updated, hasSeenLanding: true }));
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
        onClose={() => setTutorStudioOpen(false)}
        onSaveTutorAccount={handleSaveTutorAccount}
      />
    </div>
  );
}
