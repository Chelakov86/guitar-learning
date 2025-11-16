# Interactive Guitar Learning App – Blueprint

## 1. Product Overview

A browser-based, interactive guitar-learning app that:

- Teaches beginners and advancing players songs and core skills.
- Uses backing tracks and live mic feedback to evaluate chord accuracy.
- Guides users via a world-map style learning path of skills and songs.
- Runs entirely client-side (no backend) and persists all state in `localStorage`.

---

## 2. Goals and Non-Goals

### 2.1 Goals

1. Deliver a coherent end-to-end learning flow:
   - Onboarding → Dashboard → Learning Path → Lesson → Practice → Song Library → Tools (Tuner, Metronome).
2. Provide two core practice modes:
   - Backing track practice with song sections and tempo control.
   - Live mic feedback on chords for chord accuracy and timing.
3. Track user progress and practice time locally.
4. Offer a useful MVP that can be extended later (multi-user, cloud sync, collaboration, etc.).

### 2.2 Non-Goals (MVP)

- No user accounts, login, or server-side storage.
- No real-time multiplayer/jam sessions.
- No advanced editing (e.g. custom tab editor).
- No full offline packaging beyond what the browser naturally caches.

---

## 3. System Constraints & Tech Stack

1. **Runtime & storage**
   - 100% client-side, SPA (e.g. React + TypeScript).
   - All state is persisted using the Web Storage API (`localStorage`) per origin.
   - Data format must be stable and versioned so migrations are possible.

2. **Audio**
   - Use Web Audio API for playback, metronome, mixing (backing track vs. click), and basic audio scheduling.
   - Use `MediaDevices.getUserMedia()` for mic access for pitch/chord recognition.

3. **Accessibility**
   - Aim for conformance with WCAG 2.2 AA for core flows: focus order, contrast, keyboard access for main controls.

4. **Target platforms**
   - Modern evergreen browsers (Chrome, Edge, Firefox, Safari) on desktop and tablet.
   - Mobile: best-effort support, but mic features may be limited depending on browser.

---

## 4. Data Model

> Naming is illustrative; you can adjust as needed, but keep fields and semantics.

### 4.1 Root persisted state

```ts
interface AppState {
  version: number;                  // for migrations
  userProfile: UserProfile | null;  // null before onboarding
  progress: ProgressState;
  settings: SettingsState;
}

interface UserProfile {
  id: string;
  name: string;
  experienceLevel: 'absolute_beginner' | 'beginner' | 'intermediate';
  goals: string[];                  // e.g. ["play rock rhythm", "learn barre chords"]
  createdAt: string;                // ISO date
}
```

### 4.2 Progress

```ts
interface ProgressState {
  lessons: Record<string, LessonProgress>;
  skills: Record<string, SkillProgress>;
  songs: Record<string, SongProgress>;
  practiceTime: PracticeTimeStats;
}

interface LessonProgress {
  lessonId: string;
  completed: boolean;
  completedAt?: string;
  lastVisitedAt?: string;
}

interface SkillProgress {
  skillId: string;
  status: 'locked' | 'available' | 'in_progress' | 'mastered';
  stars: 0 | 1 | 2 | 3;
  lastPracticedAt?: string;
}

interface SongProgress {
  songId: string;
  learnedSections: string[];        // e.g. ["intro", "verse1"]
  performanceScore?: number;        // 0–100
  lastPracticedAt?: string;
  mastered: boolean;
}

interface PracticeTimeStats {
  totalMinutes: number;
  weekly: Array<{
    weekStart: string;              // Monday ISO date
    minutes: number;
  }>;
}
```

### 4.3 Settings

```ts
interface SettingsState {
  leftHandedMode: boolean;
  metronomeSound: 'click' | 'woodblock' | 'beep';
  masterVolume: number;             // 0..1
  preferredTempoIncrement: 1 | 2 | 5;
}
```

### 4.4 Content model (read-only, shipped with app)

```ts
interface SkillNode {
  id: string;
  name: string;                     // "Open chords", "Power chords"
  description: string;
  prerequisites: string[];          // other skill ids
  contentType: 'lesson' | 'exercise' | 'song';
  relatedLessonId?: string;
  relatedSongIds?: string[];
  worldPosition: { x: number; y: number }; // for world-map layout
}

interface Lesson {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  skillTags: string[];
  sections: LessonSection[];
}

interface LessonSection {
  id: string;
  title: string;
  type: 'video' | 'exercise' | 'playalong';
  estimatedMinutes: number;
  backingTrackId?: string;
}

interface Song {
  id: string;
  title: string;
  artist: string;
  style: 'rock' | 'pop' | 'blues' | 'metal' | 'jazz' | 'country' | 'other';
  difficulty: 1 | 2 | 3 | 4 | 5;
  requiredSkills: string[];
  chordsUsed: string[];             // e.g. ["C", "G", "Am", "F"]
  bpm: number;
  sections: SongSection[];
}

interface SongSection {
  id: string;                       // "intro", "verse1", ...
  name: string;
  startTime: number;                // seconds in backing track
  endTime: number;
  chordSequence: ChordChange[];
}

interface ChordChange {
  time: number;                     // seconds from section start
  chord: string;                    // e.g. "Am", "G5"
}
```

### 4.5 Theory

```ts
interface TheoryArticle {
  id: string;
  title: string;
  category: 'chords' | 'rhythm' | 'scales' | 'theory_basics' | 'gear';
  contentHtml: string;              // or structured markdown -> rendered
}
```

---

## 5. Functional Requirements (FR-1 – FR-12)

Each FR has a short description and key acceptance criteria.

### FR-1 Onboarding

**Description**  
First-time flow that captures basic profile info and initializes progress.

**Requirements**

- Detect first visit (`userProfile === null` or no state in storage).
- Collect:
  - Name (free text or pseudonym).
  - Experience level (absolute beginner / beginner / intermediate).
  - Main goals (multi-select).
- After completion:
  - Initialize `AppState` with default progress and settings.
  - Navigate to Dashboard.

**Acceptance criteria**

1. First visit → Onboarding.
2. Profile persistence across reload.
3. Validation: continue is disabled until required fields are valid.

---

### FR-2 Dashboard

**Description**  
The home hub showing key stats, recommendations and quick access.

**Requirements**

1. Stats summary:
   - Total lessons completed.
   - Total skills with status `mastered`.
   - Total songs marked `mastered`.
   - Weekly practice time (last full week in `practiceTime.weekly`).
2. Recommended Skills row:
   - 3–6 recommended skill nodes (unlocked, not mastered, relevant).
3. Recommended Songs row:
   - 3–6 songs matching user’s skill level and goals, not yet mastered.
4. Quick links to:
   - Learning Path, Song Library, Theory Library, Tuner, Metronome.

**Acceptance criteria**

1. Stats match stored progress.
2. Two distinct rows: “Recommended Skills” and “Recommended Songs”.
3. Quick navigation buttons route correctly.

---

### FR-3 Learning Path (World Map)

**Description**  
A visual map of skill nodes representing the learning journey.

**Requirements**

- Render `SkillNode`s as nodes on a 2D world map using `worldPosition`.
- Display status (locked, available, in progress, mastered) visually.
- Lock/unlock logic based on prerequisites.
- Clicking a node shows details and actions (start lesson / related song).

**Acceptance criteria**

1. Prerequisite logic correctly changes node status.
2. User can navigate to see all nodes.
3. Node actions are available for unlocked nodes.

---

### FR-4 Lesson Pages

**Description**  
Structured lessons that may include explanations, exercises, and playalong sections.

**Requirements**

- Show lesson metadata and sections.
- Integrate with backing tracks where relevant.
- Track lesson completion.

**Acceptance criteria**

1. Lessons load by id from content model.
2. Completion toggles `LessonProgress.completed` and updates Dashboard.
3. Deep linking by route `/lessons/:id`.

---

### FR-5 Practice Mode: Backing Track

**Description**  
Playback-focused mode for practicing a song or exercise with a backing track.

**Requirements**

- Transport controls.
- Tempo presets: 50% / 75% / 100% of original BPM.
- Section navigation by song sections.

**Acceptance criteria**

1. Tempo presets change playback speed.
2. Section buttons seek to correct start times.
3. (Optional) remember last tempo/section per song.

---

### FR-6 Practice Mode: Mic Feedback

**Description**  
Uses microphone to analyze whether the player is hitting the correct chord at the correct time.

**Requirements**

- Request mic access via `getUserMedia`.
- Show a chord diagram for the expected chord.
- Per-string feedback (green = correct, red = incorrect).
- Accuracy indicator.
- Sync expected chord with backing track chord changes.

**Acceptance criteria**

1. Mic permission handled gracefully.
2. Chord diagram responds to correct/incorrect notes.
3. Expected chord changes in sync with chord sequence.

---

### FR-7 Song Library

**Description**  
Catalog of all available songs with filters and search.

**Requirements**

- Song list with key attributes and mastery status.
- Filters by difficulty, style, artist, chords.
- Sorting by difficulty and title.

**Acceptance criteria**

1. Filters work as expected.
2. Song selection navigates to Song Lesson Page.
3. Mastered songs are visually distinguished.

---

### FR-8 Song Lesson Page

**Description**  
Song-specific page combining playback, sections, and practice.

**Requirements**

- Show song metadata and sections.
- Backing track player with tempo presets (50/75/100%).
- Section looping.
- Audio mix:
  - Mute lead guitar.
  - Mute metronome.
- Optionally combine with mic feedback mode.

**Acceptance criteria**

1. Loop keeps playback within section boundaries.
2. Mix toggles affect lead and click tracks.
3. Tempo presets visually and functionally change speed.

---

### FR-9 Theory Library

**Description**  
Read-only library of theory content.

**Requirements**

- Browseable list by category.
- Article view.
- No completion tracking.

**Acceptance criteria**

1. Articles can be browsed and opened.
2. No progress or completion state displayed.

---

### FR-10 Tuner

**Description**  
Integrated guitar tuner with chromatic and guided modes.

**Requirements**

- Chromatic mode: show detected note and deviation.
- Guided mode with tunings:
  - Standard E, Drop D, Standard D, Drop C, Standard Eb, Open G, Open D.
- Per-string feedback: too low / in tune / too high.

**Acceptance criteria**

1. Mode switching works.
2. All tunings selectable in guided mode.
3. Per-string feedback correctly indicates tuning state.

---

### FR-11 Metronome

**Description**  
Standalone metronome with visual and audio feedback.

**Requirements**

- Tempo controls (40–240 BPM).
- Tap tempo.
- Time signatures: at least 2/4, 3/4, 4/4, 6/8.
- Accent on beat 1.
- Visual beat indicator.
- Uses settings for sound and volume.

**Acceptance criteria**

1. Tap tempo updates BPM.
2. Time signature accent patterns work.
3. Sound/volume reflect user settings.

---

### FR-12 Settings & Reset

**Description**  
User settings and global reset of local data.

**Requirements**

- Settings:
  - Left-handed mode.
  - Metronome sound.
  - Master volume.
  - (Optional) Change path / re-run onboarding.
- Reset All Progress & Settings:
  - Clears `localStorage` state.
  - Returns user to onboarding.

**Acceptance criteria**

1. Left-handed mode flips chord diagrams/fretboard views.
2. Changing settings persists across reload.
3. Reset clears state and shows onboarding on next render.

---

## 6. Non-Functional Requirements

1. Performance:
   - Initial load bundle size target < ~1.5–2 MB uncompressed JavaScript.
   - Backing track playback must be smooth on modern devices.

2. Resilience:
   - Graceful handling of mic-denied, localStorage unavailable or quota issues.

3. Accessibility:
   - Keyboard navigation, visible focus, sufficient contrast.
   - Avoid using color as the sole indicator for critical states.

4. Analytics (optional):
   - If added, track events (lesson completion, practice sessions) in a privacy-preserving way.

---

## 7. Architecture & Modules

### 7.1 Layers

1. Storage Layer
   - `localStorageAdapter` for loading, saving, clearing `AppState` with versioning.

2. Domain Services
   - `ProgressService` for stats and recommendations.
   - `ContentService` for static content (skills, lessons, songs, theory).
   - `PracticeTimeService` for practice session tracking.

3. Audio Services
   - `AudioPlayer` for backing tracks and tempo control.
   - `MetronomeEngine` for timing-stable clicks.
   - `PitchDetection` for mic-based note/chord analysis.

4. UI / Presentation
   - Screens:
     - `Onboarding`, `Dashboard`, `LearningPath`, `LessonPage`, `SongLibrary`, `SongLessonPage`, `TheoryLibrary`, `Tuner`, `Metronome`, `Settings`.
   - Shared components:
     - `ChordDiagram`, `SkillNodeCard`, `SongCard`, `StatCard`, `SectionList`, `WorldMapCanvas`.

5. Routing
   - SPA routes:
     - `/onboarding`
     - `/`
     - `/path`
     - `/lessons/:lessonId`
     - `/songs`
     - `/songs/:songId`
     - `/theory`
     - `/theory/:articleId`
     - `/tuner`
     - `/metronome`
     - `/settings`

---

## 8. Implementation Phases (High Level)

1. App Skeleton & Storage.
2. Onboarding & Dashboard.
3. Learning Path.
4. Lessons & Theory Library.
5. Song Library & Song Lesson with Backing Tracks.
6. Mic Feedback & Tuner.
7. Metronome & Settings integration.
8. Integration, A11y & E2E tests.

---

## 9. Prompt-Based Implementation Guide

The following prompts are designed for stepwise implementation with a code-generation LLM.

---

### Prompt 1: Project Setup & Storage Layer

```text
You are an expert React + TypeScript engineer.

You are building the "Interactive Guitar Learning App" MVP from spec.md. The app is:
- 100% client-side
- Uses localStorage for all persistence
- Uses Web Audio API for audio and getUserMedia for microphone input

GOAL
Set up the project and implement a robust Storage layer that persists a typed AppState to localStorage with versioning and error handling.

TASKS

1. Project Setup
   - Create a new React + TypeScript app using Vite.
   - Add dependencies:
     - react-router-dom
     - Testing: vitest + @testing-library/react + jsdom (or Jest + RTL if you prefer)
   - Add basic scripts for:
     - dev
     - build
     - test

2. Types: Core App State (align with spec.md)
   - In src/types/appState.ts define at least:
     - AppState (root object) with:
       - version: number
       - userProfile: UserProfile | null
       - progress: ProgressState
       - settings: SettingsState
     - UserProfile with:
       - id: string
       - name: string
       - experienceLevel: 'absolute_beginner' | 'beginner' | 'intermediate'
       - goals: string[]
       - createdAt: string (ISO)
     - ProgressState with:
       - lessons: Record<string, LessonProgress>
       - skills: Record<string, SkillProgress>
       - songs: Record<string, SongProgress>
       - practiceTime: PracticeTimeStats
     - PracticeTimeStats:
       - totalMinutes: number
       - weekly: Array<{ weekStart: string; minutes: number }>
     - SettingsState with:
       - leftHandedMode: boolean
       - metronomeSound: 'click' | 'woodblock' | 'beep'
       - masterVolume: number (0..1)
       - preferredTempoIncrement: 1 | 2 | 5
     - Simple progress interfaces:
       - LessonProgress, SkillProgress, SongProgress with fields matching spec intent.

3. Storage Layer
   - Create src/services/localStorageAdapter.ts with a namespaced key, e.g. APP_STORAGE_KEY = 'guitar-app-v1'.
   - Implement:
     - loadAppState(): AppState
       - Reads from localStorage
       - Handles JSON.parse errors in try/catch
       - If data missing or invalid, returns a sensible default initial AppState (version 1, null profile, empty progress, default settings).
     - saveAppState(state: AppState): void
       - Stringifies and writes to localStorage with error handling.
     - clearAppState(): void
       - Removes the key from localStorage.
   - Implement a minimal migration hook:
     - If loaded version !== CURRENT_VERSION, call migrateAppState(oldState) which for now just normalizes and sets CURRENT_VERSION.

4. Tests
   - In src/services/__tests__/localStorageAdapter.test.ts:
     - Test that loadAppState returns defaults when nothing is stored.
     - Test that valid JSON is parsed and returned.
     - Test that corrupt JSON falls back to default and does not crash.
     - Test that saveAppState writes to localStorage with the correct key.

OUTPUT
- TypeScript file(s) defining AppState and related types.
- A tested localStorageAdapter ready to be used by the rest of the app.
```

---

### Prompt 2: App Shell, Routing, AppContext & Reset Flow

```text
You now have:
- A React + TS app created with Vite.
- A typed AppState + localStorageAdapter (loadAppState, saveAppState, clearAppState).

GOAL
Create the core App shell:
- Global AppContext managing AppState
- Routing for all main screens
- A Settings-based "Reset All" flow that clears storage and returns to onboarding

TASKS

1. AppContext
   - Create src/context/AppContext.tsx.
   - Define:
     - AppContext using React.createContext<... | undefined>.
     - AppProvider component that:
       - Calls loadAppState() on mount.
       - Stores AppState in a useState hook.
       - Persists changes via saveAppState() whenever AppState changes.
     - Expose in context:
       - appState: AppState
       - setAppState(updater): React.Dispatch<React.SetStateAction<AppState>>
       - resetAppState(): clears localStorageAdapter and resets to default initial state.

   - Create a custom hook useAppContext() that throws a clear error if used outside AppProvider.

2. Routing
   - Install react-router-dom if not yet installed.
   - In src/App.tsx:
     - Wrap in BrowserRouter and AppProvider.
     - Define routes for:
       - /onboarding
       - / (Dashboard)
       - /path (Learning Path)
       - /lessons/:lessonId
       - /songs
       - /songs/:songId
       - /theory
       - /theory/:articleId
       - /tuner
       - /metronome
       - /settings
     - Temporarily render placeholder components for each route.

3. Onboarding Guard
   - Implement a simple guard:
     - If appState.userProfile is null, navigating to "/" or any main feature route redirects to "/onboarding".
     - After onboarding is complete (future prompt), "/" will show the Dashboard.

4. Reset Flow (no UI yet)
   - Add a function in AppContext: hardReset():
     - Calls clearAppState()
     - Re-initializes state using loadAppState()
   - This will later be wired to a "Reset All Progress & Settings" button in Settings.

5. Tests
   - Add tests for:
     - AppProvider loads initial state from localStorageAdapter.
     - hardReset() calls clearAppState and resets AppState to defaults.
     - Onboarding guard: when userProfile is null, navigating to "/" results in rendering the onboarding placeholder.

OUTPUT
- A working App shell with routing and context.
- A tested reset mechanism ready to be bound to Settings UI later.
```

---

### Prompt 3: Onboarding Flow (FR-1)

```text
You now have:
- AppContext with AppState and reset mechanism.
- Routing with /onboarding and guarded main routes.

GOAL
Implement the onboarding flow that captures user profile data according to spec.md (FR-1) and transitions to the Dashboard.

TASKS

1. Onboarding Data & Types
   - Ensure UserProfile matches:
     - id: string
     - name: string
     - experienceLevel: 'absolute_beginner' | 'beginner' | 'intermediate'
     - goals: string[]
     - createdAt: string
   - If needed, define an OnboardingFormState type for internal use.

2. Onboarding UI (multi-step or single-page)
   - Implement a component OnboardingPage for route /onboarding.
   - Minimum inputs:
     - Name (text)
     - Experience Level (three options)
     - Goals (multi-select checkboxes or pills)
   - Buttons:
     - "Continue" or "Finish" (disabled until required fields valid).
   - UX:
     - When Onboarding completes:
       - Create a UserProfile object with a generated id and createdAt timestamp.
       - Initialize empty ProgressState and default SettingsState (leftHandedMode = false, metronomeSound = 'click', etc.).
       - Update appState in context.
       - Navigate to "/".

3. Integration with Guard
   - After onboarding:
     - userProfile must be non-null.
     - Refreshing the app should go directly to "/" (Dashboard) and not show onboarding again.

4. Tests / Acceptance
   - Onboarding form validation:
     - Finish button disabled until name + experienceLevel selected.
   - Completing onboarding:
     - Creates a valid UserProfile in appState.
     - Redirects to "/".
   - Subsequent reload:
     - With userProfile present, navigating to "/" does NOT redirect to "/onboarding".

OUTPUT
- A fully working onboarding flow aligned with FR-1 from spec.md.
```

---

### Prompt 4: Dashboard with Stats & Recommendations (FR-2)

```text
You now have:
- A userProfile in AppState after onboarding.
- ProgressState with lessons/skills/songs/practiceTime, though still empty.
- Routing and AppContext set up.

GOAL
Build the Dashboard (FR-2) that shows:
- Progress statistics
- Weekly practice time
- Recommended Skills row
- Recommended Songs row
- Quick navigation to core sections

TASKS

1. Progress Utilities
   - Create src/services/progressService.ts with pure functions:
     - getLessonCount(progress: ProgressState): number
     - getMasteredSkillCount(progress: ProgressState): number
     - getMasteredSongCount(progress: ProgressState): number
     - getLastWeekPracticeMinutes(progress: ProgressState): number
     - getRecommendedSkills(progress: ProgressState, allSkills: SkillNode[]): SkillNode[]
       - Return 3–6 available but not mastered skills.
     - getRecommendedSongs(progress: ProgressState, allSongs: Song[]): Song[]
       - Return 3–6 songs, matching user skill level and not mastered.

   - Implement simple heuristics: sort by difficulty close to user experience level and favor skills/songs with unmet prerequisites.

2. DashboardPage UI
   - Create DashboardPage and bind to "/" route.
   - Layout should include:
     - A stats section showing:
       - Lessons completed
       - Skills mastered
       - Songs mastered
       - Weekly practice time (minutes)
     - A "Recommended Skills" horizontal row/cards.
     - A "Recommended Songs" horizontal row/cards.
     - Quick buttons/links to:
       - Learning Path (/path)
       - Song Library (/songs)
       - Theory Library (/theory)
       - Tuner (/tuner)
       - Metronome (/metronome)

3. Data Sources
   - Temporarily define a small static set of SkillNode[] and Song[] in src/data to drive the dashboard until real data is built in later prompts.

4. Tests / Acceptance
   - Unit tests for progressService functions using synthetic ProgressState.
   - Component tests:
     - Dashboard renders the four stats correctly.
     - The "Recommended Skills" and "Recommended Songs" rows are both present and render at least one card when data exists.
     - Quick navigation buttons route to the correct paths.

OUTPUT
- A Dashboard implementing FR-2, including both recommended rows and stats.
```

---

### Prompt 5: Learning Path World Map (FR-3)

```text
You now have:
- Dashboard and basic static data for skills and songs.
- AppState and routing in place.

GOAL
Implement the Learning Path "world map" (FR-3) based on SkillNodes, with lock/unlock logic and node actions.

TASKS

1. Skill Data
   - Create src/data/skills.ts with a sample SkillNode[] that covers a small but meaningful path graph.
   - SkillNode should have at least:
     - id: string
     - name: string
     - description: string
     - prerequisites: string[]
     - contentType: 'lesson' | 'exercise' | 'song'
     - relatedLessonId?: string
     - relatedSongIds?: string[]
     - worldPosition: { x: number; y: number }

2. Skill Progress
   - Ensure SkillProgress includes:
     - skillId: string
     - status: 'locked' | 'available' | 'in_progress' | 'mastered'
     - stars: 0 | 1 | 2 | 3
   - Implement a helper in progressService:
     - computeSkillStatus(skill: SkillNode, progress: ProgressState): SkillProgress['status']
       - locked if any prerequisites not mastered
       - available if all prerequisites mastered but this skill not mastered
       - mastered if explicitly marked mastered
       - in_progress otherwise

3. Learning Path UI
   - Create LearningPathPage for route /path.
   - Render SkillNodes as nodes on a 2D map (can be a simple scrollable container using worldPosition.x/y as relative positions).
   - Visual differentiation:
     - locked vs available vs in_progress vs mastered (color or badge).
   - Clicking a node opens a sidebar/panel with:
     - Name, description
     - Status
     - Buttons:
       - "Open related lesson" (if relatedLessonId)
       - "Open related song" (if relatedSongIds[0] etc.)

4. Tests / Acceptance
   - Unit tests for computeSkillStatus() for various prerequisite combinations.
   - Component test:
     - Nodes with unmet prerequisites appear as locked.
     - After marking a prerequisite skill as mastered in progress, dependent nodes become available on next render.
     - Clicking a node shows the detail panel with actions.

OUTPUT
- A working Learning Path (world map) implementing FR-3.
```

---

### Prompt 6: Lessons & Theory Library (FR-4 & FR-9)

```text
You now have:
- SkillNode structure with relatedLessonId.
- Basic routing and Dashboard / Path pages.

GOAL
Implement:
- Lesson pages (FR-4)
- Theory Library (FR-9, read-only, no completion tracking)

TASKS

1. Content Types
   - Create src/types/content.ts for:
     - Lesson with:
       - id, title, difficulty (1..5), skillTags: string[]
       - sections: LessonSection[]
     - LessonSection:
       - id, title
       - type: 'video' | 'exercise' | 'playalong'
       - estimatedMinutes: number
       - backingTrackId?: string (for playalong)
     - TheoryArticle:
       - id, title
       - category: 'chords' | 'rhythm' | 'scales' | 'theory_basics' | 'gear'
       - contentHtml or markdown string

2. ContentService
   - Create src/services/contentService.ts with:
     - getLesson(id: string): Lesson | undefined
     - getLessonsForSkill(skillId: string): Lesson[]
     - getTheoryArticles(): TheoryArticle[]
     - getTheoryArticle(id: string): TheoryArticle | undefined
   - Use static data files src/data/lessons.ts and src/data/theory.ts as the backing store.

3. LessonPage (FR-4)
   - Route: /lessons/:lessonId.
   - Displays:
     - Lesson title, difficulty, tags.
     - Renders sections in order (video/exercise/playalong).
   - Completion:
     - Provide a "Mark lesson as completed" button that updates LessonProgress in AppState and sets completedAt.
     - Updating progress should reflect on Dashboard stats and Learning Path.

4. TheoryLibrary (FR-9)
   - Route: /theory.
   - List view:
     - Group or filter by category.
     - Show articles with title and category.
   - Article view: /theory/:articleId
     - Render article content.
   - IMPORTANT: Do not track completion state for theory articles.

5. Tests / Acceptance
   - Unit tests for ContentService: retrieving lessons and articles.
   - Component tests:
     - Loading a known lesson id shows its title and sections.
     - Clicking "Mark lesson as completed" updates ProgressState.
     - Theory articles can be opened and read; no "completed" markers are ever shown.

OUTPUT
- Lesson pages and Theory Library implemented according to FR-4 and FR-9.
```

---

### Prompt 7: Song Library & Song Lesson Page (FR-7, FR-5, FR-8)

```text
You now have:
- ContentService with lessons and theory.
- SkillNode with relatedSongIds placeholder.
- Audio utilities are not yet implemented.

GOAL
Implement:
- Song Library (FR-7)
- Song Lesson Page (FR-8)
- Backing track playback with tempo presets and section looping (FR-5/FR-8)
- Audio mix (mute lead guitar, mute metronome)

TASKS

1. Song Types & Data
   - In src/types/content.ts add:
     - Song:
       - id, title, artist, style ('rock' | 'pop' | 'blues' | 'metal' | 'jazz' | 'country' | 'other')
       - difficulty: 1..5
       - requiredSkills: string[]
       - chordsUsed: string[]
       - bpm: number
       - sections: SongSection[]
     - SongSection:
       - id, name
       - startTime: number
       - endTime: number
       - chordSequence: { time: number; chord: string }[]
   - Add src/data/songs.ts with several sample songs.

   - Extend ContentService:
     - getSongs(): Song[]
     - getSong(id: string): Song | undefined

2. Song Library UI (FR-7)
   - Route: /songs.
   - Features:
     - List all songs with title, artist, style, difficulty, mastered indicator from ProgressState.
     - Filters:
       - Difficulty (slider or discrete chips)
       - Style (multi-select)
       - Artist (text search)
       - Chords (text search: song shows if chordsUsed contains the typed chord)
     - Sorting: by difficulty or title.
     - Clicking a song navigates to /songs/:songId.

3. AudioPlayer Service (Backing Tracks)
   - Create src/services/audioPlayer.ts using Web Audio or HTML5 audio element:
     - loadTrack(url: string): Promise<void>
     - play(), pause()
     - setPlaybackRate(rate: number) to support 0.5, 0.75, 1.0
     - seekTo(seconds: number)
   - Implement a React hook useAudioPlayer(trackUrl: string) to manage player state.

4. Song Lesson Page (FR-8 + FR-5)
   - Route: /songs/:songId.
   - Displays:
     - Song title, artist, style, difficulty, BPM, chords used, sections list.
   - Backing track player:
     - Tempo presets: buttons for 50%, 75%, 100% of original BPM (via playbackRate 0.5, 0.75, 1.0).
   - Section looping:
     - Each section has a "Loop this section" toggle.
     - When loop is enabled, playback repeats between startTime and endTime until disabled.
   - Audio mix:
     - Assume separate audio busses or tracks for:
       - Lead guitar
       - Metronome / click
     - Provide two toggles:
       - "Mute lead guitar"
       - "Mute metronome"
     - Implement volume control per "track" (even if under the hood these are separate audio files combined).

   - Integrate with ProgressState:
     - When the user practices a song and marks it as "Mastered", update SongProgress.mastered and lastPracticedAt.

5. Tests / Acceptance
   - Unit tests for filter functions in Song Library (by difficulty, style, artist, chord).
   - Component tests:
     - Song Library renders correct list and responds to filters.
     - Song Lesson Page:
       - Tempo preset buttons switch playbackRate between 0.5, 0.75, 1.0.
       - Enabling loop on a section keeps playback between startTime and endTime.
       - Toggling “Mute lead guitar” and “Mute metronome” updates mix state.

OUTPUT
- Song Library and Song Lesson Page implementing FR-7, FR-5, and FR-8.
```

---

### Prompt 8: Mic Feedback Mode (FR-6)

```text
You now have:
- SongLessonPage with sections and chordSequence data per section.
- AudioPlayer for backing track.
- Progress and dashboards wired up.

GOAL
Implement the “Get Feedback” practice mode using the microphone (FR-6), including a chord diagram that shows correct/incorrect strings in real time.

TASKS

1. Pitch Detection / Chord Analysis Service
   - Create src/services/pitchDetection.ts with:
     - startListening(onFrame: (frequencies: number[]) => void): Promise<stopFn>
       - Uses getUserMedia({ audio: true })
       - Uses Web Audio API (AnalyserNode or similar) to analyze microphone input.
     - A utility to map detected frequencies to note names per string.
   - Create a simple chord recognition helper:
     - analyzeChord(expectedChord: string, detectedNotes: string[]): Array<'correct' | 'incorrect' | 'muted'>
       - For each string, decide if it matches the expected chord shape.

2. ChordDiagram Component
   - Create src/components/ChordDiagram.tsx:
     - Props:
       - chordName: string
       - stringStates: Array<'correct' | 'incorrect' | 'muted'>
     - For each string:
       - Render in green if 'correct'
       - Render in red if 'incorrect'
       - Neutral style for 'muted'

3. Practice Mode Integration
   - On SongLessonPage, add a “Get Feedback Mode” section for each song:
     - Show the current expected chord based on the chordSequence for the currently playing section.
     - Subscribe to pitchDetection and update stringStates in near real-time.
     - Display a simple accuracy percentage (rolling average of correct strings).

   - Behavior:
     - When user starts practice with feedback:
       - Request mic permission.
       - If denied, show a clear error and instructions.
     - When backing track is playing and chord changes according to chordSequence:
       - Update the expected chord and chord diagram.

4. Tests / Acceptance
   - Unit tests for analyzeChord() mapping logic.
   - Component tests (using mocked pitchDetection):
     - Correct notes cause strings to render green.
     - Incorrect notes cause red.
   - UX:
     - If mic permission denied, user sees an error but can still use backing-track-only practice.

OUTPUT
- A working mic feedback mode implementing FR-6 with visible green/red chord diagrams.
```

---

### Prompt 9: Tuner (FR-10)

```text
You now have:
- Pitch detection service from mic feedback mode (FR-6).
- Web Audio API usage via AudioPlayer and pitchDetection.
- SettingsState with leftHandedMode (not yet applied to tuner).
- AppContext and routing set up.

GOAL
Implement an integrated guitar tuner (FR-10) with chromatic and guided modes, supporting multiple tunings and per-string feedback.

TASKS

1. Tuner Types & Utilities
   - Create src/types/tuner.ts with:
     - TuningPreset type with:
       - id: string
       - name: string (e.g., "Standard E", "Drop D")
       - strings: string[] (note names from low to high, e.g., ["E2", "A2", "D3", "G3", "B3", "E4"])
     - TunerMode: 'chromatic' | 'guided'
     - TuningState: 'too_low' | 'in_tune' | 'too_high'
   - Define tuning presets:
     - Standard E: ["E2", "A2", "D3", "G3", "B3", "E4"]
     - Drop D: ["D2", "A2", "D3", "G3", "B3", "E4"]
     - Standard D: ["D2", "G2", "C3", "F3", "A3", "D4"]
     - Drop C: ["C2", "G2", "C3", "F3", "A3", "D4"]
     - Standard Eb: ["Eb2", "Ab2", "Db3", "Gb3", "Bb3", "Eb4"]
     - Open G: ["D2", "G2", "D3", "G3", "B3", "D4"]
     - Open D: ["D2", "A2", "D3", "F#3", "A3", "D4"]

2. Tuner Service
   - Extend or create src/services/tunerUtils.ts with:
     - getNoteFromFrequency(frequency: number): { note: string; octave: number; cents: number }
       - Maps frequency to nearest note and calculates deviation in cents.
     - getTuningState(expectedNote: string, detectedNote: string, cents: number): TuningState
       - Determines if detected note is too low, in tune (±5 cents tolerance), or too high.
     - getTargetFrequency(note: string): number
       - Returns the target frequency for a given note (e.g., A4 = 440 Hz).

3. TunerPage UI
   - Route: /tuner.
   - Mode Selection:
     - Toggle or buttons to switch between "Chromatic" and "Guided" modes.
   - Chromatic Mode:
     - Display detected note name (e.g., "A", "Bb", "C#") and octave.
     - Show deviation in cents (e.g., "+15 cents" or "-8 cents").
     - Visual indicator (needle or bar) showing how far from in-tune.
   - Guided Mode:
     - Dropdown to select tuning preset (all 7 tunings from FR-10).
     - Display all 6 strings with:
       - String number/name (e.g., "6th (E)").
       - Target note.
       - Current detected note (if any).
       - Per-string feedback:
         - Visual indicator (color or icon): red for too low, green for in tune, red for too high.
         - Text label: "Too Low", "In Tune", "Too High".
     - Optionally highlight the currently detected string (the one closest to the target frequency).

4. Pitch Detection Integration
   - Reuse pitchDetection service from mic feedback mode:
     - When tuner is active, start listening to microphone.
     - In chromatic mode: show the most prominent detected note.
     - In guided mode: match detected frequency to the closest string in the selected tuning.
   - Handle mic permission:
     - If denied, show clear error message and instructions.
     - Provide a button to retry permission request.

5. Left-Handed Mode Integration
   - When SettingsState.leftHandedMode is true:
     - Reverse the string order in guided mode (show strings from high to low, or mirror the visual layout).
     - Ensure chord diagrams and visual indicators are consistent with left-handed view.

6. Tests / Acceptance
   - Unit tests for tunerUtils:
     - getNoteFromFrequency() correctly maps frequencies to notes.
     - getTuningState() correctly determines tuning state based on cents deviation.
     - getTargetFrequency() returns correct frequencies for standard notes.
   - Component tests:
     - Mode switching between chromatic and guided works.
     - All 7 tuning presets are selectable in guided mode.
     - Per-string feedback correctly shows "too low", "in tune", "too high" states.
   - UX:
     - Mic permission handling is graceful.
     - Visual feedback is clear and accessible (not relying solely on color).

OUTPUT
- A Tuner implementing FR-10 with both chromatic and guided modes, all 7 tunings, and per-string feedback.
```

---

### Prompt 10: Metronome (FR-11)

```text
You now have:
- Web Audio usage via AudioPlayer and pitch detection.
- SettingsState with metronomeSound and masterVolume.

GOAL
Implement a standalone Metronome tool (FR-11) with tempo control, tap tempo, time signatures, visual indicator, and integration with settings.

TASKS

1. Metronome Engine
   - Create src/services/metronomeEngine.ts:
     - startMetronome(options): returns stop() function
       - options:
         - bpm: number (40–240)
         - timeSignature: { beatsPerBar: number; beatUnit: number }
         - sound: 'click' | 'woodblock' | 'beep'
         - volume: number (0..1)
         - onTick(beatIndex: number): callback
       - Uses Web Audio API for sample scheduling so timing is stable.
     - Responsible for accenting beat 1 (e.g. higher volume or different sample).

2. Metronome UI
   - Route: /metronome.
   - Controls:
     - Tempo:
       - Numeric input + +/- buttons
       - Range: 40–240 BPM
     - Tap Tempo button:
       - Compute BPM from last 3–5 taps.
     - Time Signature:
       - Select between at least 2/4, 3/4, 4/4, 6/8.
     - Start/Stop button.

   - Visual Indicator:
     - For each beat, highlight a circle or bar.
     - Beat 1 visually distinct (accent).

3. Settings Integration
   - Use SettingsState.metronomeSound and masterVolume:
     - Changing sound and volume in Settings (later prompt) should immediately affect metronome sound.
   - For now, read from SettingsContext (or AppContext) if available.

4. Tests / Acceptance
   - Unit tests:
     - tapTempo utility computing BPM from an array of timestamps.
   - Component tests:
     - Changing time signature changes which beat is accented in onTick.
     - Tap tempo updates BPM.
   - UX:
     - Start/Stop behaves predictably.
     - Visual indicator clearly shows beat 1 accent.

OUTPUT
- A Metronome implementing FR-11.
```

---

### Prompt 11: Settings, Left-Handed Mode & Reset (FR-12)

```text
You now have:
- AppContext with reset capabilities.
- MetronomeSound and masterVolume in SettingsState.
- LeftHandedMode flag in SettingsState (not yet used).

GOAL
Implement the Settings page (FR-12), including:
- Left-handed mode
- Metronome sound selection
- Master volume
- Change path (re-run onboarding)
- Reset all progress (clear localStorage and return to onboarding)

TASKS

1. SettingsPage UI
   - Route: /settings.
   - Sections:
     - Display current user name and experience level.
     - Left-Handed Mode:
       - Toggle switch bound to SettingsState.leftHandedMode.
     - Metronome:
       - Dropdown for metronomeSound ('click', 'woodblock', 'beep').
       - Slider for masterVolume (0..1).
     - Path / Onboarding:
       - Button “Change My Path” that:
         - Option A: simply navigates to /onboarding and optionally marks a flag to re-run onboarding without wiping progress OR
         - Option B (simpler): treat this as a soft reset of profile while preserving progress (document your choice in comments).
     - Reset All Progress:
       - “Reset All Progress & Settings” button:
         - Opens a confirmation dialog.
         - On confirm:
           - Calls hardReset() from AppContext.
           - Navigates to /onboarding.

2. Left-Handed Mode Integration
   - Apply left-handed mode to visual components:
     - ChordDiagram
     - Any fretboard-like views
   - Behavior:
     - When leftHandedMode is true, chords/fretboards are mirrored horizontally (e.g., string order reversed).
     - Ensure this is consistent across Lesson pages, Song Lesson Page, Mic Feedback, and Tuner if applicable.

3. Settings Persistence
   - Whenever a setting changes, update AppState.settings and persist via AppContext.
   - On reload, SettingsPage must reflect the saved values.

4. Tests / Acceptance
   - Component tests:
     - Toggling left-handed mode flips ChordDiagram rendering (can test with a simple snapshot or DOM order assertion).
     - Changing metronome sound and volume updates SettingsState.
     - Confirming “Reset All Progress” clears AppState and navigates to /onboarding.
   - After reset, a full reload must behave as a first visit (Onboarding shown again).

OUTPUT
- Settings page implementing FR-12, including left-handed mode, metronome settings, and full reset behavior.
```

---

### Prompt 12: Integration, A11y & E2E Golden Paths

```text
You now have:
- All main features implemented:
  - Onboarding, Dashboard, Learning Path, Lessons, Theory Library
  - Song Library + Song Lesson + Backing Tracks
  - Mic Feedback, Tuner, Metronome, Settings + Reset

GOAL
Polish and connect everything with:
- Integration checks
- Basic accessibility improvements
- E2E tests for golden paths

TASKS

1. Navigation Integration
   - Ensure all navigation flows work:
     - First-time visit:
       - / → redirect to /onboarding
       - Finish onboarding → / (Dashboard)
     - From Dashboard:
       - Buttons to Path, Songs, Theory, Tuner, Metronome, Settings all work.
     - From Learning Path:
       - “Open related lesson” and “Open related song” go to correct pages.
     - Reset:
       - From Settings, “Reset All Progress” returns app to initial state and next navigation shows /onboarding.

2. Accessibility Pass
   - Add accessible labels (aria-label) where needed, especially for:
     - Icon buttons (play/pause, loop, tap tempo, tuner mode).
     - Toggle switches and sliders.
   - Ensure:
     - All interactive elements are keyboard reachable (Tab order).
     - Visible focus styles are present.
   - For visual beat/tuner/chord indicators, ensure color is not the only means of conveying state (e.g. icons or text).

3. E2E Tests (Cypress or Playwright)
   - Write E2E tests for golden paths:
     - Scenario 1: First-time onboarding → Dashboard → open a lesson → mark complete → see dashboard stats update.
     - Scenario 2: Navigate to Song Library → open a song → play backing track at 50% → enable section loop → mute metronome → stop.
     - Scenario 3: Open Mic Feedback mode → handle denied mic permission gracefully.
     - Scenario 4: Open Tuner (guided mode) and verify tuning selection and UI.
     - Scenario 5: Open Metronome, change time signature and tempo via tap, start/stop.
     - Scenario 6: Change Settings (left-handed + metronome sound) → refresh → verify persistence → reset all → verify onboarding is shown again.

OUTPUT
- A polished application with golden-path E2E tests and basic accessibility in place.
```

---

End of `blueprint.md`.
