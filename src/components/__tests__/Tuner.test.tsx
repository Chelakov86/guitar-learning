import { describe, expect, it, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Tuner from '../Tuner';
import { TUNINGS } from '../../types/tuner';
import { createInitialAppState } from '../../types/appState';
import { loadAppState } from '../../services/localStorageAdapter';

// Mock the localStorageAdapter
vi.mock('../../services/localStorageAdapter', () => {
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn(),
    clearAppState: vi.fn(),
  };
});

// Mock the pitchDetection service
const mockStopListening = vi.fn();
const mockOnFrameCallback = vi.fn();

vi.mock('../../services/pitchDetection', () => ({
  startListening: vi.fn(() => {
    return Promise.resolve(mockStopListening);
  }),
  frequencyToNote: vi.fn((freq: number) => {
    if (freq <= 0) return '';
    // Simple mock: approximate note mapping
    if (freq >= 80 && freq < 90) return 'E2';
    if (freq >= 108 && freq < 112) return 'A2';
    if (freq >= 145 && freq < 149) return 'D3';
    if (freq >= 195 && freq < 197) return 'G3';
    if (freq >= 245 && freq < 249) return 'B3';
    if (freq >= 328 && freq < 332) return 'E4';
    if (freq >= 438 && freq < 442) return 'A4';
    return 'C4';
  }),
}));

describe('Tuner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOnFrameCallback.mockClear();
  });

  afterEach(() => {
    // Clean up any pending listeners
    if (mockStopListening) {
      mockStopListening();
    }
  });

  const renderTuner = async (initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    let result: ReturnType<typeof render>;
    await act(async () => {
      result = render(
        <MemoryRouter>
          <AppProvider>
            <Tuner />
          </AppProvider>
        </MemoryRouter>
      );
    });
    // Wait for initial setup to complete
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Stop/i })).toBeInTheDocument();
    });
    return result!;
  };

  it('renders the tuner header', async () => {
    await renderTuner();
    expect(screen.getByText('Guitar Tuner')).toBeInTheDocument();
  });

  it('renders both mode toggle buttons', async () => {
    await renderTuner();
    expect(screen.getByRole('button', { name: /Chromatic/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Guided/i })).toBeInTheDocument();
  });

  it('starts in chromatic mode by default', async () => {
    await renderTuner();
    const chromaticButton = screen.getByRole('button', { name: /Chromatic/i });
    expect(chromaticButton).toHaveClass('active');
  });

  it('switches to guided mode when clicking guided button', async () => {
    const user = userEvent.setup();
    await renderTuner();

    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    expect(guidedButton).toHaveClass('active');
    expect(screen.getByLabelText(/Tuning:/i)).toBeInTheDocument();
  });

  it('shows all 7 tunings in the dropdown', async () => {
    const user = userEvent.setup();
    await renderTuner();

    // Switch to guided mode
    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    const select = screen.getByLabelText(/Tuning:/i);
    await user.click(select);

    // Check that all tunings are available
    Object.values(TUNINGS).forEach((tuning) => {
      expect(screen.getByRole('option', { name: tuning.name })).toBeInTheDocument();
    });
  });

  it('displays 6 strings in guided mode', async () => {
    const user = userEvent.setup();
    await renderTuner();

    // Switch to guided mode
    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    // Check for all 6 strings
    for (let i = 1; i <= 6; i++) {
      expect(screen.getByText(`String ${i}`)).toBeInTheDocument();
    }
  });

  it('shows correct target notes for standard E tuning', async () => {
    const user = userEvent.setup();
    await renderTuner();

    // Switch to guided mode
    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    const standardE = TUNINGS.standardE;
    standardE.notes.forEach((note) => {
      expect(screen.getByText(note)).toBeInTheDocument();
    });
  });

  it('updates string notes when changing tuning', async () => {
    const user = userEvent.setup();
    await renderTuner();

    // Switch to guided mode
    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    const select = screen.getByLabelText(/Tuning:/i);
    await user.selectOptions(select, 'dropD');

    // Check for Drop D notes
    const dropD = TUNINGS.dropD;
    dropD.notes.forEach((note) => {
      expect(screen.getByText(note)).toBeInTheDocument();
    });
  });

  it('shows error message when microphone access is denied', async () => {
    const { startListening } = await import('../../services/pitchDetection');
    const error = new Error('Permission denied');
    error.name = 'NotAllowedError';
    vi.mocked(startListening).mockRejectedValueOnce(error);

    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    await act(async () => {
      render(
        <MemoryRouter>
          <AppProvider>
            <Tuner />
          </AppProvider>
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Microphone access denied/i)
      ).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('shows error message when no microphone is found', async () => {
    const { startListening } = await import('../../services/pitchDetection');
    const error = new Error('No microphone found');
    error.name = 'NotFoundError';
    vi.mocked(startListening).mockRejectedValueOnce(error);

    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    await act(async () => {
      render(
        <MemoryRouter>
          <AppProvider>
            <Tuner />
          </AppProvider>
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/No microphone found/i)).toBeInTheDocument();
    });
  });

  it('allows retrying after an error', async () => {
    const user = userEvent.setup();
    const { startListening } = await import('../../services/pitchDetection');
    
    // First attempt fails
    const error = new Error('Permission denied');
    error.name = 'NotAllowedError';
    vi.mocked(startListening).mockRejectedValueOnce(error);

    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    await act(async () => {
      render(
        <MemoryRouter>
          <AppProvider>
            <Tuner />
          </AppProvider>
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/Microphone access denied/i)).toBeInTheDocument();
    });

    // Get the call count after initial mount (which may have called it multiple times)
    const initialCallCount = vi.mocked(startListening).mock.calls.length;

    // Second attempt succeeds
    vi.mocked(startListening).mockResolvedValueOnce(mockStopListening);

    const retryButton = screen.getByRole('button', { name: /Retry/i });
    await user.click(retryButton);

    // After retry, it should be called at least one more time
    await waitFor(() => {
      expect(vi.mocked(startListening).mock.calls.length).toBeGreaterThan(initialCallCount);
    });
  });

  it('calls startListening on mount', async () => {
    const { startListening } = await import('../../services/pitchDetection');
    await renderTuner();

    await waitFor(() => {
      expect(startListening).toHaveBeenCalled();
    });
  });

  it('shows no signal message when no frequency is detected', async () => {
    await renderTuner();
    // In chromatic mode, should show "No signal detected" initially
    // (since we're not simulating audio input)
    expect(screen.getByText(/No signal detected/i)).toBeInTheDocument();
  });

  it('has start and stop buttons', async () => {
    await renderTuner();
    // Initially should show Stop button since listening starts automatically
    expect(screen.getByRole('button', { name: /Stop/i })).toBeInTheDocument();
  });

  it('switches between chromatic and guided modes correctly', async () => {
    const user = userEvent.setup();
    await renderTuner();

    // Start in chromatic mode
    expect(screen.getByText(/No signal detected/i)).toBeInTheDocument();

    // Switch to guided
    const guidedButton = screen.getByRole('button', { name: /Guided/i });
    await user.click(guidedButton);

    expect(screen.getByLabelText(/Tuning:/i)).toBeInTheDocument();
    expect(screen.queryByText(/No signal detected/i)).not.toBeInTheDocument();

    // Switch back to chromatic
    const chromaticButton = screen.getByRole('button', { name: /Chromatic/i });
    await user.click(chromaticButton);

    expect(screen.getByText(/No signal detected/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Tuning:/i)).not.toBeInTheDocument();
  });

  it('stops microphone when component unmounts (navigating away)', async () => {
    const { startListening } = await import('../../services/pitchDetection');
    
    // Render with routes to simulate navigation
    const Dashboard = () => <div>Dashboard</div>;
    const NavigateButton = () => {
      const navigate = useNavigate();
      return <button onClick={() => navigate('/')}>Go to Dashboard</button>;
    };

    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    const { unmount } = render(
      <MemoryRouter initialEntries={['/tuner']}>
        <AppProvider>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tuner" element={<Tuner />} />
          </Routes>
          <NavigateButton />
        </AppProvider>
      </MemoryRouter>
    );

    // Wait for startListening to be called
    await waitFor(() => {
      expect(startListening).toHaveBeenCalled();
    });

    // Unmount the component (simulating navigation away)
    unmount();

    // Wait a bit for cleanup to run
    await waitFor(() => {
      expect(mockStopListening).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  it('stops microphone when navigating to different route', async () => {
    const { startListening } = await import('../../services/pitchDetection');
    
    const Dashboard = () => <div>Dashboard</div>;
    const NavigateButton = () => {
      const navigate = useNavigate();
      return <button onClick={() => navigate('/')}>Go to Dashboard</button>;
    };

    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);
    render(
      <MemoryRouter initialEntries={['/tuner']}>
        <AppProvider>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tuner" element={<Tuner />} />
          </Routes>
          <NavigateButton />
        </AppProvider>
      </MemoryRouter>
    );

    // Wait for startListening to be called
    await waitFor(() => {
      expect(startListening).toHaveBeenCalled();
    });

    // Navigate away by clicking the button
    const navigateButton = screen.getByRole('button', { name: /Go to Dashboard/i });
    await act(async () => {
      await userEvent.click(navigateButton);
    });

    // Wait for cleanup to run after navigation
    await waitFor(() => {
      expect(mockStopListening).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  describe('Left-handed mode', () => {
    it('displays strings in normal order when leftHandedMode is false', async () => {
      const initialState = createInitialAppState();
      initialState.settings.leftHandedMode = false;
      const { container } = await renderTuner(initialState);

      const user = userEvent.setup();
      const guidedButton = screen.getByRole('button', { name: /Guided/i });
      await user.click(guidedButton);

      const standardE = TUNINGS.standardE;
      
      // In normal mode, first string should be String 6 (E), last should be String 1 (e)
      expect(screen.getByText('String 6')).toBeInTheDocument();
      expect(screen.getByText('String 1')).toBeInTheDocument();
      
      // Get string note elements specifically from the tuner-strings container
      const stringNoteElements = container.querySelectorAll('.tuner-string-note');
      const notes = Array.from(stringNoteElements).map(el => el.textContent);
      
      // Check that notes are in normal order (E, A, D, G, B, e)
      expect(notes[0]).toBe(standardE.notes[0]); // E
      expect(notes[notes.length - 1]).toBe(standardE.notes[standardE.notes.length - 1]); // e
    });

    it('displays strings in reversed order when leftHandedMode is true', async () => {
      const initialState = createInitialAppState();
      initialState.settings.leftHandedMode = true;
      const { container } = await renderTuner(initialState);

      const user = userEvent.setup();
      const guidedButton = screen.getByRole('button', { name: /Guided/i });
      await user.click(guidedButton);

      const standardE = TUNINGS.standardE;
      
      // Get string note elements specifically from the tuner-strings container
      const stringNoteElements = container.querySelectorAll('.tuner-string-note');
      const notes = Array.from(stringNoteElements).map(el => el.textContent);

      // In left-handed mode, strings should be reversed (e, B, G, D, A, E)
      expect(notes[0]).toBe(standardE.notes[standardE.notes.length - 1]); // e (last note first)
      expect(notes[notes.length - 1]).toBe(standardE.notes[0]); // E (first note last)
    });

    it('respects leftHandedMode setting from AppContext', async () => {
      // This test verifies that the Tuner component reads leftHandedMode from AppContext
      // The actual state changes are tested in the Settings component tests
      const initialState = createInitialAppState();
      initialState.settings.leftHandedMode = true;
      const { container } = await renderTuner(initialState);

      const user = userEvent.setup();
      const guidedButton = screen.getByRole('button', { name: /Guided/i });
      await user.click(guidedButton);

      const standardE = TUNINGS.standardE;
      const stringNoteElements = container.querySelectorAll('.tuner-string-note');
      const notes = Array.from(stringNoteElements).map(el => el.textContent);
      
      // Verify left-handed mode is applied (reversed order)
      expect(notes[0]).toBe(standardE.notes[standardE.notes.length - 1]); // e
      expect(notes[notes.length - 1]).toBe(standardE.notes[0]); // E
    });
  });
});

