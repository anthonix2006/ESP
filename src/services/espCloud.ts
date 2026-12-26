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
  MentorProfile,
  NewsCategory,
  NewsItem,
  PracticalCourse,
  TutorBooking,
} from '../types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export interface CloudUserMember {
  uid: string;
  displayName: string;
  roleLabel: string;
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

const cleanId = (raw: string) =>
  raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `id-${Date.now()}`;

const clampStr = (s: string, max: number) => s.trim().slice(0, max);

// ------------------------------------------------------------------
// Public catalog reads
// ------------------------------------------------------------------
export async function fetchPublicCatalog(): Promise<{
  courses: PracticalCourse[];
  mentors: MentorProfile[];
  news: NewsItem[];
}> {
  const [coursesSnap, mentorsSnap, newsSnap] = await Promise.all([
    getDocs(query(collection(db, 'practicalCourses'), limit(60))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'practicalCourses'),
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
      featured: Boolean(x.featured),
      iconKey: x.iconKey ?? 'compass',
      summary: String(x.summary ?? ''),
      audience: String(x.audience ?? ''),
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
    };
  });

  return { courses, mentors, news };
}

// ------------------------------------------------------------------
// Admin catalog mutations
// ------------------------------------------------------------------
export async function adminCreateCourse(course: PracticalCourse): Promise<void> {
  const id = cleanId(course.id);
  const path = `practicalCourses/${id}`;
  try {
    await setDoc(doc(db, 'practicalCourses', id), {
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
    });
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
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteCourse(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `practicalCourses/${id}`;
  try {
    await deleteDoc(doc(db, 'practicalCourses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminCreateMentor(mentor: MentorProfile): Promise<void> {
  const id = cleanId(mentor.id);
  const path = `mentors/${id}`;
  try {
    await setDoc(doc(db, 'mentors', id), {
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
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateMentorRate(idRaw: string, rate: number): Promise<void> {
  const id = cleanId(idRaw);
  const path = `mentors/${id}`;
  try {
    await updateDoc(doc(db, 'mentors', id), {
      sessionRateEur: Math.max(0, Math.min(5000, Number(rate) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteMentor(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `mentors/${id}`;
  try {
    await deleteDoc(doc(db, 'mentors', id));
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
    if (item.relatedDomain) {
      payload.relatedDomain = item.relatedDomain;
    }
    await setDoc(doc(db, 'newsItems', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminDeleteNews(idRaw: string): Promise<void> {
  const id = cleanId(idRaw);
  const path = `newsItems/${id}`;
  try {
    await deleteDoc(doc(db, 'newsItems', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminSeedInitialCatalog(
  courses: PracticalCourse[],
  mentors: MentorProfile[],
  news: NewsItem[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    courses.slice(0, 10).forEach((course) => {
      const id = cleanId(course.id);
      batch.set(doc(db, 'practicalCourses', id), {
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
      });
    });
    mentors.slice(0, 10).forEach((mentor) => {
      const id = cleanId(mentor.id);
      batch.set(doc(db, 'mentors', id), {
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
      });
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
      batch.set(doc(db, 'newsItems', id), payload);
    });
    await batch.commit();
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
// ------------------------------------------------------------------
export async function syncUserMemberProfile(member: CloudUserMember): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== member.uid) return;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const shared = {
      displayName: clampStr(member.displayName || 'Apprenant ESP', 100),
      roleLabel: clampStr(member.roleLabel || 'Explorateur ESP', 120),
      weeklyHours: Math.max(0, Math.min(168, Number(member.weeklyHours) || 0)),
      enrolledCourseIds: member.enrolledCourseIds.slice(0, 50),
      unlockedPackIds: member.unlockedPackIds.slice(0, 20),
      diagnosticsCount: Math.max(0, Math.min(1000, Number(member.diagnosticsCount) || 0)),
      notificationEnabled: Boolean(member.notificationEnabled),
      notificationTime: clampStr(member.notificationTime || '07:30', 10),
      notificationTopics: member.notificationTopics.slice(0, 10),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, shared);
    } else {
      await setDoc(ref, {
        uid,
        ...shared,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserMemberProfile(uid: string): Promise<CloudUserMember | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const x = snap.data();
    return {
      uid: String(x.uid ?? uid),
      displayName: String(x.displayName ?? ''),
      roleLabel: String(x.roleLabel ?? ''),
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
