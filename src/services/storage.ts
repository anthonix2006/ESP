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
      unlockedPackIds: Array.isArray(parsed.unlockedPackIds) ? parsed.unlockedPackIds : [],
      watchedChapterIds: Array.isArray(parsed.watchedChapterIds) ? parsed.watchedChapterIds : [],
      mentors: Array.isArray(parsed.mentors)
        ? parsed.mentors.map((m, idx) => ({
            ...(INITIAL_ESP_STATE.mentors[idx] ?? INITIAL_ESP_STATE.mentors[0]),
            ...m,
          }))
        : INITIAL_ESP_STATE.mentors,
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
