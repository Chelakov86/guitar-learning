# Guitar Learning App - Polish and Integration Plan

## Overview
Polish the guitar learning application with navigation integration checks, basic accessibility improvements, and E2E tests for golden paths.

---

## Task 1: Navigation Integration Checks

### 1.1 Verify First-Time Visit Flow
**Files to review/modify:**
- `src/components/OnboardingGuard.tsx`
- `src/App.tsx`

**Actions:**
1. Manually test: Clear localStorage, navigate to `/` → should redirect to `/onboarding`
2. Complete onboarding → should land on `/` (Dashboard)
3. If issues found, fix redirect logic in OnboardingGuard

### 1.2 Verify Dashboard Navigation
**Files to review:**
- `src/components/Dashboard.tsx`

**Actions:**
1. Test all Quick Navigation buttons:
   - Learning Path (`/path`)
   - Song Library (`/songs`)
   - Theory Library (`/theory`)
   - Tuner (`/tuner`)
   - Metronome (`/metronome`)
2. Verify Settings link is accessible (add if missing in nav)

### 1.3 Verify Learning Path Navigation
**Files to review:**
- `src/components/LearningPath.tsx`

**Actions:**
1. Test "Open Related Lesson" button → navigates to `/lessons/:lessonId`
2. Test "Open Related Song" button → navigates to `/songs/:songId`
3. Ensure locked nodes disable buttons correctly

### 1.4 Verify Reset Flow
**Files to review:**
- `src/components/Settings.tsx`
- `src/context/AppContext.tsx`

**Actions:**
1. Navigate to Settings → "Reset All Progress" → Confirm
2. Verify `hardReset()` clears localStorage
3. Verify next navigation redirects to `/onboarding`
4. Test that app behaves as first-time visit

**No code changes expected unless bugs are found.**

---

## Task 2: Accessibility Improvements

### 2.1 Add ARIA Labels to Icon Buttons

**File: `src/components/Song.tsx`**
- Add `aria-label` to play/pause button (line ~359-370)
- Add `aria-label` to seek button per section (line ~458-462)
- Add `aria-label` to loop button per section (line ~464-469)
- Add `aria-label` to feedback toggle button (line ~500-507)
- Add `aria-label` to tempo preset buttons (line ~396-414)

**File: `src/components/Tuner.tsx`**
- Add `aria-label` to mode toggle buttons (line ~230-241)
- Add `aria-label` to start/stop buttons (line ~344-353)
- Add `aria-label` to retry button (line ~220-222)

**File: `src/components/Metronome.tsx`**
Already has good accessibility:
- Tempo controls have aria-labels (lines ~286-298, ~308-337)
- Start/stop button is clear (line ~254-260)
- Tap tempo button is clear (line ~375-380)

**File: `src/components/Settings.tsx`**
- Add `aria-label` to left-handed toggle switch (line ~124-131)
- Add `aria-label` to master volume slider (line ~189-198)
- Ensure "Reset All Progress" has clear accessible name (line ~244-271)

**File: `src/components/Dashboard.tsx`**
- Add Settings button/link to quick navigation (currently missing)
- Ensure nav buttons have descriptive text (already good with icons + labels)

**File: `src/components/LearningPath.tsx`**
- Add `aria-label` to close panel button (already present, line ~198)
- Add `role="button"` and keyboard support to skill nodes (line ~159-187)

### 2.2 Keyboard Navigation Support

**File: `src/components/LearningPath.tsx`**
Actions:
1. Make skill nodes keyboard accessible:
   - Add `tabIndex={0}` to clickable nodes
   - Add `onKeyDown` handler for Enter/Space keys
   - Ensure focus styling is visible

**File: `src/components/Song.tsx`**
Actions:
1. Verify all buttons are keyboard accessible (should be by default with `<button>`)
2. Add visible focus styles in CSS

**File: `src/components/Tuner.tsx`**
Actions:
1. Verify mode toggle buttons are keyboard accessible
2. Verify tuning selector dropdown is keyboard accessible (should be by default)

### 2.3 Visible Focus Styles

**File: `src/index.css` or `src/App.css`**
Actions:
1. Add global focus styles:
```css
/* Visible focus indicator for keyboard navigation */
*:focus-visible {
  outline: 2px solid #646cff;
  outline-offset: 2px;
}

/* Ensure focus is visible on buttons */
button:focus-visible {
  outline: 2px solid #646cff;
  outline-offset: 2px;
}
```

2. Add specific focus styles to component CSS files as needed

### 2.4 Non-Color State Indicators

**File: `src/components/Tuner.tsx`**
Current state: Already uses arrows (↓, ↑) and text ("In Tune") alongside colors ✅

**File: `src/components/Metronome.tsx`**
Current state: Beat indicator shows numbers and accent styling ✅

**File: `src/components/ChordDiagram.tsx`**
Actions:
1. Add text indicators or icons to supplement color:
   - Add ✓ icon for correct strings
   - Add ✗ icon for incorrect strings
   - Keep gray for muted

**File: `src/components/Song.tsx`**
Actions:
1. Feedback accuracy display: Add descriptive text labels
2. Section loop button: Already uses text "Looping" vs "Loop Section" ✅

### 2.5 ARIA Live Regions

**File: `src/components/Metronome.tsx`**
Current state: Already uses `aria-live="polite"` on meter display (line ~213, ~222) ✅

**File: `src/components/Tuner.tsx`**
Actions:
1. Add `aria-live="polite"` to tuning state display region for screen reader announcements

**File: `src/components/Song.tsx`**
Actions:
1. Add `aria-live="polite"` to feedback accuracy display

---

## Task 3: E2E Tests with Playwright

### 3.1 Install and Configure Playwright

**Files to create:**
- `playwright.config.ts`
- `e2e/` directory

**Actions:**
1. Install Playwright:
```bash
npm install -D @playwright/test
```

2. Create `playwright.config.ts`:
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

3. Add script to `package.json`:
```json
"test:e2e": "playwright test",
"test:e2e:ui": "playwright test --ui"
```

### 3.2 E2E Test - Scenario 1: Onboarding → Lesson Completion

**File to create:** `e2e/onboarding-to-lesson.spec.ts`

**Test steps:**
1. Clear localStorage before test
2. Visit root URL → verify redirect to `/onboarding`
3. Fill name: "Test User"
4. Select experience level: "Beginner"
5. Select at least one instrument (Acoustic)
6. Select at least one genre (Rock)
7. Click "Finish" button
8. Verify navigation to `/` (Dashboard)
9. Verify user name appears: "Welcome back, Test User!"
10. Navigate to Learning Path (`/path`)
11. Click on first available skill node
12. Click "Open Related Lesson" button
13. Verify navigation to lesson page
14. Click "Mark as completed" button
15. Navigate back to Dashboard
16. Verify "Lessons Completed" stat shows 1
17. Verify lesson completion persists after page reload

### 3.3 E2E Test - Scenario 2: Song Library → Backing Track

**File to create:** `e2e/song-backing-track.spec.ts`

**Test steps:**
1. Ensure user is onboarded (setup helper)
2. Navigate to Song Library (`/songs`)
3. Verify songs list is displayed
4. Click on first song card
5. Verify navigation to song detail page
6. Verify song metadata displayed (title, artist, BPM)
7. Click "50%" tempo preset button
8. Verify playback rate is set to 0.5 (may need to check via state or DOM)
9. Find first section, click "Loop Section" button
10. Verify button shows "🔄 Looping"
11. Check "Mute Metronome" checkbox
12. Verify metronome muted (state check)
13. Click play button (optional, may fail without audio file)
14. Click pause/stop button

### 3.4 E2E Test - Scenario 3: Mic Feedback Permission

**File to create:** `e2e/mic-feedback.spec.ts`

**Test steps:**
1. Ensure user is onboarded
2. Navigate to any song page
3. Scroll to "Get Feedback Mode" section
4. Click "Start Feedback" button
5. Grant permissions in Playwright context (or deny to test error path):
   - For denied: Verify error message appears
   - Verify user can still interact with backing track
   - Verify feedback section shows graceful error with hint
6. Test both permission granted and denied scenarios

### 3.5 E2E Test - Scenario 4: Tuner Guided Mode

**File to create:** `e2e/tuner.spec.ts`

**Test steps:**
1. Ensure user is onboarded
2. Navigate to Tuner (`/tuner`)
3. Verify initial mode is Chromatic or Guided
4. Click "Guided" mode button
5. Verify 6 string targets are displayed
6. Open tuning selector dropdown
7. Select "Drop D" tuning
8. Verify string targets update:
   - String 6 should show "D" (not "E")
   - String 5 should show "A"
   - Strings 4-1 should be standard
9. Click "Stop" if tuner is auto-started
10. Verify no errors occur

### 3.6 E2E Test - Scenario 5: Metronome Controls

**File to create:** `e2e/metronome.spec.ts`

**Test steps:**
1. Ensure user is onboarded
2. Navigate to Metronome (`/metronome`)
3. Verify default BPM is displayed (120)
4. Click "Start" button
5. Verify button changes to "Stop"
6. Verify beat indicator animates (check for active class)
7. Click time signature button "3/4"
8. Verify meter display shows "3/4"
9. Verify beat indicator shows 3 dots
10. Click "Tap tempo" button 3 times with ~500ms intervals
11. Verify BPM updates (approximately 120 BPM)
12. Click "Stop" button
13. Verify beat indicator stops animating

### 3.7 E2E Test - Scenario 6: Settings Persistence & Reset

**File to create:** `e2e/settings-reset.spec.ts`

**Test steps:**
1. Ensure user is onboarded
2. Navigate to Settings (`/settings`)
3. Verify user profile displays name and experience level
4. Toggle "Left-Handed Mode" switch ON
5. Change "Metronome Sound" to "Woodblock"
6. Adjust "Master Volume" slider to 50%
7. Reload page
8. Navigate back to Settings
9. Verify Left-Handed Mode is still ON
10. Verify Metronome Sound is still "Woodblock"
11. Verify Master Volume is still at 50%
12. Click "Reset All Progress" button
13. Click "Yes, Reset Everything" in confirmation
14. Verify navigation to `/onboarding`
15. Reload page
16. Verify still on `/onboarding` (no profile exists)
17. Complete onboarding again
18. Verify settings are back to defaults (left-handed OFF, click sound, 80% volume)

### 3.8 Helper Utilities

**File to create:** `e2e/helpers.ts`

**Functions:**
1. `setupOnboardedUser()`: Complete onboarding flow programmatically
2. `clearAppData()`: Clear localStorage before tests
3. `waitForNavigation()`: Wait for route changes
4. `getAppState()`: Extract appState from localStorage for assertions

---

## Task 4: Documentation Updates

### 4.1 Update README.md

**File: `README.md`**

Add sections:
1. **Accessibility Features:**
   - Keyboard navigation support
   - ARIA labels for assistive technologies
   - Visual and text-based state indicators
   - Focus-visible styles

2. **Testing:**
   - Unit tests: `npm test`
   - E2E tests: `npm run test:e2e`
   - E2E UI mode: `npm run test:e2e:ui`

3. **Browser Support:**
   - Chrome/Edge (recommended)
   - Firefox
   - Safari
   - Requires microphone access for Tuner and Feedback features

### 4.2 Update todo.md

**File: `todo.md`**

Mark Phase 12 tasks as complete after implementation:
- [x] Navigation Integration
- [x] Accessibility Pass
- [x] E2E Tests
- [x] Final QA

---

## Implementation Order

### Priority 1 (Critical):
1. **Navigation Integration checks** (Task 1) - Verify everything works, fix any bugs
2. **Add Settings link to Dashboard** (Task 2.1) - Currently missing

### Priority 2 (High):
3. **ARIA labels for icon buttons** (Task 2.1) - Quick wins for accessibility
4. **Visible focus styles** (Task 2.3) - Essential for keyboard users
5. **Playwright setup** (Task 3.1) - Foundation for E2E tests

### Priority 3 (Medium):
6. **Keyboard navigation support** (Task 2.2) - Learning Path nodes
7. **Non-color state indicators** (Task 2.4) - ChordDiagram improvements
8. **E2E tests - Core scenarios** (Tasks 3.2, 3.3, 3.7) - Onboarding, Mic, Settings/Reset

### Priority 4 (Nice to have):
9. **E2E tests - Feature scenarios** (Tasks 3.4, 3.5, 3.6) - Tuner, Metronome, Songs
10. **ARIA live regions** (Task 2.5) - Enhanced screen reader support
11. **Documentation updates** (Task 4)

---

## Testing Strategy

### Manual Testing Checklist:
1. First-time visit → onboarding → dashboard flow
2. All navigation links from dashboard
3. Learning Path → lesson and song navigation
4. Settings → reset → onboarding again
5. Keyboard-only navigation through key pages
6. Screen reader testing (basic, with NVDA or VoiceOver)

### Automated Testing Coverage:
- **Unit tests (existing):** ~150+ tests covering services and components
- **E2E tests (new):** 6 golden path scenarios covering:
  - Complete user journey from onboarding to lesson completion
  - Song backing track with tempo/loop/mix controls
  - Mic feedback error handling
  - Tuner mode switching and tuning selection
  - Metronome controls and tap tempo
  - Settings persistence and reset flow

---

## Expected Outcomes

After completing this plan:
1. ✅ All navigation flows verified and working
2. ✅ Basic accessibility compliance (WCAG 2.1 Level A minimum)
3. ✅ E2E test coverage for critical user paths
4. ✅ Improved keyboard navigation support
5. ✅ Better error handling and user feedback
6. ✅ Settings link accessible from Dashboard
7. ✅ Left-handed mode fully integrated
8. ✅ Professional, polished user experience

---

## Risk Mitigation

### Potential Issues:
1. **Mic permission tests in Playwright:** May need special context grants
   - Solution: Use `page.context().grantPermissions(['microphone'])`

2. **Audio playback in E2E tests:** Backing tracks use placeholder URLs
   - Solution: Focus tests on UI state, not actual audio playback

3. **Timing-dependent tests:** Metronome and tap tempo
   - Solution: Use Playwright's auto-wait, add generous timeouts

4. **Browser compatibility:** Tuner and feedback use Web Audio API
   - Solution: Test in Chromium (best support), document requirements

---

## Files to Create/Modify Summary

### New Files:
- `playwright.config.ts`
- `e2e/helpers.ts`
- `e2e/onboarding-to-lesson.spec.ts`
- `e2e/song-backing-track.spec.ts`
- `e2e/mic-feedback.spec.ts`
- `e2e/tuner.spec.ts`
- `e2e/metronome.spec.ts`
- `e2e/settings-reset.spec.ts`

### Modified Files:
- `package.json` (add Playwright dependency and scripts)
- `src/components/Song.tsx` (aria-labels, live regions)
- `src/components/Tuner.tsx` (aria-labels, live regions)
- `src/components/Settings.tsx` (aria-labels)
- `src/components/Dashboard.tsx` (add Settings link)
- `src/components/LearningPath.tsx` (keyboard support for nodes)
- `src/components/ChordDiagram.tsx` (non-color indicators)
- `src/index.css` or `src/App.css` (focus styles)
- `src/components/Song.css` (focus styles)
- `src/components/Tuner.css` (focus styles)
- `src/components/LearningPath.css` (focus styles)
- `README.md` (documentation)
- `todo.md` (mark Phase 12 complete)

---

## Estimated Effort

- Task 1 (Navigation checks): 1-2 hours
- Task 2 (Accessibility): 4-6 hours
- Task 3 (E2E tests): 8-12 hours
- Task 4 (Documentation): 1-2 hours

**Total: 14-22 hours**
