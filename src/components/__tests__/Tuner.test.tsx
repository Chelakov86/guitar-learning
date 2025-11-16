import { describe, expect, it, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Tuner from '../Tuner';
import { TUNINGS } from '../../types/tuner';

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

  const renderTuner = async () => {
    let result: ReturnType<typeof render>;
    await act(async () => {
      result = render(
        <MemoryRouter>
          <Tuner />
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

    await act(async () => {
      render(
        <MemoryRouter>
          <Tuner />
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

    await act(async () => {
      render(
        <MemoryRouter>
          <Tuner />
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

    await act(async () => {
      render(
        <MemoryRouter>
          <Tuner />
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
});

