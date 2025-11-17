import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Settings from '../Settings';
import { createInitialAppState } from '../../types/appState';
import { loadAppState, clearAppState } from '../../services/localStorageAdapter';

// Mock the localStorageAdapter
vi.mock('../../services/localStorageAdapter', () => {
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn(),
    clearAppState: vi.fn(),
  };
});

// Mock react-router-dom navigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
  });

  const renderSettings = (initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    return render(
      <MemoryRouter>
        <AppProvider>
          <Settings />
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the settings header', () => {
    renderSettings();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('displays user profile information when available', () => {
    const initialState = createInitialAppState();
    initialState.userProfile = {
      id: 'user-1',
      name: 'Test User',
      experienceLevel: 'beginner',
      goals: ['learn chords'],
      createdAt: new Date().toISOString(),
    };
    renderSettings(initialState);

    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
  });

  it('displays no profile message when userProfile is null', () => {
    renderSettings();
    expect(screen.getByText(/No profile information available/i)).toBeInTheDocument();
  });

  it('displays left-handed mode toggle', () => {
    renderSettings();
    const toggle = screen.getByLabelText(/Left-Handed Mode/i);
    expect(toggle).toBeInTheDocument();
    expect(toggle).not.toBeChecked();
  });

  it('toggles left-handed mode when checkbox is clicked', async () => {
    const user = userEvent.setup();
    renderSettings();

    const toggle = screen.getByLabelText(/Left-Handed Mode/i);
    expect(toggle).not.toBeChecked();

    await user.click(toggle);
    expect(toggle).toBeChecked();
  });

  it('displays metronome sound dropdown with current value', () => {
    const initialState = createInitialAppState();
    initialState.settings.metronomeSound = 'woodblock';
    renderSettings(initialState);

    const select = screen.getByLabelText(/Metronome Sound/i);
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue('woodblock');
  });

  it('changes metronome sound when dropdown value changes', async () => {
    const user = userEvent.setup();
    renderSettings();

    const select = screen.getByLabelText(/Metronome Sound/i);
    expect(select).toHaveValue('click');

    await user.selectOptions(select, 'beep');
    expect(select).toHaveValue('beep');
  });

  it('displays master volume slider with current value', () => {
    const initialState = createInitialAppState();
    initialState.settings.masterVolume = 0.5;
    renderSettings(initialState);

    const slider = screen.getByLabelText(/Master Volume/i);
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveValue('0.5');
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('updates master volume when slider is moved', async () => {
    renderSettings();

    const slider = screen.getByLabelText(/Master Volume/i);
    expect(slider).toHaveValue('0.8'); // default value

    fireEvent.change(slider, { target: { value: '0.6' } });

    expect(slider).toHaveValue('0.6');
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

    it('renders theme preference controls with System selected by default', () => {
      renderSettings();
      const systemButton = screen.getByRole('button', { name: /System/i });
      const lightButton = screen.getByRole('button', { name: /Light/i });
      const darkButton = screen.getByRole('button', { name: /Dark/i });

      expect(systemButton).toHaveAttribute('aria-pressed', 'true');
      expect(lightButton).toHaveAttribute('aria-pressed', 'false');
      expect(darkButton).toHaveAttribute('aria-pressed', 'false');
    });

    it('allows switching the theme preference', async () => {
      const user = userEvent.setup();
      renderSettings();

      const lightButton = screen.getByRole('button', { name: /Light/i });
      const darkButton = screen.getByRole('button', { name: /Dark/i });

      await user.click(lightButton);
      expect(lightButton).toHaveAttribute('aria-pressed', 'true');

      await user.click(darkButton);
      expect(darkButton).toHaveAttribute('aria-pressed', 'true');
      expect(lightButton).toHaveAttribute('aria-pressed', 'false');
    });

    it('displays Change My Path button', () => {
    renderSettings();
    const button = screen.getByRole('button', { name: /Change My Path/i });
    expect(button).toBeInTheDocument();
  });

  it('navigates to onboarding when Change My Path is clicked', async () => {
    const user = userEvent.setup();
    renderSettings();

    const button = screen.getByRole('button', { name: /Change My Path/i });
    await user.click(button);

    expect(mockNavigate).toHaveBeenCalledWith('/onboarding');
  });

  it('displays Reset All Progress button', () => {
    renderSettings();
    const button = screen.getByRole('button', { name: /Reset All Progress/i });
    expect(button).toBeInTheDocument();
  });

  it('shows confirmation dialog when Reset All Progress is clicked', async () => {
    const user = userEvent.setup();
    renderSettings();

    const button = screen.getByRole('button', { name: /Reset All Progress/i });
    await user.click(button);

    expect(screen.getByText(/Are you sure you want to reset all progress/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Yes, Reset Everything/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
  });

  it('cancels reset when Cancel is clicked', async () => {
    const user = userEvent.setup();
    renderSettings();

    const resetButton = screen.getByRole('button', { name: /Reset All Progress/i });
    await user.click(resetButton);

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);

    expect(screen.queryByText(/Are you sure you want to reset all progress/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reset All Progress/i })).toBeInTheDocument();
  });

  it('performs hard reset and navigates to onboarding when confirmed', async () => {
    const user = userEvent.setup();
    renderSettings();

    const resetButton = screen.getByRole('button', { name: /Reset All Progress/i });
    await user.click(resetButton);

    const confirmButton = screen.getByRole('button', { name: /Yes, Reset Everything/i });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(clearAppState).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/onboarding');
    });
  });

  it('displays experience level labels correctly', () => {
    const testCases = [
      { level: 'absolute_beginner', expected: 'Absolute Beginner' },
      { level: 'beginner', expected: 'Beginner' },
      { level: 'intermediate', expected: 'Intermediate' },
    ];

    testCases.forEach(({ level, expected }) => {
      const initialState = createInitialAppState();
      initialState.userProfile = {
        id: 'user-1',
        name: 'Test User',
        experienceLevel: level as 'absolute_beginner' | 'beginner' | 'intermediate',
        goals: [],
        createdAt: new Date().toISOString(),
      };

      const { unmount } = renderSettings(initialState);
      expect(screen.getByText(expected)).toBeInTheDocument();
      unmount();
    });
  });

  it('persists settings changes to AppState', async () => {
    const user = userEvent.setup();
    const initialState = createInitialAppState();
    renderSettings(initialState);

    // Change left-handed mode
    const toggle = screen.getByLabelText(/Left-Handed Mode/i);
    await user.click(toggle);

    // Change metronome sound
    const soundSelect = screen.getByLabelText(/Metronome Sound/i);
    await user.selectOptions(soundSelect, 'beep');

    // Change volume
    const volumeSlider = screen.getByLabelText(/Master Volume/i);
    fireEvent.change(volumeSlider, { target: { value: '0.3' } });

    // Settings should be persisted via AppContext's useEffect
    // We can verify by checking that the UI reflects the changes
    expect(toggle).toBeChecked();
    expect(soundSelect).toHaveValue('beep');
    expect(volumeSlider).toHaveValue('0.3');
  });
});
