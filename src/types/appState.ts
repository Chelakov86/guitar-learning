export type ExperienceLevel = 'absolute_beginner' | 'beginner' | 'intermediate';

export type MetronomeSound = 'click' | 'woodblock' | 'beep';

export type TempoIncrement = 1 | 2 | 5;

export interface UserProfile {
  id: string;
  name: string;
  experienceLevel: ExperienceLevel;
  goals: string[];
  createdAt: string; // ISO timestamp
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  completedAt: string | null;
  practiceMinutes: number;
  lastPracticedAt: string | null;
}

export type SkillStatus = 'locked' | 'available' | 'in_progress' | 'mastered';

export interface SkillProgress {
  skillId: string;
  status: SkillStatus;
  stars: 0 | 1 | 2 | 3;
  lastUpdatedAt: string | null;
}

export type SongProficiency = 'not_started' | 'learning' | 'performance_ready';

export interface SongProgress {
  songId: string;
  proficiency: SongProficiency;
  mastered: boolean;
  targetTempoBpm: number;
  currentTempoPercent: number; // e.g. 75 => practicing at 75% speed
  lastPracticedAt: string | null;
}

export interface PracticeTimeStats {
  totalMinutes: number;
  weekly: Array<{
    weekStart: string;
    minutes: number;
  }>;
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>;
  skills: Record<string, SkillProgress>;
  songs: Record<string, SongProgress>;
  practiceTime: PracticeTimeStats;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface SettingsState {
  leftHandedMode: boolean;
  metronomeSound: MetronomeSound;
  masterVolume: number; // 0..1
  preferredTempoIncrement: TempoIncrement;
  themePreference: ThemePreference;
}

export interface AppState {
  version: number;
  userProfile: UserProfile | null;
  progress: ProgressState;
  settings: SettingsState;
}

export const CURRENT_APP_STATE_VERSION = 2;

export const createInitialAppState = (): AppState => ({
  version: CURRENT_APP_STATE_VERSION,
  userProfile: null,
  progress: {
    lessons: {},
    skills: {},
    songs: {},
    practiceTime: {
      totalMinutes: 0,
      weekly: [],
    },
  },
    settings: {
      leftHandedMode: false,
      metronomeSound: 'click',
      masterVolume: 0.8,
      preferredTempoIncrement: 1,
      themePreference: 'system',
    },
});
