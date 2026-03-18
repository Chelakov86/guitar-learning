import { useState } from 'react';
import {
  loadAppState,
  saveAppState,
  clearAppState,
} from '../services/localStorageAdapter';
import type { AppState, ThemePreference } from '../types/appState';
import { createInitialAppState } from '../types/appState';

export default function StorageDemo() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [message, setMessage] = useState<string>('');

  const handleSave = () => {
    saveAppState(appState);
    setMessage('✅ State saved to localStorage!');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleReload = () => {
    const loaded = loadAppState();
    setAppState(loaded);
    setMessage('🔄 State reloaded from localStorage!');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to clear all stored data?')) {
      clearAppState();
      const fresh = createInitialAppState();
      setAppState(fresh);
      setMessage('🗑️ Storage cleared!');
      setTimeout(() => setMessage(''), 2000);
    }
  };

  const updateSettings = (updates: Partial<AppState['settings']>) => {
    setAppState({
      ...appState,
      settings: { ...appState.settings, ...updates },
    });
  };

  const updateProfile = () => {
    if (!appState.userProfile) {
      setAppState({
        ...appState,
        userProfile: {
          id: `user-${Date.now()}`,
          name: 'Demo User',
          experienceLevel: 'beginner',
          goals: ['Learn chords', 'Play songs'],
          createdAt: new Date().toISOString(),
        },
      });
    } else {
      setAppState({ ...appState, userProfile: null });
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>🎸 Storage Layer Demo</h1>
      {message && (
        <div
          style={{
            padding: '1rem',
            marginBottom: '1rem',
            backgroundColor: '#e3f2fd',
            borderRadius: '4px',
            border: '1px solid #2196f3',
          }}
        >
          {message}
        </div>
      )}

      <div style={{ marginBottom: '2rem' }}>
        <h2>Actions</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button onClick={handleSave}>💾 Save to localStorage</button>
          <button onClick={handleReload}>🔄 Reload from localStorage</button>
          <button onClick={handleClear}>🗑️ Clear Storage</button>
        </div>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Current State</h2>
        <div
          style={{
            backgroundColor: '#f5f5f5',
            padding: '1rem',
            borderRadius: '4px',
            fontFamily: 'monospace',
            fontSize: '0.9rem',
            overflow: 'auto',
            maxHeight: '400px',
          }}
        >
          <pre>{JSON.stringify(appState, null, 2)}</pre>
        </div>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Settings</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label>
            <input
              type="checkbox"
              checked={appState.settings.leftHandedMode}
              onChange={(e) =>
                updateSettings({ leftHandedMode: e.target.checked })
              }
            />
            Left-Handed Mode
          </label>

            <label>
              Theme Preference:
              <select
                value={appState.settings.themePreference}
                onChange={(e) =>
                  updateSettings({
                    themePreference: e.target.value as ThemePreference,
                  })
                }
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>

            <label>
            Metronome Sound:
            <select
              value={appState.settings.metronomeSound}
              onChange={(e) =>
                updateSettings({
                  metronomeSound: e.target.value as AppState['settings']['metronomeSound'],
                })
              }
            >
              <option value="click">Click</option>
              <option value="woodblock">Woodblock</option>
              <option value="beep">Beep</option>
            </select>
          </label>

          <label>
            Master Volume: {appState.settings.masterVolume}
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={appState.settings.masterVolume}
              onChange={(e) =>
                updateSettings({ masterVolume: parseFloat(e.target.value) })
              }
            />
          </label>

          <label>
            Tempo Increment:
            <select
              value={appState.settings.preferredTempoIncrement}
              onChange={(e) =>
                updateSettings({
                  preferredTempoIncrement: parseInt(
                    e.target.value,
                  ) as AppState['settings']['preferredTempoIncrement'],
                })
              }
            >
              <option value="1">1 BPM</option>
              <option value="2">2 BPM</option>
              <option value="5">5 BPM</option>
            </select>
          </label>
        </div>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>User Profile</h2>
        {appState.userProfile ? (
          <div
            style={{
              backgroundColor: '#e8f5e9',
              padding: '1rem',
              borderRadius: '4px',
            }}
          >
            <p>
              <strong>Name:</strong> {appState.userProfile.name}
            </p>
            <p>
              <strong>Level:</strong> {appState.userProfile.experienceLevel}
            </p>
            <p>
              <strong>Goals:</strong> {appState.userProfile.goals.join(', ')}
            </p>
            <button onClick={updateProfile}>Remove Profile</button>
          </div>
        ) : (
          <div>
            <p>No profile set</p>
            <button onClick={updateProfile}>Add Demo Profile</button>
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#fff3e0', borderRadius: '4px' }}>
        <h3>💡 Testing Instructions</h3>
        <ol>
          <li>Modify settings or add a profile</li>
          <li>Click "Save to localStorage"</li>
          <li>Refresh the page - your changes should persist!</li>
          <li>Try "Clear Storage" to reset everything</li>
          <li>Open DevTools → Application → Local Storage to inspect the stored data</li>
        </ol>
      </div>
    </div>
  );
}
