import type { AppState } from '../types/appState';
import {
  CURRENT_APP_STATE_VERSION,
  createInitialAppState,
} from '../types/appState';

export const APP_STORAGE_KEY = 'guitar-app-v1';

const getBrowserStorage = (): Storage | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const normalizeAppState = (state: Partial<AppState>): AppState => {
  const defaults = createInitialAppState();
  const progress = state.progress ?? defaults.progress;

  return {
    version:
      typeof state.version === 'number' ? state.version : defaults.version,
    userProfile: state.userProfile ?? null,
    progress: {
      lessons: progress?.lessons ?? {},
      skills: progress?.skills ?? {},
      songs: progress?.songs ?? {},
      practiceTime: {
        totalMinutes:
          typeof progress?.practiceTime?.totalMinutes === 'number'
            ? progress.practiceTime.totalMinutes
            : defaults.progress.practiceTime.totalMinutes,
        weekly: Array.isArray(progress?.practiceTime?.weekly)
          ? progress.practiceTime.weekly.filter(
              (entry): entry is { weekStart: string; minutes: number } =>
                typeof entry?.weekStart === 'string' &&
                typeof entry?.minutes === 'number',
            )
          : defaults.progress.practiceTime.weekly,
      },
    },
    settings: {
      leftHandedMode:
        typeof state.settings?.leftHandedMode === 'boolean'
          ? state.settings.leftHandedMode
          : defaults.settings.leftHandedMode,
      metronomeSound:
        state.settings?.metronomeSound ?? defaults.settings.metronomeSound,
      masterVolume:
        typeof state.settings?.masterVolume === 'number'
          ? state.settings.masterVolume
          : defaults.settings.masterVolume,
      preferredTempoIncrement:
        state.settings?.preferredTempoIncrement ??
        defaults.settings.preferredTempoIncrement,
    },
  };
};

export const migrateAppState = (state: Partial<AppState>): AppState => {
  const normalized = normalizeAppState(state);
  return {
    ...normalized,
    version: CURRENT_APP_STATE_VERSION,
  };
};

export const loadAppState = (): AppState => {
  const fallback = createInitialAppState();
  const storage = getBrowserStorage();

  if (!storage) {
    return fallback;
  }

  try {
    const raw = storage.getItem(APP_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      typeof parsed.version !== 'number'
    ) {
      storage.removeItem(APP_STORAGE_KEY);
      return fallback;
    }

    if (parsed.version !== CURRENT_APP_STATE_VERSION) {
      const migrated = migrateAppState(parsed);
      saveAppState(migrated);
      return migrated;
    }

    return normalizeAppState(parsed);
  } catch (error) {
    console.warn('Failed to load app state; falling back to defaults.', error);
    try {
      storage.removeItem(APP_STORAGE_KEY);
    } catch {
      // noop
    }
    return fallback;
  }
};

export const saveAppState = (state: AppState): void => {
  const storage = getBrowserStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Failed to persist app state.', error);
  }
};

export const clearAppState = (): void => {
  const storage = getBrowserStorage();
  if (!storage) {
    return;
  }

  try {
    storage.removeItem(APP_STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear persisted app state.', error);
  }
};
