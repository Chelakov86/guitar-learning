import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  APP_STORAGE_KEY,
  clearAppState,
  loadAppState,
  saveAppState,
} from '../localStorageAdapter';
import type { AppState } from '../../types/appState';
import {
  CURRENT_APP_STATE_VERSION,
  createInitialAppState,
} from '../../types/appState';

const installMockStorage = () => {
  let store: Record<string, string> = {};

  const storage: Storage = {
    getItem: vi.fn((key: string) => (key in store ? store[key] : null)),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
    get length() {
      return Object.keys(store).length;
    },
  } as Storage;

  Object.defineProperty(window, 'localStorage', {
    value: storage,
    configurable: true,
  });

  return {
    storage,
    seed: (value: string) => {
      store[APP_STORAGE_KEY] = value;
    },
    readStore: () => ({ ...store }),
  };
};

describe('localStorageAdapter', () => {
  let helpers: ReturnType<typeof installMockStorage>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    helpers = installMockStorage();
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
  });

  it('returns defaults when nothing is stored', () => {
    const result = loadAppState();
    expect(result).toEqual(createInitialAppState());
  });

  it('parses and returns valid JSON state', () => {
    const stored: AppState = {
      ...createInitialAppState(),
      userProfile: {
        id: 'user-1',
        name: 'Mia',
        experienceLevel: 'beginner',
        goals: ['play blues faster'],
        createdAt: new Date().toISOString(),
      },
        settings: {
          leftHandedMode: true,
          metronomeSound: 'woodblock',
          masterVolume: 0.6,
          preferredTempoIncrement: 2,
          themePreference: 'light',
        },
    };

    helpers.seed(JSON.stringify(stored));

    const result = loadAppState();
    expect(result.userProfile).toEqual(stored.userProfile);
    expect(result.settings).toEqual(stored.settings);
  });

  it('falls back to defaults when JSON is corrupt', () => {
    helpers.seed('{ this is invalid json');

    const result = loadAppState();
    expect(result).toEqual(createInitialAppState());
    expect(helpers.storage.removeItem).toHaveBeenCalledWith(APP_STORAGE_KEY);
  });

  it('saves state with the correct storage key', () => {
    const nextState: AppState = {
      ...createInitialAppState(),
        settings: {
          leftHandedMode: true,
          metronomeSound: 'beep' as const,
          masterVolume: 0.5,
          preferredTempoIncrement: 5 as const,
          themePreference: 'dark',
        },
    };

    saveAppState(nextState);

    expect(helpers.storage.setItem).toHaveBeenCalledWith(
      APP_STORAGE_KEY,
      JSON.stringify(nextState),
    );
  });

  it('migrates older versions to the current version', () => {
    const legacyState = {
      ...createInitialAppState(),
      version: CURRENT_APP_STATE_VERSION - 1,
    };
    helpers.seed(JSON.stringify(legacyState));

    const result = loadAppState();
    expect(result.version).toBe(CURRENT_APP_STATE_VERSION);
    expect(helpers.storage.setItem).toHaveBeenCalledWith(
      APP_STORAGE_KEY,
      JSON.stringify(result),
    );
  });

  it('clears stored state via clearAppState', () => {
    helpers.seed(JSON.stringify(createInitialAppState()));

    clearAppState();

    expect(helpers.storage.removeItem).toHaveBeenCalledWith(APP_STORAGE_KEY);
  });
});
