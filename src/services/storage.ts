import { EspState } from '../types';
import { INITIAL_ESP_STATE } from '../data/espData';

const STORAGE_KEY = 'esp_platform_state_v1';

export function loadEspState(): EspState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ESP_STATE;
    const parsed = JSON.parse(raw) as Partial<EspState>;
    return {
      ...INITIAL_ESP_STATE,
      ...parsed,
      profile: {
        ...INITIAL_ESP_STATE.profile,
        ...(parsed.profile ?? {}),
      },
      learning: {
        ...INITIAL_ESP_STATE.learning,
        ...(parsed.learning ?? {}),
      },
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      unlockedPackIds: Array.isArray(parsed.unlockedPackIds)
        ? parsed.unlockedPackIds
        : INITIAL_ESP_STATE.unlockedPackIds,
      watchedChapterIds: Array.isArray(parsed.watchedChapterIds)
        ? parsed.watchedChapterIds
        : INITIAL_ESP_STATE.watchedChapterIds,
      practicalCourses:
        Array.isArray(parsed.practicalCourses) && parsed.practicalCourses.length > 0
          ? parsed.practicalCourses
          : INITIAL_ESP_STATE.practicalCourses,
      videoPacks:
        Array.isArray(parsed.videoPacks) && parsed.videoPacks.length > 0
          ? parsed.videoPacks
          : INITIAL_ESP_STATE.videoPacks,
      enrolledCourseIds: Array.isArray(parsed.enrolledCourseIds)
        ? parsed.enrolledCourseIds
        : INITIAL_ESP_STATE.enrolledCourseIds,
      newsItems:
        Array.isArray(parsed.newsItems) && parsed.newsItems.length > 0
          ? parsed.newsItems
          : INITIAL_ESP_STATE.newsItems,
      notificationPrefs: parsed.notificationPrefs
        ? { ...INITIAL_ESP_STATE.notificationPrefs, ...parsed.notificationPrefs }
        : INITIAL_ESP_STATE.notificationPrefs,
      mentors: (() => {
        if (!Array.isArray(parsed.mentors) || parsed.mentors.length === 0) {
          return INITIAL_ESP_STATE.mentors;
        }
        const normalized: EspState['mentors'] = parsed.mentors.map((m, idx) => {
          const fallback = INITIAL_ESP_STATE.mentors[idx] ?? INITIAL_ESP_STATE.mentors[0];
          return {
            ...fallback,
            ...m,
            focusAreas: Array.isArray(m.focusAreas) && m.focusAreas.length > 0 ? m.focusAreas : fallback.focusAreas,
            nextSlots: Array.isArray(m.nextSlots) && m.nextSlots.length > 0 ? m.nextSlots : fallback.nextSlots,
            sessionRateEur: typeof m.sessionRateEur === 'number' && !Number.isNaN(m.sessionRateEur) ? m.sessionRateEur : fallback.sessionRateEur,
            sessionRateFcfa: typeof m.sessionRateFcfa === 'number' && !Number.isNaN(m.sessionRateFcfa) ? m.sessionRateFcfa : fallback.sessionRateFcfa,
            experienceYears: typeof m.experienceYears === 'number' && !Number.isNaN(m.experienceYears) ? m.experienceYears : fallback.experienceYears,
          };
        });
        for (const defaultMentor of INITIAL_ESP_STATE.mentors) {
          if (!normalized.some((m) => m.id === defaultMentor.id)) {
            normalized.push(defaultMentor);
          }
        }
        return normalized;
      })(),
    };
  } catch {
    return INITIAL_ESP_STATE;
  }
}

export function saveEspState(state: EspState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable
  }
}

export function resetEspState(): EspState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return INITIAL_ESP_STATE;
}

export function exportEspStateJson(state: EspState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `esp-parcours-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
