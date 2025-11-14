import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import type { ExperienceLevel } from '../types/appState';
import { createInitialAppState } from '../types/appState';

interface OnboardingFormState {
  name: string;
  experienceLevel: ExperienceLevel | '';
  goals: string[];
}

// Instrument options
const INSTRUMENT_OPTIONS = [
  { id: 'acoustic', label: 'Acoustic Guitar' },
  { id: 'electric', label: 'Electric Guitar' },
  { id: 'classical', label: 'Classical Guitar' },
];

// Genre options
const GENRE_OPTIONS = [
  { id: 'rock', label: 'Rock' },
  { id: 'metal', label: 'Metal' },
  { id: 'blues', label: 'Blues' },
  { id: 'pop', label: 'Pop' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'country', label: 'Country' },
  { id: 'fingerstyle', label: 'Fingerstyle' },
  { id: 'songwriting', label: 'Songwriting' },
  { id: 'improvisation', label: 'Improvisation' },
];

const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: 'absolute_beginner', label: 'Absolute Beginner' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { setAppState } = useAppContext();
  const [formState, setFormState] = useState<OnboardingFormState>({
    name: '',
    experienceLevel: '',
    goals: [],
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormState((prev) => ({ ...prev, name: e.target.value }));
  };

  const handleExperienceLevelChange = (level: ExperienceLevel) => {
    setFormState((prev) => ({ ...prev, experienceLevel: level }));
  };

  const handleGoalToggle = (goalId: string) => {
    setFormState((prev) => {
      const goals = prev.goals.includes(goalId)
        ? prev.goals.filter((g) => g !== goalId)
        : [...prev.goals, goalId];
      return { ...prev, goals };
    });
  };

  const hasInstrumentSelected = () => {
    const instrumentIds = INSTRUMENT_OPTIONS.map(opt => opt.id);
    return formState.goals.some(goalId => instrumentIds.includes(goalId));
  };

  const hasGenreSelected = () => {
    const genreIds = GENRE_OPTIONS.map(opt => opt.id);
    return formState.goals.some(goalId => genreIds.includes(goalId));
  };

  const isFormValid = () => {
    return (
      formState.name.trim().length > 0 &&
      formState.experienceLevel !== '' &&
      hasInstrumentSelected() &&
      hasGenreSelected()
    );
  };

  const handleFinish = () => {
    if (!isFormValid()) return;

    // Generate a unique ID (simple UUID-like string)
    const id = `user-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    const createdAt = new Date().toISOString();

    // Create UserProfile
    const userProfile = {
      id,
      name: formState.name.trim(),
      experienceLevel: formState.experienceLevel as ExperienceLevel,
      goals: formState.goals,
      createdAt,
    };

    // Initialize app state with user profile and default progress/settings
    const initialState = createInitialAppState();
    initialState.userProfile = userProfile;

    // Update app state
    setAppState(initialState);

    // Navigate to dashboard
    navigate('/');
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
      <h1>Welcome to Guitar Learning!</h1>
      <p style={{ marginBottom: '2rem', color: 'rgba(255, 255, 255, 0.7)' }}>
        Let's personalize your learning experience. Tell us a bit about yourself.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleFinish();
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}
      >
        {/* Name Input */}
        <div>
          <label
            htmlFor="name"
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 500,
              fontSize: '1.1rem',
            }}
          >
            What's your name? *
          </label>
          <input
            id="name"
            type="text"
            value={formState.name}
            onChange={handleNameChange}
            placeholder="Enter your name"
            required
            style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '1rem',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              color: 'inherit',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Experience Level */}
        <div>
          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 500,
              fontSize: '1.1rem',
            }}
          >
            What's your experience level? *
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {EXPERIENCE_LEVELS.map((level) => (
              <label
                key={level.value}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  backgroundColor:
                    formState.experienceLevel === level.value
                      ? 'rgba(100, 108, 255, 0.2)'
                      : 'rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                }}
              >
                <input
                  type="radio"
                  name="experienceLevel"
                  value={level.value}
                  checked={formState.experienceLevel === level.value}
                  onChange={() => handleExperienceLevelChange(level.value)}
                  style={{ cursor: 'pointer' }}
                />
                <span>{level.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Instrument Selection */}
        <div>
          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 500,
              fontSize: '1.1rem',
            }}
          >
            What type of guitar do you play? * (Select all that apply)
          </label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {INSTRUMENT_OPTIONS.map((instrument) => (
              <label
                key={instrument.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  backgroundColor: formState.goals.includes(instrument.id)
                    ? 'rgba(100, 108, 255, 0.2)'
                    : 'rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                }}
              >
                <input
                  type="checkbox"
                  checked={formState.goals.includes(instrument.id)}
                  onChange={() => handleGoalToggle(instrument.id)}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.9rem' }}>{instrument.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Genre Selection */}
        <div>
          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              fontWeight: 500,
              fontSize: '1.1rem',
            }}
          >
            What genres or styles interest you? * (Select all that apply)
          </label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {GENRE_OPTIONS.map((genre) => (
              <label
                key={genre.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  backgroundColor: formState.goals.includes(genre.id)
                    ? 'rgba(100, 108, 255, 0.2)'
                    : 'rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                }}
              >
                <input
                  type="checkbox"
                  checked={formState.goals.includes(genre.id)}
                  onChange={() => handleGoalToggle(genre.id)}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.9rem' }}>{genre.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Finish Button */}
        <button
          type="submit"
          disabled={!isFormValid()}
          style={{
            padding: '1rem 2rem',
            fontSize: '1.1rem',
            fontWeight: 600,
            backgroundColor: isFormValid() ? '#646cff' : 'rgba(255, 255, 255, 0.1)',
            color: isFormValid() ? 'white' : 'rgba(255, 255, 255, 0.5)',
            border: 'none',
            borderRadius: '8px',
            cursor: isFormValid() ? 'pointer' : 'not-allowed',
            transition: 'background-color 0.2s',
          }}
        >
          Finish
        </button>
      </form>
    </div>
  );
}

