import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import type { MetronomeSound } from '../types/appState';
import ThemeToggle from './ThemeToggle';
import './ThemeToggle.css';
import './Settings.css';

export default function Settings() {
  const { appState, setAppState, hardReset } = useAppContext();
  const navigate = useNavigate();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const userProfile = appState.userProfile;
  const settings = appState.settings;

  const updateSettings = (updates: Partial<typeof settings>) => {
    setAppState((prevState) => ({
      ...prevState,
      settings: {
        ...prevState.settings,
        ...updates,
      },
    }));
  };

  const handleLeftHandedToggle = (enabled: boolean) => {
    updateSettings({ leftHandedMode: enabled });
  };

  const handleMetronomeSoundChange = (sound: MetronomeSound) => {
    updateSettings({ metronomeSound: sound });
  };

  const handleVolumeChange = (volume: number) => {
    updateSettings({ masterVolume: volume });
  };

  const handleChangePath = () => {
    // Option A: Navigate to onboarding and mark a flag to re-run onboarding
    // Option B (simpler): Treat this as a soft reset of profile while preserving progress
    // We'll use Option B - navigate to onboarding which will allow user to update their profile
    // Progress is preserved since we're not calling hardReset()
    navigate('/onboarding');
  };

  const handleResetAllProgress = () => {
    if (showResetConfirm) {
      // User confirmed - perform hard reset
      hardReset();
      navigate('/onboarding');
    } else {
      // Show confirmation dialog
      setShowResetConfirm(true);
    }
  };

  const handleCancelReset = () => {
    setShowResetConfirm(false);
  };

  const getExperienceLevelLabel = (level: string) => {
    switch (level) {
      case 'absolute_beginner':
        return 'Absolute Beginner';
      case 'beginner':
        return 'Beginner';
      case 'intermediate':
        return 'Intermediate';
      default:
        return level;
    }
  };

  return (
    <div className="page-shell settings-page">
      <header className="page-header">
        <p className="page-eyebrow">Control Center</p>
        <h1>Settings</h1>
        <p className="page-subtitle">Dial in the visuals, sounds, and safety nets that support your sessions.</p>
      </header>

      <div className="settings-content">
        {/* User Profile Section */}
        <section className="surface-card settings-section">
          <h2 className="section-title">Profile</h2>
          <div className="settings-card">
            {userProfile ? (
              <div className="profile-info">
                <div className="profile-field">
                  <span className="profile-label">Name:</span>
                  <span className="profile-value">{userProfile.name}</span>
                </div>
                <div className="profile-field">
                  <span className="profile-label">Experience Level:</span>
                  <span className="profile-value">
                    {getExperienceLevelLabel(userProfile.experienceLevel)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="profile-info">
                <p className="no-profile">No profile information available.</p>
              </div>
            )}
          </div>
        </section>

        {/* Left-Handed Mode Section */}
        <section className="surface-card settings-section">
            <h2 className="section-title">Display</h2>
            <div className="settings-card">
              <div className="setting-item">
                <div className="setting-label-group">
                  <label htmlFor="left-handed-toggle" className="setting-label">
                    Left-Handed Mode
                  </label>
                  <p className="setting-description">
                    Mirror chord diagrams and fretboard views horizontally for left-handed players.
                  </p>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      id="left-handed-toggle"
                      type="checkbox"
                      checked={settings.leftHandedMode}
                      onChange={(e) => handleLeftHandedToggle(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-label-group">
                  <span className="setting-label">Theme</span>
                  <p className="setting-description">
                    Choose how the interface responds to light and dark environments. System matches
                    your OS preference automatically.
                  </p>
                </div>
                <div className="setting-control">
                  <ThemeToggle variant="inline" ariaLabel="Theme preference controls" />
                </div>
              </div>
            </div>
          </section>

        {/* Metronome Settings Section */}
        <section className="surface-card settings-section">
          <h2 className="section-title">Metronome</h2>
          <div className="settings-card">
            <div className="setting-item">
              <div className="setting-label-group">
                <label htmlFor="metronome-sound" className="setting-label">
                  Metronome Sound
                </label>
                <p className="setting-description">
                  Choose the sound used by the metronome.
                </p>
              </div>
              <div className="setting-control">
                <select
                  id="metronome-sound"
                  value={settings.metronomeSound}
                  onChange={(e) =>
                    handleMetronomeSoundChange(e.target.value as MetronomeSound)
                  }
                  className="setting-select"
                >
                  <option value="click">Click</option>
                  <option value="woodblock">Woodblock</option>
                  <option value="beep">Beep</option>
                </select>
              </div>
            </div>

            <div className="setting-item">
              <div className="setting-label-group">
                <label htmlFor="master-volume" className="setting-label">
                  Master Volume
                </label>
                <p className="setting-description">
                  Adjust the overall volume for metronome and audio playback (0-100%).
                </p>
              </div>
              <div className="setting-control setting-control--slider">
                <input
                  id="master-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={settings.masterVolume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="setting-slider"
                />
                <span className="setting-value">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Path / Onboarding Section */}
        <section className="surface-card settings-section">
          <h2 className="section-title">Learning Path</h2>
          <div className="settings-card">
            <div className="setting-item">
              <div className="setting-label-group">
                <label className="setting-label">Change My Path</label>
                <p className="setting-description">
                  Re-run the onboarding process to update your learning goals and preferences.
                  Your progress will be preserved.
                </p>
              </div>
              <div className="setting-control">
                <button
                  onClick={handleChangePath}
                  className="button button--secondary"
                >
                  Change My Path
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Reset All Progress Section */}
        <section className="surface-card settings-section settings-section--danger">
          <h2 className="section-title">Reset</h2>
          <div className="settings-card">
            <div className="setting-item">
              <div className="setting-label-group">
                <label className="setting-label">Reset All Progress & Settings</label>
                <p className="setting-description">
                  This will permanently delete all your progress, settings, and return you to the
                  onboarding screen. This action cannot be undone.
                </p>
              </div>
              <div className="setting-control">
                {!showResetConfirm ? (
                  <button
                    onClick={handleResetAllProgress}
                    className="button button--danger"
                  >
                    Reset All Progress
                  </button>
                ) : (
                  <div className="reset-confirmation">
                    <p className="reset-confirmation-text">
                      Are you sure you want to reset all progress? This cannot be undone.
                    </p>
                    <div className="reset-confirmation-buttons">
                      <button
                        onClick={handleResetAllProgress}
                        className="button button--danger"
                      >
                        Yes, Reset Everything
                      </button>
                      <button
                        onClick={handleCancelReset}
                        className="button button--secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
