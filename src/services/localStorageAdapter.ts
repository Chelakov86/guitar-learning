import type { AppState, ThemePreference } from '../types/appState';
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

// Legacy SkillProgress format (for migration)
interface LegacySkillProgress {
  skillId: string;
  status: string;
  masteryScore: number;
  lastUpdatedAt: string | null;
}

const normalizeAppState = (state: Partial<AppState>): AppState => {
  const defaults = createInitialAppState();
  const progress = state.progress ?? defaults.progress;

  // Migrate old SkillProgress format (with masteryScore) to new format (with stars)
  const migratedSkills: Record<string, typeof defaults.progress.skills[string]> = {};
  if (progress?.skills) {
    for (const [skillId, skillProgress] of Object.entries(progress.skills)) {
      if (skillProgress && typeof skillProgress === 'object') {
        // Check if it's the old format (has masteryScore) or new format (has stars)
        const oldFormat = 'masteryScore' in skillProgress;
        const newFormat = 'stars' in skillProgress;
        
        if (oldFormat && !newFormat) {
          // Migrate from old format: convert masteryScore (0-100) to stars (0-3)
          const oldProgress = skillProgress as unknown as LegacySkillProgress;
          const masteryScore = typeof oldProgress.masteryScore === 'number' 
            ? oldProgress.masteryScore 
            : 0;
          const stars = masteryScore >= 90 ? 3 : masteryScore >= 70 ? 2 : masteryScore >= 50 ? 1 : 0;
          
          migratedSkills[skillId] = {
            skillId: oldProgress.skillId || skillId,
            status: (oldProgress.status || 'locked') as typeof defaults.progress.skills[string]['status'],
            stars: stars as 0 | 1 | 2 | 3,
            lastUpdatedAt: oldProgress.lastUpdatedAt ?? null,
          };
        } else if (newFormat) {
          // Already in new format, just ensure it's valid
          const newProgress = skillProgress as typeof defaults.progress.skills[string];
          migratedSkills[skillId] = {
            skillId: newProgress.skillId || skillId,
            status: newProgress.status || 'locked',
            stars: typeof newProgress.stars === 'number' && newProgress.stars >= 0 && newProgress.stars <= 3
              ? (newProgress.stars as 0 | 1 | 2 | 3)
              : 0,
            lastUpdatedAt: newProgress.lastUpdatedAt ?? null,
          };
        }
      }
    }
  }

  return {
    version:
      typeof state.version === 'number' ? state.version : defaults.version,
    userProfile: state.userProfile ?? null,
    progress: {
      lessons: progress?.lessons ?? {},
      skills: migratedSkills,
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
        themePreference: ((): ThemePreference => {
          const preference = state.settings?.themePreference;
          return preference === 'system' || preference === 'light' || preference === 'dark'
            ? preference
            : defaults.settings.themePreference;
        })(),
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
