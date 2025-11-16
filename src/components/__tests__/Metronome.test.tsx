import { describe, expect, it, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Metronome from '../Metronome';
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

// Mock the metronomeEngine service
const mockStopMetronome = vi.fn();

vi.mock('../../services/metronomeEngine', () => {
  return {
    startMetronome: vi.fn((options) => {
      // Call onTick immediately with beat 0 (synchronously for tests)
      if (options?.onTick) {
        options.onTick(0);
      }
      return mockStopMetronome;
    }),
    calculateTapTempo: vi.fn((timestamps: number[]) => {
      if (timestamps.length < 2) return 0;
      // Simple mock: calculate from last two timestamps
      const lastTwo = timestamps.slice(-2);
      const interval = lastTwo[1] - lastTwo[0];
      if (interval <= 0 || interval > 5000) return 0;
      const bpm = Math.round(60000 / interval);
      return Math.max(40, Math.min(240, bpm));
    }),
  };
});

describe('Metronome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (mockStopMetronome) {
      mockStopMetronome();
    }
  });

  const renderMetronome = () => {
    return render(
      <MemoryRouter>
        <AppProvider>
          <Metronome />
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the metronome header', () => {
    renderMetronome();
    expect(screen.getByText('Metronome')).toBeInTheDocument();
  });

  it('renders tempo controls', () => {
    renderMetronome();
    expect(screen.getByLabelText(/Tempo \(BPM\)/i)).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /bpm/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Decrease tempo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Increase tempo/i })).toBeInTheDocument();
  });

  it('renders tap tempo button', () => {
    renderMetronome();
    expect(screen.getByRole('button', { name: /Tap Tempo/i })).toBeInTheDocument();
  });

  it('renders time signature selector', () => {
    renderMetronome();
    expect(screen.getByText(/Time Signature/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /2\/4/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /3\/4/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /4\/4/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /6\/8/i })).toBeInTheDocument();
  });

  it('renders start/stop button', () => {
    renderMetronome();
    expect(screen.getByRole('button', { name: /Start/i })).toBeInTheDocument();
  });

  it('displays visual beat indicator with correct number of beats for 4/4', () => {
    const { container } = renderMetronome();
    const beatCircles = container.querySelectorAll('.beat-circle');
    // Should have 4 beats for 4/4 time
    expect(beatCircles.length).toBe(4);
  });

  it('shows beat 1 with accent mark', () => {
    renderMetronome();
    const accentMarks = screen.getAllByText('1');
    expect(accentMarks.length).toBeGreaterThan(0);
  });

  it('starts metronome when Start button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import('../../services/metronomeEngine');
    
    renderMetronome();
    
    const startButton = screen.getByRole('button', { name: /Start/i });
    await user.click(startButton);

    expect(startMetronome).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Stop/i })).toBeInTheDocument();
  });

  it('stops metronome when Stop button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import('../../services/metronomeEngine');
    
    renderMetronome();
    
    const startButton = screen.getByRole('button', { name: /Start/i });
    await user.click(startButton);

    const stopButton = screen.getByRole('button', { name: /Stop/i });
    await user.click(stopButton);

    expect(mockStopMetronome).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Start/i })).toBeInTheDocument();
  });

  it('updates BPM when tempo input is changed', async () => {
    renderMetronome();

    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });
    fireEvent.change(bpmInput, { target: { value: '140' } });

    // The input should update to the typed value (within valid range)
    await waitFor(() => {
      expect(bpmInput).toHaveValue(140);
    });
  });

  it('increments BPM when + button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });
    const initialValue = Number(bpmInput.getAttribute('value')) || 120;
    const incrementButton = screen.getByRole('button', { name: /Increase tempo/i });

    await user.click(incrementButton);

    expect(bpmInput).toHaveValue(initialValue + 1);
  });

  it('decrements BPM when - button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });
    const initialValue = Number(bpmInput.getAttribute('value')) || 120;
    const decrementButton = screen.getByRole('button', { name: /Decrease tempo/i });

    await user.click(decrementButton);

    expect(bpmInput).toHaveValue(initialValue - 1);
  });

  it('clamps BPM to valid range (40-240)', async () => {
    renderMetronome();

    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });
    
    // Test minimum - type a value below minimum
    fireEvent.change(bpmInput, { target: { value: '20' } });
    // The onChange handler should clamp it to 40
    await waitFor(() => {
      expect(bpmInput).toHaveValue(40);
    });

    // Test maximum - type a value above maximum
    fireEvent.change(bpmInput, { target: { value: '300' } });
    // The onChange handler should clamp it to 240
    await waitFor(() => {
      expect(bpmInput).toHaveValue(240);
    });
  });

  it('calculates and updates BPM from tap tempo', async () => {
    const user = userEvent.setup({ delay: null });
    const { calculateTapTempo } = await import('../../services/metronomeEngine');
    
    renderMetronome();

    const tapButton = screen.getByRole('button', { name: /Tap Tempo/i });
    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });

    // Simulate taps (500ms apart = 120 BPM)
    const now = Date.now();
    vi.setSystemTime(now);
    await user.click(tapButton);

    vi.setSystemTime(now + 500);
    await user.click(tapButton);

    expect(calculateTapTempo).toHaveBeenCalled();
  });

  it('changes time signature when a time signature button is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const threeFourButton = screen.getByRole('button', { name: /3\/4/i });
    await user.click(threeFourButton);

    expect(threeFourButton).toHaveClass('active');
  });

  it('updates visual indicator when time signature changes', async () => {
    const user = userEvent.setup({ delay: null });
    const { container } = renderMetronome();

    const threeFourButton = screen.getByRole('button', { name: /3\/4/i });
    await user.click(threeFourButton);

    // Should now show 3 beats instead of 4
    const beatCircles = container.querySelectorAll('.beat-circle');
    // Should have 3 beats for 3/4 time
    expect(beatCircles.length).toBe(3);
  });

  it('disables controls when metronome is playing', async () => {
    const user = userEvent.setup({ delay: null });
    renderMetronome();

    const startButton = screen.getByRole('button', { name: /Start/i });
    await user.click(startButton);

    const bpmInput = screen.getByRole('spinbutton', { name: /bpm/i });
    const incrementButton = screen.getByRole('button', { name: /Increase tempo/i });
    const tapButton = screen.getByRole('button', { name: /Tap Tempo/i });
    const timeSigButton = screen.getByRole('button', { name: /2\/4/i });

    expect(bpmInput).toBeDisabled();
    expect(incrementButton).toBeDisabled();
    expect(tapButton).toBeDisabled();
    expect(timeSigButton).toBeDisabled();
  });

  it('uses settings from AppContext', async () => {
    const user = userEvent.setup({ delay: null });
    const { startMetronome } = await import('../../services/metronomeEngine');
    
    renderMetronome();

    const startButton = screen.getByRole('button', { name: /Start/i });
    await user.click(startButton);

    expect(startMetronome).toHaveBeenCalledWith(
      expect.objectContaining({
        sound: 'click', // Default from initial app state
        volume: 0.8, // Default from initial app state
      })
    );
  });

  it('cleans up metronome on unmount', async () => {
    const user = userEvent.setup({ delay: null });
    const { unmount } = renderMetronome();

    const startButton = screen.getByRole('button', { name: /Start/i });
    await user.click(startButton);

    unmount();

    expect(mockStopMetronome).toHaveBeenCalled();
  });
});

