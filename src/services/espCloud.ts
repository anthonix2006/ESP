import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  LearnerPersona,
  MentorProfile,
  NewsCategory,
  NewsItem,
  PaymentMethodId,
  PracticalCourse,
  TutorApplication,
  TutorApplicationStatus,
  TutorBooking,
  VideoPack,
} from '../types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { safeExternalUrl } from '../utils/personalization';
import { toEurApproxFromFcfa } from '../utils/currency';
import { generateUniqueId } from '../utils/id';

export interface CloudUserMember {
  uid: string;
  displayName: string;
  roleLabel: string;
  persona?: LearnerPersona;
  specialty?: string;
  goal?: string;
  weeklyHours: number;
  enrolledCourseIds: string[];
  unlockedPackIds: string[];
  diagnosticsCount: number;
  notificationEnabled: boolean;
  notificationTime: string;
  notificationTopics: NewsCategory[];
}

export interface CloudBooking extends TutorBooking {
  userId?: string;
  learnerName?: string;
}

export interface PublicCatalogResult {
  courses: PracticalCourse[];
  videoPacks: VideoPack[];
  mentors: MentorProfile[];
  news: NewsItem[];
}

const cleanId = (raw: string) =>
  raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || generateUniqueId('id');

const clampStr = (s: string, max: number) => s.trim().slice(0, max);

// Friendly French message mapper for Firestore errors (quota, offline, permissions)
export function classifyCloudError(err: unknown, fallbackMessage: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  if (lower.includes('resource-exhausted') || lower.includes('quota exceeded')) {
    return 'Le quota quotidien de la base de données est temporairement atteint. Vos données restent enregistrées localement ; réessayez plus tard.';
  }
  if (
    lower.includes('unavailable') ||
    lower.includes('offline') ||
    lower.includes('network') ||
    lower.includes('failed to fetch')
  ) {
    return 'Connexion réseau instable ou indisponible. L’application continue de fonctionner en mode local en attendant le retour du réseau.';
  }
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Accès refusé pour cette action. Vérifiez que vous êtes bien connecté avec votre compte Google.';
  }
  return fallbackMessage;
}

// ------------------------------------------------------------------
// Public catalog reads (with 60s TTL cache + in-flight deduplication)
// ------------------------------------------------------------------
const CATALOG_TTL_MS = 60_000;
let cachedCatalog: { data: PublicCatalogResult; fetchedAt: number } | null = null;
let inFlightCatalogPromise: Promise<PublicCatalogResult> | null = null;

export function invalidateCatalogCache(): void {
  cachedCatalog = null;
}

export async function fetchPublicCatalog(options?: {
  forceRefresh?: boolean;
}): Promise<PublicCatalogResult> {
  const forceRefresh = Boolean(options?.forceRefresh);
  if (!forceRefresh && cachedCatalog && Date.now() - cachedCatalog.fetchedAt < CATALOG_TTL_MS) {
    return cachedCatalog.data;
  }
  if (!forceRefresh && inFlightCatalogPromise) {
    return inFlightCatalogPromise;
  }

  const promise = (async (): Promise<PublicCatalogResult> => {
    const [coursesSnap, packsSnap, mentorsSnap, newsSnap] = await Promise.all([
      getDocs(query(collection(db, 'practicalCourses'), limit(60))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'practicalCourses'),
      ),
    getDocs(query(collection(db, 'videoPacks'), limit(40))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'videoPacks'),
    ),
    getDocs(query(collection(db, 'mentors'), limit(50))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'mentors'),
    ),
    getDocs(query(collection(db, 'newsItems'), limit(60))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'newsItems'),
    ),
  ]);

  const courses: PracticalCourse[] = coursesSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      title: String(x.title ?? ''),
      domain: x.domain,
      instructor: String(x.instructor ?? ''),
      hoursLabel: String(x.hoursLabel ?? '10 h'),
      learnersCount: Number(x.learnersCount ?? 0),
      level: x.level,
      priceEur: Number(x.priceEur ?? 0),
      priceFcfa: typeof x.priceFcfa === 'number' ? x.priceFcfa : undefined,
      featured: Boolean(x.featured),
      iconKey: x.iconKey ?? 'compass',
      summary: String(x.summary ?? ''),
      audience: String(x.audience ?? ''),
      videoUrl: typeof x.videoUrl === 'string' ? x.videoUrl : undefined,
      targetPersonas: Array.isArray(x.targetPersonas)
        ? (x.targetPersonas as LearnerPersona[])
        : undefined,
    };
  });

  const videoPacks: VideoPack[] = packsSnap.docs.map((d) => {
    const x = d.data();
    const outcomes = Array.isArray(x.outcomes) ? x.outcomes.map(String) : [];
    const safeUrl = typeof x.videoUrl === 'string' ? x.videoUrl : undefined;
    return {
      id: d.id,
      title: String(x.title ?? ''),
      pillar: x.pillar ?? 'apprendre',
      instructor: String(x.instructor ?? ''),
      instructorRole: String(x.instructorRole ?? ''),
      level: x.level ?? 'Débutant',
      totalDuration: String(x.totalDuration ?? '3 h'),
      videosCount: Number(x.videosCount ?? 1),
      priceEur: Number(x.priceEur ?? 0),
      priceFcfa: typeof x.priceFcfa === 'number' ? x.priceFcfa : undefined,
      imageKey: x.imageKey ?? 'learn',
      summary: String(x.summary ?? ''),
      outcomes,
      includesTutorSession: Boolean(x.includesTutorSession),
      videoUrl: safeUrl,
      targetPersonas: Array.isArray(x.targetPersonas)
        ? (x.targetPersonas as LearnerPersona[])
        : undefined,
      chapters: outcomes.map((o, idx) => ({
        id: `${d.id}-ch-${idx + 1}`,
        title: o,
        duration: idx === 0 ? String(x.totalDuration ?? '20 min') : 'Module pratique',
        format: idx === outcomes.length - 1 ? 'Fiche PDF' : 'Vidéo',
        summary: String(x.summary ?? ''),
      })),
    };
  });

  const mentors: MentorProfile[] = mentorsSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      name: String(x.name ?? ''),
      role: String(x.role ?? ''),
      focusAreas: Array.isArray(x.focusAreas) ? x.focusAreas.map(String) : [],
      approach: String(x.approach ?? ''),
      availability: String(x.availability ?? ''),
      sessionRateEur: Number(x.sessionRateEur ?? 0),
      sessionRateFcfa: typeof x.sessionRateFcfa === 'number' ? x.sessionRateFcfa : undefined,
      discoveryFree: Boolean(x.discoveryFree),
      experienceYears: Number(x.experienceYears ?? 0),
      nextSlots: Array.isArray(x.nextSlots) ? x.nextSlots.map(String) : [],
    };
  });

  const news: NewsItem[] = newsSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      category: x.category,
      title: String(x.title ?? ''),
      morningLine: String(x.morningLine ?? ''),
      body: String(x.body ?? ''),
      actionTip: String(x.actionTip ?? ''),
      publishedLabel: String(x.publishedLabel ?? ''),
      relatedDomain: x.relatedDomain ?? undefined,
      targetPersonas: Array.isArray(x.targetPersonas)
        ? (x.targetPersonas as LearnerPersona[])
        : undefined,
    };
  });

    const result = { courses, videoPacks, mentors, news };
    cachedCatalog = { data: result, fetchedAt: Date.now() };
    return result;
  })();

  if (!forceRefresh) {
    inFlightCatalogPromise = promise;
  }
  try {
    return await promise;
  } finally {
    if (inFlightCatalogPromise === promise) {
      inFlightCatalogPromise = null;
    }
  }
}

// ------------------------------------------------------------------
// Admin catalog mutations
// ------------------------------------------------------------------
export async function adminCreateCourse(course: PracticalCourse): Promise<void> {
  const id = cleanId(course.id);
  const path = `practicalCourses/${id}`;
  try {
    const payload: Record<string, unknown> = {
      title: clampStr(course.title, 140),
      domain: course.domain,
      instructor: clampStr(course.instructor, 100),
      hoursLabel: clampStr(course.hoursLabel, 40),
      learnersCount: Math.max(0, Math.min(1000000, Number(course.learnersCount) || 0)),
      level: course.level,
      priceEur: Math.max(0, Math.min(10000, Number(course.priceEur) || 0)),
      featured: Boolean(course.featured),
      iconKey: course.iconKey,
      summary: clampStr(course.summary, 500),
      audience: clampStr(course.audience, 200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof course.priceFcfa === 'number' && Number.isFinite(course.priceFcfa)) {
      payload.priceFcfa = Math.max(0, Math.min(5000000, Math.round(course.priceFcfa)));
    }
    const validUrl = safeExternalUrl(course.videoUrl);
    if (validUrl) payload.videoUrl = clampStr(validUrl, 400);
    if (course.targetPersonas && course.targetPersonas.length > 0) {
      payload.targetPersonas = course.targetPersonas.slice(0, 6);
    }
    await setDoc(doc(db, 'practicalCourses', id), payload);
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminToggleCourseFeatured(idRaw: string, featured: boolean): Promise<void> {
  const id = cleanId(idRaw);
  const path = `practicalCourses/${id}`;
  try {
    await updateDoc(doc(db, 'practicalCourses', id), {
      featured: Boolean(featured),
      updatedAt: serverTimestamp(),
    });
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminUpdateCoursePrice(
  idRaw: string,
  priceFcfa: number,
): Promise<void> {
  const id = cleanId(idRaw);
  const path = `practicalCourses/${id}`;
  const safeFcfa = Math.max(0, Math.min(5000000, Math.round(Number(priceFcfa) || 0)));
  try {
    await updateDoc(doc(db, 'practicalCourses', id), {
      priceFcfa: safeFcfa,
      priceEur: Math.max(0, Math.min(10000, toEurApproxFromFcfa(safeFcfa))),
      updatedAt: serverTimestamp(),
    });
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteCourse(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `practicalCourses/${id}`;
  try {
    await deleteDoc(doc(db, 'practicalCourses', id));
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminCreateVideoPack(pack: VideoPack): Promise<void> {
  const id = cleanId(pack.id);
  const path = `videoPacks/${id}`;
  try {
    const payload: Record<string, unknown> = {
      title: clampStr(pack.title, 140),
      pillar: pack.pillar,
      instructor: clampStr(pack.instructor, 100),
      instructorRole: clampStr(pack.instructorRole || 'Formateur ESP', 120),
      level: pack.level,
      totalDuration: clampStr(pack.totalDuration || '3 h', 40),
      videosCount: Math.max(1, Math.min(200, Number(pack.videosCount) || 1)),
      priceEur: Math.max(0, Math.min(10000, Number(pack.priceEur) || 0)),
      imageKey: pack.imageKey,
      summary: clampStr(pack.summary, 600),
      outcomes: (pack.outcomes.length > 0 ? pack.outcomes : ['Comprendre les bases essentielles'])
        .slice(0, 8)
        .map((s) => clampStr(s, 160)),
      includesTutorSession: Boolean(pack.includesTutorSession),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof pack.priceFcfa === 'number' && Number.isFinite(pack.priceFcfa)) {
      payload.priceFcfa = Math.max(0, Math.min(5000000, Math.round(pack.priceFcfa)));
    }
    const validUrl = safeExternalUrl(pack.videoUrl);
    if (validUrl) payload.videoUrl = clampStr(validUrl, 400);
    if (pack.targetPersonas && pack.targetPersonas.length > 0) {
      payload.targetPersonas = pack.targetPersonas.slice(0, 6);
    }
    await setDoc(doc(db, 'videoPacks', id), payload);
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateVideoPackPrice(
  idRaw: string,
  priceFcfa: number,
): Promise<void> {
  const id = cleanId(idRaw);
  const path = `videoPacks/${id}`;
  const safeFcfa = Math.max(0, Math.min(5000000, Math.round(Number(priceFcfa) || 0)));
  try {
    await updateDoc(doc(db, 'videoPacks', id), {
      priceFcfa: safeFcfa,
      priceEur: Math.max(0, Math.min(10000, toEurApproxFromFcfa(safeFcfa))),
      updatedAt: serverTimestamp(),
    });
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteVideoPack(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `videoPacks/${id}`;
  try {
    await deleteDoc(doc(db, 'videoPacks', id));
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminCreateMentor(mentor: MentorProfile): Promise<void> {
  const id = cleanId(mentor.id);
  const path = `mentors/${id}`;
  try {
    const payload: Record<string, unknown> = {
      name: clampStr(mentor.name, 100),
      role: clampStr(mentor.role, 120),
      focusAreas: mentor.focusAreas.slice(0, 8).map((s) => clampStr(s, 60)),
      approach: clampStr(mentor.approach, 600),
      availability: clampStr(mentor.availability || 'Sur rendez-vous', 120),
      sessionRateEur: Math.max(0, Math.min(5000, Number(mentor.sessionRateEur) || 0)),
      discoveryFree: Boolean(mentor.discoveryFree),
      experienceYears: Math.max(0, Math.min(80, Number(mentor.experienceYears) || 1)),
      nextSlots: (mentor.nextSlots.length > 0 ? mentor.nextSlots : ['Sur rendez-vous'])
        .slice(0, 8)
        .map((s) => clampStr(s, 60)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof mentor.sessionRateFcfa === 'number' && Number.isFinite(mentor.sessionRateFcfa)) {
      payload.sessionRateFcfa = Math.max(0, Math.min(2500000, Math.round(mentor.sessionRateFcfa)));
    }
    await setDoc(doc(db, 'mentors', id), payload);
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateMentorRate(idRaw: string, rateFcfa: number): Promise<void> {
  const id = cleanId(idRaw);
  const path = `mentors/${id}`;
  const safeFcfa = Math.max(0, Math.min(2500000, Math.round(Number(rateFcfa) || 0)));
  try {
    await updateDoc(doc(db, 'mentors', id), {
      sessionRateFcfa: safeFcfa,
      sessionRateEur: Math.max(0, Math.min(5000, toEurApproxFromFcfa(safeFcfa))),
      updatedAt: serverTimestamp(),
    });
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteMentor(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `mentors/${id}`;
  try {
    await deleteDoc(doc(db, 'mentors', id));
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminCreateNews(item: NewsItem): Promise<void> {
  const id = cleanId(item.id);
  const path = `newsItems/${id}`;
  try {
    const payload: Record<string, unknown> = {
      category: item.category,
      title: clampStr(item.title, 160),
      morningLine: clampStr(item.morningLine, 140),
      body: clampStr(item.body, 1200),
      actionTip: clampStr(item.actionTip, 400),
      publishedLabel: clampStr(item.publishedLabel, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (item.relatedDomain) payload.relatedDomain = item.relatedDomain;
    if (item.targetPersonas && item.targetPersonas.length > 0) {
      payload.targetPersonas = item.targetPersonas.slice(0, 6);
    }
    await setDoc(doc(db, 'newsItems', id), payload);
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminDeleteNews(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `newsItems/${id}`;
  try {
    await deleteDoc(doc(db, 'newsItems', id));
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminSeedInitialCatalog(
  courses: PracticalCourse[],
  videoPacks: VideoPack[],
  mentors: MentorProfile[],
  news: NewsItem[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    courses.slice(0, 10).forEach((course) => {
      const id = cleanId(course.id);
      const payload: Record<string, unknown> = {
        title: clampStr(course.title, 140),
        domain: course.domain,
        instructor: clampStr(course.instructor, 100),
        hoursLabel: clampStr(course.hoursLabel, 40),
        learnersCount: Math.max(0, Number(course.learnersCount) || 0),
        level: course.level,
        priceEur: Math.max(0, Number(course.priceEur) || 0),
        featured: Boolean(course.featured),
        iconKey: course.iconKey,
        summary: clampStr(course.summary, 500),
        audience: clampStr(course.audience, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const validUrl = safeExternalUrl(course.videoUrl);
      if (typeof course.priceFcfa === 'number' && Number.isFinite(course.priceFcfa)) {
        payload.priceFcfa = Math.max(0, Math.min(5000000, Math.round(course.priceFcfa)));
      }
      if (validUrl) payload.videoUrl = clampStr(validUrl, 400);
      if (course.targetPersonas && course.targetPersonas.length > 0) {
        payload.targetPersonas = course.targetPersonas.slice(0, 6);
      }
      batch.set(doc(db, 'practicalCourses', id), payload);
    });
    videoPacks.slice(0, 8).forEach((pack) => {
      const id = cleanId(pack.id);
      const payload: Record<string, unknown> = {
        title: clampStr(pack.title, 140),
        pillar: pack.pillar,
        instructor: clampStr(pack.instructor, 100),
        instructorRole: clampStr(pack.instructorRole, 120),
        level: pack.level,
        totalDuration: clampStr(pack.totalDuration, 40),
        videosCount: Math.max(1, Number(pack.videosCount) || 1),
        priceEur: Math.max(0, Number(pack.priceEur) || 0),
        imageKey: pack.imageKey,
        summary: clampStr(pack.summary, 600),
        outcomes: pack.outcomes.slice(0, 8),
        includesTutorSession: Boolean(pack.includesTutorSession),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof pack.priceFcfa === 'number' && Number.isFinite(pack.priceFcfa)) {
        payload.priceFcfa = Math.max(0, Math.min(5000000, Math.round(pack.priceFcfa)));
      }
      const validUrl = safeExternalUrl(pack.videoUrl);
      if (validUrl) payload.videoUrl = clampStr(validUrl, 400);
      if (pack.targetPersonas && pack.targetPersonas.length > 0) {
        payload.targetPersonas = pack.targetPersonas.slice(0, 6);
      }
      batch.set(doc(db, 'videoPacks', id), payload);
    });
    mentors.slice(0, 10).forEach((mentor) => {
      const id = cleanId(mentor.id);
      const payload: Record<string, unknown> = {
        name: clampStr(mentor.name, 100),
        role: clampStr(mentor.role, 120),
        focusAreas: mentor.focusAreas.slice(0, 8),
        approach: clampStr(mentor.approach, 600),
        availability: clampStr(mentor.availability, 120),
        sessionRateEur: Math.max(0, Number(mentor.sessionRateEur) || 0),
        discoveryFree: Boolean(mentor.discoveryFree),
        experienceYears: Math.max(0, Number(mentor.experienceYears) || 1),
        nextSlots: mentor.nextSlots.slice(0, 8),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof mentor.sessionRateFcfa === 'number' && Number.isFinite(mentor.sessionRateFcfa)) {
        payload.sessionRateFcfa = Math.max(0, Math.min(2500000, Math.round(mentor.sessionRateFcfa)));
      }
      batch.set(doc(db, 'mentors', id), payload);
    });
    news.slice(0, 10).forEach((item) => {
      const id = cleanId(item.id);
      const payload: Record<string, unknown> = {
        category: item.category,
        title: clampStr(item.title, 160),
        morningLine: clampStr(item.morningLine, 140),
        body: clampStr(item.body, 1200),
        actionTip: clampStr(item.actionTip, 400),
        publishedLabel: clampStr(item.publishedLabel, 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.relatedDomain) payload.relatedDomain = item.relatedDomain;
      if (item.targetPersonas && item.targetPersonas.length > 0) {
        payload.targetPersonas = item.targetPersonas.slice(0, 6);
      }
      batch.set(doc(db, 'newsItems', id), payload);
    });
    await batch.commit();
    invalidateCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'catalog-seed');
  }
}

// ------------------------------------------------------------------
// Bookings (owner or admin)
// ------------------------------------------------------------------
export async function createCloudBooking(
  booking: TutorBooking,
  learnerName: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');
  const id = cleanId(booking.id);
  const path = `bookings/${id}`;
  try {
    const payload: Record<string, unknown> = {
      userId: uid,
      learnerName: clampStr(learnerName || 'Apprenant ESP', 100),
      tutorId: cleanId(booking.tutorId),
      tutorName: clampStr(booking.tutorName, 100),
      tutorRole: clampStr(booking.tutorRole, 120),
      format: booking.format,
      slotLabel: clampStr(booking.slotLabel, 80),
      priceEur: Math.max(0, Math.min(5000, Number(booking.priceEur) || 0)),
      note: clampStr(booking.note || '', 800),
      status: 'Confirmée',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof booking.priceFcfa === 'number' && Number.isFinite(booking.priceFcfa)) {
      payload.priceFcfa = Math.max(0, Math.min(2500000, Math.round(booking.priceFcfa)));
    }
    if (booking.paymentMethod) {
      payload.paymentMethod = booking.paymentMethod;
    }
    if (booking.paymentRef) {
      payload.paymentRef = clampStr(booking.paymentRef, 40);
    }
    if (booking.paymentPhoneMasked) {
      payload.paymentPhoneMasked = clampStr(booking.paymentPhoneMasked, 30);
    }
    if (booking.paymentStatus) {
      payload.paymentStatus = booking.paymentStatus;
    }
    if (booking.attachedDiagnosticSummary) {
      payload.attachedDiagnosticSummary = clampStr(booking.attachedDiagnosticSummary, 500);
    }
    await setDoc(doc(db, 'bookings', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function cancelCloudBooking(bookingIdRaw: string): Promise<void> {
  const id = cleanId(bookingIdRaw);
  const path = `bookings/${id}`;
  try {
    await updateDoc(doc(db, 'bookings', id), {
      status: 'Annulée',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchUserBookings(uid: string): Promise<CloudBooking[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'bookings'), where('userId', '==', uid), limit(50)),
    );
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        userId: String(x.userId ?? ''),
        learnerName: String(x.learnerName ?? ''),
        tutorId: String(x.tutorId ?? ''),
        tutorName: String(x.tutorName ?? ''),
        tutorRole: String(x.tutorRole ?? ''),
        format: x.format,
        slotLabel: String(x.slotLabel ?? ''),
        priceEur: Number(x.priceEur ?? 0),
        priceFcfa: typeof x.priceFcfa === 'number' ? x.priceFcfa : undefined,
        paymentMethod: x.paymentMethod as PaymentMethodId | undefined,
        paymentRef: typeof x.paymentRef === 'string' ? x.paymentRef : undefined,
        paymentPhoneMasked:
          typeof x.paymentPhoneMasked === 'string' ? x.paymentPhoneMasked : undefined,
        paymentStatus: x.paymentStatus as TutorBooking['paymentStatus'],
        attachedDiagnosticSummary: x.attachedDiagnosticSummary ?? undefined,
        note: String(x.note ?? ''),
        status: x.status,
        createdAt:
          x.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function adminFetchAllBookings(): Promise<CloudBooking[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), limit(100)));
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        userId: String(x.userId ?? ''),
        learnerName: String(x.learnerName ?? ''),
        tutorId: String(x.tutorId ?? ''),
        tutorName: String(x.tutorName ?? ''),
        tutorRole: String(x.tutorRole ?? ''),
        format: x.format,
        slotLabel: String(x.slotLabel ?? ''),
        priceEur: Number(x.priceEur ?? 0),
        priceFcfa: typeof x.priceFcfa === 'number' ? x.priceFcfa : undefined,
        paymentMethod: x.paymentMethod as PaymentMethodId | undefined,
        paymentRef: typeof x.paymentRef === 'string' ? x.paymentRef : undefined,
        paymentPhoneMasked:
          typeof x.paymentPhoneMasked === 'string' ? x.paymentPhoneMasked : undefined,
        paymentStatus: x.paymentStatus as TutorBooking['paymentStatus'],
        attachedDiagnosticSummary: x.attachedDiagnosticSummary ?? undefined,
        note: String(x.note ?? ''),
        status: x.status,
        createdAt:
          x.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

// ------------------------------------------------------------------
// Non-PII learner member profile sync (owner or admin)
// Serialized per UID + skips duplicate payloads to avoid races and excess writes
// ------------------------------------------------------------------
const knownExistingUserUids = new Set<string>();
const lastSyncedMemberHash = new Map<string, string>();
const syncQueueByUid = new Map<string, Promise<void>>();

export async function syncUserMemberProfile(member: CloudUserMember): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== member.uid) return;

  const normalizedPayload = {
    displayName: clampStr(member.displayName || 'Apprenant ESP', 100),
    roleLabel: clampStr(member.roleLabel || 'Explorateur ESP', 120),
    weeklyHours: Math.max(0, Math.min(168, Number(member.weeklyHours) || 0)),
    enrolledCourseIds: member.enrolledCourseIds.slice(0, 50),
    unlockedPackIds: member.unlockedPackIds.slice(0, 20),
    diagnosticsCount: Math.max(0, Math.min(1000, Number(member.diagnosticsCount) || 0)),
    notificationEnabled: Boolean(member.notificationEnabled),
    notificationTime: clampStr(member.notificationTime || '07:30', 10),
    notificationTopics: member.notificationTopics.slice(0, 10),
    persona: member.persona,
    specialty: member.specialty?.trim() ? clampStr(member.specialty, 120) : undefined,
    goal: member.goal?.trim() ? clampStr(member.goal, 240) : undefined,
  };

  const payloadHash = JSON.stringify(normalizedPayload);
  if (lastSyncedMemberHash.get(uid) === payloadHash) {
    return;
  }

  const runWrite = async () => {
    // Re-check hash after waiting in queue in case an identical write just finished
    if (lastSyncedMemberHash.get(uid) === payloadHash) return;
    if (auth.currentUser?.uid !== uid) return;

    const path = `users/${uid}`;
    try {
      const ref = doc(db, 'users', uid);
      let exists = knownExistingUserUids.has(uid);
      if (!exists) {
        const snap = await getDoc(ref);
        exists = snap.exists();
        if (exists) knownExistingUserUids.add(uid);
      }

      const shared: Record<string, unknown> = {
        displayName: normalizedPayload.displayName,
        roleLabel: normalizedPayload.roleLabel,
        weeklyHours: normalizedPayload.weeklyHours,
        enrolledCourseIds: normalizedPayload.enrolledCourseIds,
        unlockedPackIds: normalizedPayload.unlockedPackIds,
        diagnosticsCount: normalizedPayload.diagnosticsCount,
        notificationEnabled: normalizedPayload.notificationEnabled,
        notificationTime: normalizedPayload.notificationTime,
        notificationTopics: normalizedPayload.notificationTopics,
        updatedAt: serverTimestamp(),
      };
      if (normalizedPayload.persona) shared.persona = normalizedPayload.persona;
      if (normalizedPayload.specialty) shared.specialty = normalizedPayload.specialty;
      if (normalizedPayload.goal) shared.goal = normalizedPayload.goal;

      if (exists) {
        await updateDoc(ref, shared);
      } else {
        await setDoc(ref, {
          uid,
          ...shared,
          createdAt: serverTimestamp(),
        });
        knownExistingUserUids.add(uid);
      }
      lastSyncedMemberHash.set(uid, payloadHash);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const prev = syncQueueByUid.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(runWrite);
  syncQueueByUid.set(uid, next);
  try {
    await next;
  } finally {
    if (syncQueueByUid.get(uid) === next) {
      syncQueueByUid.delete(uid);
    }
  }
}

export async function fetchUserMemberProfile(uid: string): Promise<CloudUserMember | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    knownExistingUserUids.add(uid);
    const x = snap.data();
    return {
      uid: String(x.uid ?? uid),
      displayName: String(x.displayName ?? ''),
      roleLabel: String(x.roleLabel ?? ''),
      persona: x.persona as LearnerPersona | undefined,
      specialty: typeof x.specialty === 'string' ? x.specialty : undefined,
      goal: typeof x.goal === 'string' ? x.goal : undefined,
      weeklyHours: Number(x.weeklyHours ?? 6),
      enrolledCourseIds: Array.isArray(x.enrolledCourseIds) ? x.enrolledCourseIds.map(String) : [],
      unlockedPackIds: Array.isArray(x.unlockedPackIds) ? x.unlockedPackIds.map(String) : [],
      diagnosticsCount: Number(x.diagnosticsCount ?? 0),
      notificationEnabled: Boolean(x.notificationEnabled),
      notificationTime: String(x.notificationTime ?? '07:30'),
      notificationTopics: Array.isArray(x.notificationTopics)
        ? (x.notificationTopics as NewsCategory[])
        : [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

export async function adminFetchMembers(): Promise<CloudUserMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        uid: d.id,
        displayName: String(x.displayName ?? ''),
        roleLabel: String(x.roleLabel ?? ''),
        persona: x.persona as LearnerPersona | undefined,
        specialty: typeof x.specialty === 'string' ? x.specialty : undefined,
        goal: typeof x.goal === 'string' ? x.goal : undefined,
        weeklyHours: Number(x.weeklyHours ?? 0),
        enrolledCourseIds: Array.isArray(x.enrolledCourseIds) ? x.enrolledCourseIds.map(String) : [],
        unlockedPackIds: Array.isArray(x.unlockedPackIds) ? x.unlockedPackIds.map(String) : [],
        diagnosticsCount: Number(x.diagnosticsCount ?? 0),
        notificationEnabled: Boolean(x.notificationEnabled),
        notificationTime: String(x.notificationTime ?? '07:30'),
        notificationTopics: Array.isArray(x.notificationTopics)
          ? (x.notificationTopics as NewsCategory[])
          : [],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

// ------------------------------------------------------------------
// Tutor account applications (private: applicant + admin only)
// ------------------------------------------------------------------
function mapTutorApplicationDoc(id: string, x: Record<string, unknown>): TutorApplication {
  const createdTs = x.createdAt as { toDate?: () => Date } | undefined;
  const updatedTs = x.updatedAt as { toDate?: () => Date } | undefined;
  return {
    id,
    userId: String(x.userId ?? ''),
    applicantName: String(x.applicantName ?? ''),
    specialty: String(x.specialty ?? ''),
    bio: String(x.bio ?? ''),
    focusAreas: Array.isArray(x.focusAreas) ? x.focusAreas.map(String) : [],
    desiredRateFcfa: Number(x.desiredRateFcfa ?? 0),
    agreedRateFcfa: typeof x.agreedRateFcfa === 'number' ? x.agreedRateFcfa : undefined,
    compensationPreference:
      (x.compensationPreference as TutorApplication['compensationPreference']) ??
      'À discuter avec ESP',
    availability: String(x.availability ?? ''),
    nextSlots: Array.isArray(x.nextSlots) ? x.nextSlots.map(String) : [],
    contactChannel: (x.contactChannel as TutorApplication['contactChannel']) ?? 'WhatsApp',
    contactValue: String(x.contactValue ?? ''),
    message: String(x.message ?? ''),
    status: (x.status as TutorApplicationStatus) ?? 'En attente',
    adminNote: typeof x.adminNote === 'string' ? x.adminNote : undefined,
    createdAt: createdTs?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
    updatedAt: updatedTs?.toDate?.()?.toISOString?.(),
  };
}

export async function createTutorApplication(
  application: Omit<TutorApplication, 'userId' | 'status' | 'createdAt' | 'updatedAt' | 'agreedRateFcfa' | 'adminNote'>,
): Promise<TutorApplication> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('AUTH_REQUIRED');
  const id = cleanId(application.id);
  const path = `tutorApplications/${id}`;
  const safeRate = Math.max(0, Math.min(2500000, Math.round(Number(application.desiredRateFcfa) || 0)));
  const focusAreas = application.focusAreas
    .map((s) => clampStr(s, 60))
    .filter(Boolean)
    .slice(0, 8);
  const nextSlots = (
    application.nextSlots.length > 0 ? application.nextSlots : ['Sur rendez-vous']
  )
    .map((s) => clampStr(s, 60))
    .filter(Boolean)
    .slice(0, 8);
  try {
    await setDoc(doc(db, 'tutorApplications', id), {
      userId: uid,
      applicantName: clampStr(application.applicantName || 'Candidat ESP', 100),
      specialty: clampStr(application.specialty, 120),
      bio: clampStr(application.bio, 600),
      focusAreas,
      desiredRateFcfa: safeRate,
      compensationPreference: application.compensationPreference,
      availability: clampStr(application.availability || 'Sur rendez-vous', 120),
      nextSlots,
      contactChannel: application.contactChannel,
      contactValue: clampStr(application.contactValue, 160),
      message: clampStr(application.message || '', 800),
      status: 'En attente',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...application,
      id,
      userId: uid,
      focusAreas,
      nextSlots,
      desiredRateFcfa: safeRate,
      status: 'En attente',
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserTutorApplications(uid: string): Promise<TutorApplication[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'tutorApplications'), where('userId', '==', uid), limit(20)),
    );
    return snap.docs
      .map((d) => mapTutorApplicationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorApplications');
  }
}

export async function adminFetchTutorApplications(): Promise<TutorApplication[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tutorApplications'), limit(100)));
    return snap.docs
      .map((d) => mapTutorApplicationDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorApplications');
  }
}

export async function adminReviewTutorApplication(
  idRaw: string,
  review: {
    status: TutorApplicationStatus;
    agreedRateFcfa?: number;
    adminNote?: string;
  },
): Promise<void> {
  const id = cleanId(idRaw);
  const path = `tutorApplications/${id}`;
  try {
    const payload: Record<string, unknown> = {
      status: review.status,
      updatedAt: serverTimestamp(),
    };
    if (typeof review.agreedRateFcfa === 'number' && Number.isFinite(review.agreedRateFcfa)) {
      payload.agreedRateFcfa = Math.max(
        0,
        Math.min(2500000, Math.round(review.agreedRateFcfa)),
      );
    }
    if (typeof review.adminNote === 'string') {
      payload.adminNote = clampStr(review.adminNote, 600);
    }
    await updateDoc(doc(db, 'tutorApplications', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteTutorApplication(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `tutorApplications/${id}`;
  try {
    await deleteDoc(doc(db, 'tutorApplications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

