# Developer Specification: Interactive Guitar Learning App (MVP)

## 1. Project Overview & Guiding Principles
- Project Goal: To build a Minimum Viable Product (MVP) of an interactive guitar learning app.
- Monetization: The app is completely free for the MVP to build an audience.
- Architecture Principle: This MVP will be a 100% client-side application. All data will be saved to the browser's Local Storage. There is no user registration or server-side backend required for this build.

## 2. Recommended Technical Architecture
- Application Type: Client-Side Web Application (or hybrid PWA/mobile app wrapping a web view).
- Recommended Stack: This architecture is ideal for a modern JavaScript framework such as React, Vue, Svelte, or Angular.
- Content & Assets: All lesson content (videos, audio backing tracks, images, tab data) will be bundled with the application or hosted on a simple static asset host / CDN (Content Delivery Network). No database calls are required to fetch content.
- Device APIs: The app will require access to:
- navigator.mediaDevices.getUserMedia for the "Get Feedback Mode" (microphone).
- localStorage for all data persistence.

## 3. Data Handling & Persistence
- Storage Mechanism: Window.localStorage.
- Data Structure: A single, structured JSON object is the recommended approach for all data. This object is read on app load and written to localStorage after any state-mutating action (e.g., completing a lesson, changing a setting).

Example localStorage JSON Structure:
{
  "version": "1.0",
  "onboarding": {
    "proficiency": "beginner",
    "guitarType": "electric",
    "musicStyle": "rock"
  },
  "progress": {
    "completedLessons": ["lesson_id_1", "lesson_id_2"],
    "completedSkills": ["skill_node_1"],
    "songsLearned": ["song_id_1"],
    "practiceTime": {
      "total": 120, // Total minutes
      "weekly": [
        { "date": "2025-11-13", "minutes": 15 },
        { "date": "2025-11-12", "minutes": 25 }
      ]
    }
  },
  "settings": {
    "leftHandedMode": false,
    "metronomeSound": "beep"
  }
}

## 4. Functional Requirements (User Stories)

FR-1: Onboarding
- As a new user, I want to select my proficiency, guitar type, and music style on my first visit, so the app can personalize my Learning Path.

FR-2: Dashboard
- As a user, I want to land on a dashboard that clearly shows:
- A prominent "Start Next Lesson" CTA.
- My "Learning Path" (world map style).
- My total path completion percentage.
- My learning stats (Lessons Completed, Total Time, Weekly Time, Songs, Skills).
- Two distinct rows for "Recommended Songs" and "Recommended Skills."

FR-3: Learning Path
- As a user, I want to see my Learning Path as a visual "world map" of "skill nodes."
- As a developer, I need to be able to configure each skill node to either:
- Enforce a strict, linear order for its lessons.
- Allow the user to choose the order of its lessons.

FR-4: Lesson Page
- As a user, I want to view a lesson page that contains:
- A primary lesson video.
- Supplementary text and images (e.g., chord diagrams).
- A button to "Mark as Complete."
- A button to "Start Practice Exercise."

FR-5: Practice Mode (Backing Track)
- As a user, I want to practice with a backing track and see a scrolling tablature synchronized with the audio.

FR-6: Practice Mode (Feedback)
- As a user, I want to practice a chord/note and get real-time feedback via my device's microphone.
- As a user, I want this feedback visualized on a dynamic chord diagram that shows which strings are correct (green) or incorrect (red).

FR-7: Song Library
- As a user, I want to browse a "Song Library" tab to find any song.
- As a user, I want to be able to search and filter this library by:
- Difficulty Level
- Music Style (Rock, Metal, Blues, Pop)
- Artist
- Specific Chords/Skills Used

FR-8: Song Lesson Page
- As a user, I want to learn a song on a page that features:
- A primary scrolling tab/backing track.
- Breakdown videos (Intro, Verse, etc.).
- Playback controls for Tempo (50/75/100%), Section Looping, and Audio Mix (mute lead guitar, mute metronome).

FR-9: Theory Library
- As a user, I want to browse a "Theory Library" tab, organized by categories (Fundamentals, Chords, Scales, etc.), to read reference articles.
- As a developer, this library is read-only and does not need to track completion status.

FR-10: Tools - Tuner
- As a user, I want a "Tools" tab with a guitar tuner that has:
- A Chromatic Mode (detects any note).
- A Guided Mode for specific tunings (Standard E, Drop D, Standard D, Drop C, Standard Eb, Open G, Open D).

FR-11: Tools - Metronome
- As a user, I want a standalone metronome with:
- Full tempo control (slider, tap, input).
- Time signature selection (with first-beat accent).
- A visual beat indicator.
- A "Practice Mute" feature (e.g., play 3 bars, mute 1).

FR-12: Settings Page
- As a user, I want a "Settings" page (no login required) where I can:
- Change My Path (re-run the onboarding flow).
- Reset All Progress (wipe localStorage data).
- Toggle Left-Handed Mode (flips all diagrams/tabs).
- Select my preferred Metronome Sound.

## 5. Error Handling & Edge Cases
- Data Persistence: All localStorage reads on app load must be wrapped in a try...catch block.
- On Failure: If JSON.parse() fails (corrupt data), the app must gracefully handle it by deleting the corrupt data and re-directing the user to the onboarding flow as if they were a new user.
- Destructive Actions: Any action that deletes progress (e.g., "Reset All Progress," "Change Your Path") must be preceded by a confirmation modal (e.g., "Are you sure? This cannot be undone.").
- API/Permission Failure:
- Mic Access: The "Get Feedback Mode" must check for microphone permissions. If denied or unavailable, the "Get Feedback" button must be disabled and a clear, non-intrusive message shown ("Please enable your microphone to use this feature.").
- Local Storage: If localStorage is unavailable or full (private browsing, old browser), the app should still function but display a persistent, non-blocking banner: "Your progress cannot be saved. Please enable cookies/site data to save your progress."

## 6. MVP Testing Plan

6.1. Unit Testing
- Focus on pure business logic:
- Metronome BPM and time signature calculations.
- Learning Path generation (e.g., generatePath('beginner', 'electric', 'metal') returns the correct array of skill nodes).
- localStorage read/write/parse logic.

6.2. Integration Testing
- Test the flow of data between components:
- Completing a lesson (Lesson Page) correctly updates the localStorage and the progress stats (Dashboard).
- Changing the "Left-Handed" toggle (Settings) correctly re-renders a component (e.g., Chord Diagram).
- Filtering the Song Library (Filter component) correctly updates the list (List component).

6.3. End-to-End (E2E) / User Flow Testing
- This is the most critical for the MVP. The following flows must be tested manually:
- The "Golden Path" (New User):
- User completes onboarding.
- User lands on Dashboard, clicks "Start Lesson."
- User watches the video, clicks "Start Practice."
- User tests both practice modes (Backing Track, Feedback).
- User clicks "Mark as Complete."
- User is returned to the dashboard and sees the progress bar has moved.
- Data Persistence Flow:
- User completes 3 lessons (progress = 10%).
- User closes the browser tab/window and reopens the app.
- Verify: The app loads the Dashboard, and progress is still 10%.
- Song Library Flow:
- User navigates to the Song Library.
- User filters by "Artist" and "Difficulty."
- User selects a song, clicks tempo control to 50%, and loops a section.
- Tools Flow:
- User navigates to Tools -> Tuner and tests guided/chromatic modes.
- User navigates to Tools -> Metronome and tests tap tempo.
- Settings & Reset Flow:
- User navigates to Settings and toggles "Left-Handed Mode."
- Verify: A chord diagram on any lesson page is now flipped.
- User clicks "Reset All Progress" and confirms.
- Verify: The user is immediately taken to the Onboarding screen.
