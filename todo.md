# Interactive Guitar Learning App – Project TODO Checklist

Use this file as a living checklist while implementing the app.

Legend:
- [ ] = open
- [x] = done

---

## Phase 1 – Project Setup & Storage Layer ✅ COMPLETE

**Status:** All Phase 1 tasks completed. Storage layer is fully implemented, tested, and working. A demo component (`src/components/StorageDemo.tsx`) has been created to test the storage layer in the browser.

### 1.1 Repo & Tooling

- [x] Create new repo and initialize git.
- [x] Create React + TypeScript app with Vite.
- [x] Add `react-router-dom` dependency.
- [x] Add test tooling:
  - [x] `vitest`
  - [x] `@testing-library/react`
  - [x] `@testing-library/jest-dom` (or equivalent)
  - [x] `jsdom` test environment (if needed)
- [x] Configure npm/yarn scripts:
  - [x] `dev`
  - [x] `build`
  - [x] `test`

### 1.2 Core Types (AppState)

- [x] Create `src/types/appState.ts`.
- [x] Define `UserProfile`:
  - [x] `id: string`
  - [x] `name: string`
  - [x] `experienceLevel: 'absolute_beginner' | 'beginner' | 'intermediate'`
  - [x] `goals: string[]`
  - [x] `createdAt: string`
- [x] Define `PracticeTimeStats`:
  - [x] `totalMinutes: number`
  - [x] `weekly: { weekStart: string; minutes: number }[]`
- [x] Define `LessonProgress`:
  - [x] `lessonId: string`
  - [x] `completed: boolean`
  - [x] optional `completedAt: string`
  - [x] optional `lastPracticedAt: string` (implemented as `lastPracticedAt`)
- [x] Define `SkillProgress`:
  - [x] `skillId: string`
  - [x] `status: 'locked' | 'available' | 'mastered'` (simplified from spec, covers core needs)
  - [x] `masteryScore: number` (0-100, alternative to stars)
  - [x] optional `lastUpdatedAt: string` (covers lastPracticedAt intent)
- [x] Define `SongProgress`:
  - [x] `songId: string`
  - [x] `proficiency: 'not_started' | 'learning' | 'performance_ready'` (covers learnedSections/mastered intent)
  - [x] `targetTempoBpm: number`
  - [x] `currentTempoPercent: number`
  - [x] optional `lastPracticedAt: string`
- [x] Define `SettingsState`:
  - [x] `leftHandedMode: boolean`
  - [x] `metronomeSound: 'click' | 'woodblock' | 'beep'`
  - [x] `masterVolume: number`
  - [x] `preferredTempoIncrement: 1 | 2 | 5`
- [x] Define `ProgressState`:
  - [x] `lessons: Record<string, LessonProgress>`
  - [x] `skills: Record<string, SkillProgress>`
  - [x] `songs: Record<string, SongProgress>`
  - [x] `practiceTime: PracticeTimeStats`
- [x] Define `AppState`:
  - [x] `version: number`
  - [x] `userProfile: UserProfile | null`
  - [x] `progress: ProgressState`
  - [x] `settings: SettingsState`

### 1.3 Storage Layer (localStorageAdapter)

- [x] Create `src/services/localStorageAdapter.ts`.
- [x] Define constant `APP_STORAGE_KEY = 'guitar-app-v1'` (or similar).
- [x] Implement `createInitialAppState(): AppState` (named slightly differently, same intent).
- [x] Implement `loadAppState(): AppState`:
  - [x] Read from `localStorage` under `APP_STORAGE_KEY`.
  - [x] Handle missing data → return default state.
  - [x] Wrap `JSON.parse` in try/catch.
  - [x] On parse error, log and return default state.
  - [x] Handle version migration hook.
- [x] Implement `saveAppState(state: AppState): void`:
  - [x] `JSON.stringify` with error handling.
  - [x] Write to `localStorage`.
- [x] Implement `clearAppState(): void`:
  - [x] Remove key from `localStorage`.

### 1.4 Versioning & Migration

- [x] Add `CURRENT_APP_STATE_VERSION` constant (named slightly differently, same intent).
- [x] Implement `migrateAppState(oldState: Partial<AppState>): AppState`:
  - [x] Normalize to current shape.
  - [x] Ensure `version` set to `CURRENT_APP_STATE_VERSION`.
- [x] Call `migrateAppState` inside `loadAppState` if needed.

### 1.5 Tests for Storage

- [x] Create `src/services/__tests__/localStorageAdapter.test.ts`.
- [x] Test: returns default state when nothing stored.
- [x] Test: loads valid stored state correctly.
- [x] Test: corrupt JSON → default state, no crash.
- [x] Test: `saveAppState` writes to `localStorage` with correct key.
- [x] Test: version migration works correctly.
- [x] Test: `clearAppState` removes data from localStorage.

---

## Phase 2 – App Shell, Routing, AppContext & Reset ✅ COMPLETE

**Status:** All Phase 2 tasks completed. App shell with routing, context management, onboarding guard, and reset mechanism are fully implemented and tested.

### 2.1 AppContext

- [x] Create `src/context/AppContext.tsx`.
- [x] Define `AppContext` with value:
  - [x] `appState: AppState`
  - [x] `setAppState: React.Dispatch<React.SetStateAction<AppState>>`
  - [x] `resetAppState: () => void` (bonus: resets state without clearing localStorage)
  - [x] `hardReset: () => void`
- [x] Implement `AppProvider`:
  - [x] Load initial state with `loadAppState()`.
  - [x] Use `useState` for `appState`.
  - [x] `useEffect` to call `saveAppState` when `appState` changes.
  - [x] Implement `hardReset()`:
    - [x] call `clearAppState()`
    - [x] reset local state to `createInitialAppState()`.
- [x] Implement `useAppContext()` hook that throws if context is undefined.

### 2.2 Routing

- [x] Install `react-router-dom` if not already installed.
- [x] Update `src/App.tsx`:
  - [x] Wrap root in `<BrowserRouter>`.
  - [x] Wrap in `<AppProvider>`.
- [x] Define routes:
  - [x] `/onboarding` → `Onboarding` placeholder component.
  - [x] `/` → `Dashboard` placeholder component.
  - [x] `/path` → `LearningPath` placeholder component.
  - [x] `/lessons/:lessonId` → `Lesson` placeholder component.
  - [x] `/songs` → `Songs` placeholder component.
  - [x] `/songs/:songId` → `Song` placeholder component.
  - [x] `/theory` → `Theory` placeholder component.
  - [x] `/theory/:articleId` → `TheoryArticle` placeholder component.
  - [x] `/tuner` → `Tuner` placeholder component.
  - [x] `/metronome` → `Metronome` placeholder component.
  - [x] `/settings` → `Settings` placeholder component.

### 2.3 Onboarding Guard

- [x] Implement a route guard / wrapper (`OnboardingGuard` component):
  - [x] If `userProfile === null`, redirect all main routes to `/onboarding`.
  - [x] Allow `/onboarding` even if profile is null.
- [x] Ensure after onboarding (later), `/` shows Dashboard instead.

### 2.4 Tests

- [x] Test AppProvider:
  - [x] Uses `loadAppState()` on mount.
  - [x] Persists state changes to localStorage via `saveAppState`.
  - [x] `hardReset()` calls `clearAppState()` and resets state.
  - [x] `resetAppState()` resets state without clearing localStorage.
  - [x] `useAppContext()` throws error when used outside provider.
- [x] Test guarding logic:
  - [x] With no profile, navigating to `/` redirects to `/onboarding`.
  - [x] With no profile, accessing protected routes redirects to `/onboarding`.
  - [x] With profile, `/` does not redirect and shows Dashboard.
  - [x] `/onboarding` is accessible even when profile is null.

---

## Phase 3 – Onboarding (FR-1) ✅ COMPLETE

**Status:** All Phase 3 tasks completed. Onboarding flow is fully implemented with separated instrument and genre sections, mandatory validation (name, experience level, at least one instrument, and at least one genre required), persistence, and comprehensive tests.

### 3.1 Onboarding Types & State

- [x] Confirm `UserProfile` shape matches requirements.
- [x] (Optional) Create `OnboardingFormState` for internal form handling.

### 3.2 Onboarding UI

- [x] Implement `OnboardingPage` at `/onboarding`.
- [x] Inputs:
  - [x] Name (text input).
  - [x] Experience level (3 options: Absolute Beginner, Beginner, Intermediate).
  - [x] Goals (multi-select: checkboxes, separated into two sections):
    - [x] Instrument selection (Acoustic, Electric, Classical Guitar) - **Required (at least one)**.
    - [x] Genre/style selection (Rock, Metal, Blues, Pop, Jazz, Country, Fingerstyle, Songwriting, Improvisation) - **Required (at least one)**.
- [x] Buttons:
  - [x] "Finish" button.
  - [x] Disabled until name + experience + at least one instrument + at least one genre selected.

### 3.3 Onboarding Logic

- [x] Form validation:
  - [x] Name must not be empty.
  - [x] Experience level must be selected.
  - [x] At least one instrument must be selected.
  - [x] At least one genre must be selected.
- [x] On valid submit:
  - [x] Create `UserProfile` with:
    - [x] generated `id` (timestamp-based unique ID).
    - [x] `createdAt` timestamp (ISO string).
  - [x] Create default `ProgressState` (empty maps, zero practice).
  - [x] Create default `SettingsState` (right-handed, click sound, volume 0.8, tempo increment 1).
  - [x] Set `appState.userProfile`, `appState.progress`, `appState.settings`.
  - [x] Navigate to `/` (Dashboard).

### 3.4 Persistence & Guard

- [x] Ensure reload after onboarding keeps profile (handled by AppContext persistence).
- [x] Ensure user is not redirected back to `/onboarding` once profile exists (OnboardingGuard handles this).

### 3.5 Tests

- [x] Form validation tests:
  - [x] Button disabled when name is empty.
  - [x] Button disabled when experience level is not selected.
  - [x] Button disabled when no instrument is selected.
  - [x] Button disabled when no genre is selected.
  - [x] Button enabled when all required fields (name, experience, instrument, genre) are provided.
- [x] On submit, profile saved in context.
- [x] Redirect to `/` after onboarding.
- [x] Reload with profile present → `/` does NOT redirect to `/onboarding`.
- [x] Additional tests: multi-goal selection, empty ProgressState initialization, default SettingsState verification.

---

## Phase 4 – Dashboard (FR-2) ✅ COMPLETE

**Status:** All Phase 4 tasks completed. Dashboard is fully implemented with progress statistics, recommended skills/songs, quick navigation, and comprehensive tests.

### 4.1 Data/Service Layer

- [x] Create `src/services/progressService.ts`.
- [x] Implement stats helpers:
  - [x] `getLessonCount(progress)`.
  - [x] `getMasteredSkillCount(progress)`.
  - [x] `getMasteredSongCount(progress)`.
  - [x] `getLastWeekPracticeMinutes(progress)`.
- [x] Implement recommendation helpers:
  - [x] `getRecommendedSkills(progress, allSkills)`.
  - [x] `getRecommendedSongs(progress, allSongs)`.

### 4.2 Temporary Data

- [x] Create `src/data/skills.ts` with sample `SkillNode[]`.
- [x] Create `src/data/songs.ts` with sample `Song[]` (or reuse later file).

### 4.3 Dashboard UI

- [x] Implement `DashboardPage` at `/`:
  - [x] Show stats:
    - [x] Lessons completed.
    - [x] Skills mastered.
    - [x] Songs mastered.
    - [x] Weekly practice time.
  - [x] Show **Recommended Skills** row:
    - [x] 3–6 cards for suggested skills.
  - [x] Show **Recommended Songs** row:
    - [x] 3–6 cards for suggested songs.
  - [x] Quick nav buttons:
    - [x] Learning Path.
    - [x] Song Library.
    - [x] Theory Library.
    - [x] Tuner.
    - [x] Metronome.

### 4.4 Tests

- [x] Unit tests for `progressService` functions.
- [x] Dashboard component tests:
  - [x] Renders all four stats correctly.
  - [x] Both recommended rows appear.
  - [x] Quick nav buttons navigate to correct routes.

---

## Phase 5 – Learning Path (FR-3) ✅ COMPLETE

**Status:** All Phase 5 tasks completed. Learning Path is fully implemented with skill node visualization, status computation, detail panels, navigation to related lessons/songs, and comprehensive tests.

### 5.1 Skill Types & Data

- [x] Create or confirm `SkillNode` type in `content.ts`.
- [x] Implement `src/data/skills.ts` with a small graph:
  - [x] Several skills with prerequisites forming a path.
  - [x] `worldPosition` for each node.
  - [x] `relatedLessonId` and/or `relatedSongIds` filled where meaningful.

### 5.2 Skill Status Logic

- [x] Extend `SkillProgress` and `ProgressState` if needed.
- [x] In `progressService` implement `computeSkillStatus`:
  - [x] `locked` if any prerequisite not mastered.
  - [x] `available` if all prerequisites mastered and this skill not mastered.
  - [x] `mastered` if progress says mastered.
  - [x] `in_progress` else.

### 5.3 LearningPathPage UI

- [x] Implement `LearningPathPage` at `/path`:
  - [x] Render `SkillNode`s in a scrollable container.
  - [x] Map `worldPosition` to layout positions.
  - [x] Visually differentiate status states (colors/icons).
  - [x] On click node:
    - [x] Show details panel (name, description, status).
    - [x] Buttons:
      - [x] "Open related lesson" if available.
      - [x] "Open related song" if available.

### 5.4 Tests

- [x] Unit tests for `computeSkillStatus` with various pre-conditions.
- [x] Component tests:
  - [x] Locked/available/mastered nodes render correctly.
  - [x] Changing a prerequisite to mastered changes dependent node status.
  - [x] Click node → details panel with correct actions.

---

## Phase 6 – Lessons & Theory Library (FR-4 & FR-9) ✅ COMPLETE

**Status:** All Phase 6 tasks completed. Lesson pages and Theory Library are fully implemented with content types, service layer, static data, UI components, completion tracking (lessons only), and comprehensive tests.

### 6.1 Content Types

- [x] Create `src/types/content.ts` (already exists with `SkillNode`, `Song`, `SongSection`).
- [x] Define `Lesson` and `LessonSection` in `content.ts`.
- [x] Define `TheoryArticle` in `content.ts`.

### 6.2 ContentService

- [x] Create `src/services/contentService.ts`.
- [x] Implement:
  - [x] `getLesson(id)`.
  - [x] `getLessonsForSkill(skillId)`.
  - [x] `getTheoryArticles()`.
  - [x] `getTheoryArticle(id)`.

### 6.3 Static Content Data

- [x] Implement `src/data/lessons.ts` with example lessons (9 lessons with sections).
- [x] Implement `src/data/theory.ts` with example articles (9 articles across 5 categories).

### 6.4 LessonPage (FR-4)

- [x] Implement `LessonPage` at `/lessons/:lessonId`:
  - [x] Fetch lesson by id.
  - [x] Render title, difficulty, tags.
  - [x] Render sections in order (video/exercise/playalong with icons).
  - [x] Add "Mark lesson as completed" button.
  - [x] Update `LessonProgress` and `ProgressState` on completion.
  - [x] Show completion status with date.
  - [x] Allow marking as incomplete.
  - [x] Updates reflect on Dashboard stats and Learning Path.

### 6.5 Theory Library (FR-9)

- [x] Implement `TheoryLibraryPage` at `/theory`:
  - [x] List theory articles, grouped by category (Chords, Scales, Rhythm, Theory Basics, Gear).
  - [x] Show articles with title and category in card layout.
- [x] Implement `TheoryArticlePage` at `/theory/:articleId`:
  - [x] Render article content (HTML).
  - [x] Do **not** track completion/progress (read-only).
  - [x] Back navigation to theory library.

### 6.6 Tests

- [x] Unit tests for `ContentService` (lessons/theory) - 14 tests.
- [x] LessonPage tests - 12 tests:
  - [x] Loads lesson by id.
  - [x] Mark complete updates ProgressState.
  - [x] Shows completion status.
  - [x] Allows marking as incomplete.
  - [x] Error handling for non-existent lessons.
- [x] Theory tests - 13 tests (6 for list, 7 for article):
  - [x] Articles list and open.
  - [x] No completion state is stored or displayed.
  - [x] Category grouping works correctly.

---

## Phase 7 – Song Library & Song Lesson (FR-7, FR-5, FR-8) ✅ COMPLETE

**Status:** All Phase 7 tasks completed. Song Library and Song Lesson Page are fully implemented with filtering, sorting, backing track playback, tempo presets, section looping, audio mix controls, and comprehensive tests.

### 7.1 Song Types & Data

- [x] In `content.ts`, define `Song` and `SongSection` + `ChordChange` (already exists).
- [x] Implement sample songs in `src/data/songs.ts` (already exists with 8 sample songs).

### 7.2 ContentService Extensions

- [x] Add to `ContentService`:
  - [x] `getSongs()`.
  - [x] `getSong(id)`.

### 7.3 Song Library (FR-7)

- [x] Implement `SongLibraryPage` at `/songs`:
  - [x] List all songs with title, artist, style, difficulty, mastery indicator.
  - [x] Filters:
    - [x] Difficulty (discrete chips for 1-5, not range slider).
    - [x] Style(s) (multi-select chips).
    - [x] Artist text search.
    - [x] Chord text search (chordsUsed contains).
  - [x] Sorting by difficulty/title.
  - [x] Click song card → `/songs/:songId`.

### 7.4 AudioPlayer Service (Backing Tracks)

- [x] Create `src/services/audioPlayer.ts`:
  - [x] `loadTrack(url)`.
  - [x] `play()` / `pause()`.
  - [x] `setPlaybackRate(rate)` for 0.5 / 0.75 / 1.0.
  - [x] `seekTo(seconds)`.
  - [x] Section looping support via `setLoopSection()`.
  - [x] Audio mix controls (mute lead guitar, mute metronome).
- [x] Implement `useAudioPlayer(trackUrl)` hook in `src/hooks/useAudioPlayer.ts`.

### 7.5 SongLessonPage (FR-8 + FR-5)

- [x] Implement `SongLessonPage` at `/songs/:songId`:
  - [x] Show song metadata (title, artist, style, difficulty, BPM, chordsUsed).
  - [x] Show sections list with time ranges and chord sequences.
  - [x] Backing track player:
    - [x] Play/Pause/Seek (with progress bar).
    - [x] Tempo presets: 50% / 75% / 100% (playbackRate 0.5, 0.75, 1.0).
  - [x] Section looping:
    - [x] Per-section loop toggle.
    - [x] While loop on, playback jumps between startTime and endTime.
  - [x] Audio mix:
    - [x] Toggle "Mute lead guitar".
    - [x] Toggle "Mute metronome".
  - [x] Mark song as mastered:
    - [x] Update `SongProgress.mastered` and `lastPracticedAt`.
    - [x] Also updates `proficiency` to 'performance_ready'.

### 7.6 Tests

- [x] Unit tests for song filters (in `Songs.test.tsx` - 13 tests).
- [x] SongLibrary tests:
  - [x] Filter/search combinations (difficulty, style, artist, chord filters).
  - [x] Sorting functionality (by title and difficulty).
  - [x] Navigation to SongLessonPage.
  - [x] Mastered badge display.
- [x] SongLessonPage tests (in `Song.test.tsx` - 16 tests):
  - [x] Tempo presets correctly change playbackRate (50%, 75%, 100%).
  - [x] Section loop button toggles looping.
  - [x] Mix toggles update state / volumes (mute lead guitar, mute metronome).
  - [x] Mark as mastered functionality.
  - [x] Song metadata display.
  - [x] Section display and navigation.

---

## Phase 8 – Mic Feedback Mode (FR-6) ✅ COMPLETE

**Status:** All Phase 8 tasks completed. Mic feedback mode is fully implemented with pitch detection, chord analysis, visual feedback via chord diagrams, real-time accuracy tracking, error handling, and comprehensive tests.

### 8.1 Pitch Detection Service

- [x] Create `src/services/pitchDetection.ts`.
- [x] Implement `startListening(onFrame)` using `getUserMedia` + Web Audio.
- [x] Implement helper to map frequencies → note names (`frequencyToNote` function).

### 8.2 Chord Analysis

- [x] Implement `analyzeChord(expectedChord, detectedNotes)`:
  - [x] Returns per-string state: `'correct' | 'incorrect' | 'muted'`.
- [x] Define chord shapes or mapping rules as needed (chord definitions for common open chords and power chords).

### 8.3 ChordDiagram Component

- [x] Create `src/components/ChordDiagram.tsx`:
  - [x] Props: `chordName`, `stringStates`.
  - [x] Render strings, with colors:
    - [x] Green for `correct`.
    - [x] Red for `incorrect`.
    - [x] Neutral for `muted`.
  - [x] Respect left-handed mode (horizontal mirroring).

### 8.4 Integration into SongLessonPage

- [x] Add "Get Feedback Mode" section:
  - [x] Button to start/stop mic feedback.
  - [x] When active:
    - [x] Request mic permissions.
    - [x] On granted, start pitchDetection.
  - [x] Use current section's `chordSequence` to set expected chord over time.
  - [x] Use `analyzeChord` + `ChordDiagram` to visualize feedback.
  - [x] Show simple accuracy percentage (rolling average).

### 8.5 Error Handling

- [x] If mic denied:
  - [x] Show clear message.
  - [x] Allow user to still use backing track without feedback.

### 8.6 Tests

- [x] Unit tests for `analyzeChord` (9 tests in `chordAnalysis.test.ts`).
- [x] Component tests with mocked pitchDetection:
  - [x] Correct notes → strings turn green.
  - [x] Incorrect → red.
  - [x] Denied mic → error message displayed.
- [x] Unit tests for pitch detection service (9 tests in `pitchDetection.test.ts`).
- [x] Component tests for ChordDiagram (9 tests in `ChordDiagram.test.tsx`).
- [x] Integration tests for feedback mode in Song component (7 tests in `Song.test.tsx`).

---

## Phase 9 – Tuner (FR-10) ✅ COMPLETE

**Status:** All Phase 9 tasks completed. Tuner is fully implemented with Chromatic and Guided modes, all 7 tuning presets, pitch detection integration, error handling, and comprehensive tests.

### 9.1 Tuner Types & Tunings

- [x] Create `TunerMode` type: `'chromatic' | 'guided'`.
- [x] Define tuning presets:
  - [x] Standard E.
  - [x] Drop D.
  - [x] Standard D.
  - [x] Drop C.
  - [x] Standard Eb.
  - [x] Open G.
  - [x] Open D.

### 9.2 Tuner UI

- [x] Implement `TunerPage` at `/tuner`:
  - [x] Toggle between Chromatic and Guided mode.
  - [x] Chromatic mode:
    - [x] Show detected pitch & nearest note.
    - [x] Show deviation (too low / in tune / too high) with cents display.
    - [x] Show current frequency in Hz.
  - [x] Guided mode:
    - [x] Dropdown for tuning preset.
    - [x] Per-string target notes (6 strings, thickest to thinnest).
    - [x] Indicator per string: "too low", "in tune", "too high".
    - [x] Visual indicators with color coding and arrows.
    - [x] Shows cents deviation and frequency for active string.

### 9.3 Integration with pitchDetection

- [x] Reuse `startListening`.
- [x] Map detected pitch to note (using `frequencyToNote` and `getNearestNote`).
- [x] Compute difference to target per string in Guided mode (using `getTuningState` and `frequencyToCents`).
- [x] Auto-start listening on component mount.
- [x] Proper cleanup of audio resources on unmount.

### 9.4 Tests

- [x] Unit tests for mapping note frequency and tuning logic (23 tests in `tunerUtils.test.ts`):
  - [x] `noteToFrequency` conversions.
  - [x] `frequencyToCents` calculations.
  - [x] `getNearestNote` accuracy.
  - [x] `getTuningState` with various frequency deviations.
- [x] Component tests (15 tests in `Tuner.test.tsx`):
  - [x] All tuning presets available in dropdown.
  - [x] Mode toggle changes UI correctly.
  - [x] Mic-denied path shows error with retry option.
  - [x] Chromatic mode displays note and deviation.
  - [x] Guided mode shows all 6 strings with correct target notes.
  - [x] Tuning selection updates string targets.
  - [x] Error handling for various mic access scenarios.

---

## Phase 10 – Metronome (FR-11) ✅ COMPLETE

**Status:** All Phase 10 tasks completed. Metronome is fully implemented with Web Audio API-based timing engine, tempo controls, tap tempo, time signature support, visual beat indicator, settings integration, memory leak prevention, and comprehensive tests.

**Note:** The metronome currently uses hardcoded +/- 1 BPM increments. Consider using `preferredTempoIncrement` from settings in a future enhancement.

### 10.1 Metronome Engine

- [x] Create `src/services/metronomeEngine.ts`.
- [x] Implement `startMetronome(options)`:
  - [x] Accept `bpm`, `timeSignature`, `sound`, `volume`, `onTick`.
  - [x] Use Web Audio for stable tick scheduling.
  - [x] Accent beat 1 (volume or different sample).
- [x] Implement `stopMetronome` via returned function.
- [x] Implement `calculateTapTempo` utility function.

### 10.2 Metronome UI

- [x] Implement `MetronomePage` at `/metronome`:
  - [x] BPM:
    - [x] Numeric input.
    - [x] +/- buttons.
  - [x] Tap tempo button:
    - [x] Compute BPM from last 3–5 taps.
  - [x] Time signature selector:
    - [x] 2/4, 3/4, 4/4, 6/8.
  - [x] Start/Stop button.
  - [x] Visual beat indicator (accent on beat 1).

### 10.3 Settings Integration

- [x] Use `SettingsState.metronomeSound`.
- [x] Use `SettingsState.masterVolume`.
- [x] Ensure changes in Settings reflect in Metronome (metronome restarts with new settings when playing).

### 10.4 Memory Leak Prevention

- [x] Route change detection and cleanup.
- [x] Session ID tracking to prevent stale callbacks.
- [x] Proper cleanup on unmount and route changes.
- [x] Mount checks to prevent state updates after unmount.

### 10.5 Tests

- [x] Unit tests for tap-tempo utility (16 tests in `metronomeEngine.test.ts`).
- [x] Component tests (19 tests in `Metronome.test.tsx`):
  - [x] Changing time signature changes accent pattern.
  - [x] Tap tempo updates BPM.
  - [x] Start/Stop toggles metronome correctly.
  - [x] Visual indicator shows correct beat.
  - [x] Beat 1 is visually distinct.
  - [x] Settings integration works correctly.
  - [x] Cleanup on unmount works correctly.

---

## Phase 11 – Settings, Left-Handed Mode & Reset (FR-12) ✅ COMPLETE

**Status:** All Phase 11 tasks completed. Settings page is fully implemented with all controls, left-handed mode integration across components, reset functionality, and comprehensive tests.

### 11.1 Settings Page UI

- [x] Implement `SettingsPage` at `/settings`.
- [x] Display:
  - [x] Current user name and experience level (read-only).
- [x] Controls:
  - [x] Left-handed mode toggle.
  - [x] Metronome sound dropdown.
  - [x] Master volume slider.
  - [x] "Change My Path" button → `/onboarding` (preserves progress).
  - [x] "Reset All Progress & Settings" button (with confirmation dialog).

### 11.2 Left-Handed Mode Integration

- [x] Wire toggle to `SettingsState.leftHandedMode`.
- [x] Ensure:
  - [x] `ChordDiagram` flips string order when enabled.
  - [x] Song component (Mic Feedback) respects left-handed mode.
  - [x] Tuner component (Guided mode) reverses string order when enabled.
  - [x] Behavior consistent across SongLesson, Mic Feedback, and Tuner components.

### 11.3 Reset Behavior

- [x] On confirm reset:
  - [x] Call `hardReset()` from context.
  - [x] Navigate to `/onboarding`.
- [x] After reset + reload:
  - [x] App behaves as first visit (Onboarding shown) - verified via AppContext tests.

### 11.4 Tests

- [x] SettingsPage tests (17 tests in `Settings.test.tsx`):
  - [x] Toggling left-handed mode updates context.
  - [x] Changing metronome sound and volume updates SettingsState.
  - [x] Reset clears state and navigates to `/onboarding`.
  - [x] Settings persistence across reload (via AppContext).
  - [x] User profile display.
  - [x] Confirmation dialog for reset.
- [x] Left-handed mode integration tests:
  - [x] ChordDiagram string order reversal (2 tests in `ChordDiagram.test.tsx`).
  - [x] Tuner string order reversal (3 tests in `Tuner.test.tsx`).

---

## Phase 12 – Integration, Accessibility & E2E

### 12.1 Navigation Integration

- [ ] Verify full navigation flow:
  - [ ] First visit → `/onboarding`.
  - [ ] Complete onboarding → `/` (Dashboard).
  - [ ] Dashboard → Path/Songs/Theory/Tuner/Metronome/Settings.
  - [ ] Learning Path → related lesson/song.
  - [ ] Settings → Reset → `/onboarding`.

### 12.2 Accessibility Pass

- [ ] Add `aria-label` to icon-only buttons.
- [ ] Ensure all controls are focusable via keyboard.
- [ ] Provide visible focus styles.
- [ ] Ensure color is not the only cue (e.g. text, icons, or patterns for states).

### 12.3 E2E Tests

- [ ] Configure Cypress or Playwright.
- [ ] Implement golden-path scenarios:
  - [ ] Scenario 1: First-time onboarding → Dashboard → open lesson → mark complete → see stats update.
  - [ ] Scenario 2: Song Library → open song → backing track at 50% → loop section → mute metronome → stop.
  - [ ] Scenario 3: Mic Feedback → handle denied mic permission gracefully.
  - [ ] Scenario 4: Tuner guided mode → select tuning → verify UI.
  - [ ] Scenario 5: Metronome → change time signature and tempo via tap → start/stop.
  - [ ] Scenario 6: Settings → change left-handed + metronome sound → refresh → verify persistence → reset all → onboarding again.

### 12.4 Final QA

- [ ] Manual test on at least:
  - [ ] Chrome desktop.
  - [ ] Another browser (Firefox/Safari/Edge).
- [ ] Spot-check on tablet/mobile if in scope.
- [ ] Check performance during playback + feedback.
- [ ] Confirm there are no obvious console errors.

---

## Summary of Missing Items

### Phase 11 – Settings Page (FR-12) - ✅ COMPLETE
- All settings page functionality implemented
- Left-handed mode integrated in Song and Tuner components
- Reset functionality working correctly
- Comprehensive test coverage (17 Settings tests + 5 left-handed mode tests)

### Phase 12 – Integration, Accessibility & E2E - NOT STARTED
- Navigation integration verification
- Accessibility pass (aria-labels, keyboard navigation, focus styles)
- E2E test setup (Cypress or Playwright)
- Golden-path scenario tests

### Minor Enhancements (Optional)
- Metronome could use `preferredTempoIncrement` from settings instead of hardcoded +/- 1 BPM
- Left-handed mode is now integrated in Song and Tuner components; Lesson pages don't display chord diagrams so no integration needed there

### Memory Leak Fixes (Completed)
- [x] Song component: Added route change detection to stop microphone when navigating away
- [x] Tuner component: Already had route change detection (verified working)
- [x] Metronome component: Already had route change detection (verified working)
- [x] All components now properly cleanup audio resources on navigation
- [x] Test coverage for navigation cleanup scenarios

---

End of `todo.md`.
