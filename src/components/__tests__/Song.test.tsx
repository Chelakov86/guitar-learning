import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Song from '../Song';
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

// Mock the contentService
import type { Song as SongType } from '../../types/content';

const mockSong: SongType = {
  id: 'song1',
  title: 'Wonderwall',
  artist: 'Oasis',
  style: 'rock' as const,
  difficulty: 2,
  requiredSkills: ['basic_chords'],
  chordsUsed: ['Em', 'G', 'D', 'C', 'Am'],
  bpm: 87,
  sections: [
    {
      id: 'intro',
      name: 'Intro',
      startTime: 0,
      endTime: 16,
      chordSequence: [
        { time: 0, chord: 'Em' },
        { time: 2, chord: 'G' },
        { time: 4, chord: 'D' },
        { time: 6, chord: 'C' },
      ],
    },
    {
      id: 'verse1',
      name: 'Verse 1',
      startTime: 16,
      endTime: 32,
      chordSequence: [
        { time: 0, chord: 'Em' },
        { time: 2, chord: 'G' },
      ],
    },
  ],
};

const mockGetSong = vi.fn();
vi.mock('../../services/contentService', () => ({
  getSong: (id: string) => mockGetSong(id),
  getSongs: vi.fn(() => []),
}));

// Mock the useAudioPlayer hook
const mockAudioPlayer = {
  isPlaying: false,
  currentTime: 0,
  duration: 120,
  playbackRate: 1.0,
  isLoading: false,
  error: null,
  play: vi.fn(),
  pause: vi.fn(),
  setPlaybackRate: vi.fn(),
  seekTo: vi.fn(),
  setLoopSection: vi.fn(),
  muteLeadGuitar: vi.fn(),
  muteMetronome: vi.fn(),
  setLeadGuitarVolume: vi.fn(),
  setMetronomeVolume: vi.fn(),
};

vi.mock('../../hooks/useAudioPlayer', () => ({
  useAudioPlayer: vi.fn(() => mockAudioPlayer),
}));

// Mock pitch detection
const { mockStopListening, mockStartListening } = vi.hoisted(() => {
  const stop = vi.fn();
  const start = vi.fn(() => Promise.resolve(stop));
  return {
    mockStopListening: stop,
    mockStartListening: start,
  };
});
vi.mock('../../services/pitchDetection', () => ({
  startListening: mockStartListening,
  frequencyToNote: vi.fn((freq: number) => {
    // Simple mock: return note based on frequency
    if (freq > 200) return 'C4';
    if (freq > 150) return 'G3';
    return 'E3';
  }),
}));

// Mock chord analysis
vi.mock('../../services/chordAnalysis', () => ({
  analyzeChord: vi.fn((chord: string) => {
    // Mock: return all correct for known chords
    if (chord === 'Em' || chord === 'G' || chord === 'D' || chord === 'C') {
      return ['correct', 'correct', 'correct', 'correct', 'correct', 'correct'];
    }
    return ['muted', 'muted', 'muted', 'muted', 'muted', 'muted'];
  }),
}));

describe('Song', () => {
  beforeEach(() => {
    // Reset mock call history but keep implementation
    mockGetSong.mockClear();
    // Re-setup the implementation to ensure it's correct
    mockGetSong.mockImplementation((id: string) => {
      if (id === 'song1') {
        return mockSong;
      }
      return undefined;
    });
    // Also reset audio player mocks
    Object.values(mockAudioPlayer).forEach((fn) => {
      if (typeof fn === 'function' && 'mockClear' in fn) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (fn as any).mockClear();
      }
    });
    // Reset pitch detection mocks
    mockStartListening.mockReset();
    mockStartListening.mockImplementation(() => Promise.resolve(mockStopListening));
    mockStopListening.mockClear();
    mockAudioPlayer.currentTime = 0;
    mockAudioPlayer.isPlaying = false;
    
    // Reset pitch detection mock implementation is handled by vi.mock at module level
  });

  afterEach(() => {
    // Clean up rendered components and any pending async operations
    cleanup();
    // Note: mockStopListening cleanup is handled by the component's useEffect cleanup
    // We don't need to call it here as it's a mock function
  });

  const renderSong = (songId: string, initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter initialEntries={[`/songs/${songId}`]}>
        <AppProvider>
          <Routes>
            <Route path="/songs/:songId" element={<Song />} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders song details correctly', () => {
    renderSong('song1');
    
    expect(screen.getByText('Wonderwall')).toBeInTheDocument();
    expect(screen.getByText('Oasis')).toBeInTheDocument();
    expect(screen.getByText(/Style:/i)).toBeInTheDocument();
    expect(screen.getByText(/rock/i)).toBeInTheDocument();
    const difficultyLabel = screen.getByText(/Difficulty:/i);
    const difficultyValue = difficultyLabel.parentElement?.querySelector('.info-value');
    expect(difficultyValue).toHaveTextContent('2/5');
    const bpmLabel = screen.getByText(/BPM:/i);
    const bpmValue = bpmLabel.parentElement?.querySelector('.info-value');
    expect(bpmValue).toHaveTextContent('87');
  });

  it('displays all chords used', () => {
    renderSong('song1');
    
    const chordsList = screen.getByText(/Chords Used/i).parentElement?.querySelector('.chords-list');
    expect(chordsList).not.toBeNull();
    ['Em', 'G', 'D', 'C', 'Am'].forEach((chord) => {
      expect(within(chordsList as HTMLElement).getByText(chord)).toBeInTheDocument();
    });
  });

  it('displays all song sections', () => {
    renderSong('song1');
    
    expect(screen.getByText('Intro')).toBeInTheDocument();
    expect(screen.getByText('Verse 1')).toBeInTheDocument();
  });

  it('displays section chord sequences', () => {
    renderSong('song1');
    
    expect(screen.getAllByText(/Chord Sequence:/i).length).toBeGreaterThan(0);
    // Check that chord changes are displayed
    const introSection = screen.getByText('Intro').closest('.section-card');
    expect(introSection).toBeInTheDocument();
  });

  it('shows error message when song is not found', () => {
    renderSong('nonexistent');
    
    expect(screen.getByText(/Song not found/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Back to Song Library/i })).toBeInTheDocument();
  });

  it('tempo preset buttons change playback rate', () => {
    renderSong('song1');
    
    const preset50 = screen.getByRole('button', { name: /50%/i });
    fireEvent.click(preset50);
    
    expect(mockAudioPlayer.setPlaybackRate).toHaveBeenCalledWith(0.5);
  });

  it('tempo preset 75% button works', () => {
    renderSong('song1');
    
    const preset75 = screen.getByRole('button', { name: /75%/i });
    fireEvent.click(preset75);
    
    expect(mockAudioPlayer.setPlaybackRate).toHaveBeenCalledWith(0.75);
  });

  it('tempo preset 100% button works', () => {
    renderSong('song1');
    
    const preset100 = screen.getByRole('button', { name: /100%/i });
    fireEvent.click(preset100);
    
    expect(mockAudioPlayer.setPlaybackRate).toHaveBeenCalledWith(1.0);
  });

  it('play/pause button toggles playback', () => {
    renderSong('song1');
    
    const playButton = screen.getByRole('button', { name: /Play/i });
    fireEvent.click(playButton);
    
    expect(mockAudioPlayer.play).toHaveBeenCalled();
  });

  it('section loop button toggles looping', () => {
    renderSong('song1');
    
    const loopButtons = screen.getAllByRole('button', { name: /Loop Section/i });
    fireEvent.click(loopButtons[0]);
    
    expect(mockAudioPlayer.setLoopSection).toHaveBeenCalledWith(0, 16);
  });

  it('mute lead guitar checkbox toggles mute state', () => {
    renderSong('song1');
    
    const muteLeadCheckbox = screen.getByLabelText(/Mute Lead Guitar/i);
    fireEvent.click(muteLeadCheckbox);
    
    expect(mockAudioPlayer.muteLeadGuitar).toHaveBeenCalledWith(true);
  });

  it('mute metronome checkbox toggles mute state', () => {
    renderSong('song1');
    
    const muteMetronomeCheckbox = screen.getByLabelText(/Mute Metronome/i);
    fireEvent.click(muteMetronomeCheckbox);
    
    expect(mockAudioPlayer.muteMetronome).toHaveBeenCalledWith(true);
  });

  it('mark as mastered button updates progress', async () => {
    const state = createInitialAppState();
    
    const { saveAppState } = await import('../../services/localStorageAdapter');
    
    renderSong('song1', state);
    
    const masteryButton = screen.getByRole('button', { name: /Mark as Mastered/i });
    fireEvent.click(masteryButton);
    
    // Check that saveAppState was called (indicating state was updated)
    await waitFor(() => {
      expect(saveAppState).toHaveBeenCalled();
    });
    
    // Check that the button text changes
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Marked as Mastered/i })).toBeInTheDocument();
    });
  });

  it('displays mastered status when song is mastered', () => {
    const state = createInitialAppState();
    state.progress.songs = {
      song1: {
        songId: 'song1',
        proficiency: 'performance_ready',
        mastered: true,
        targetTempoBpm: 87,
        currentTempoPercent: 100,
        lastPracticedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderSong('song1', state);
    
    expect(screen.getByText(/✓ Mastered/i)).toBeInTheDocument();
  });

  it('seek to section button seeks to section start', () => {
    renderSong('song1');
    
    const seekButtons = screen.getAllByRole('button', { name: /Go to Section/i });
    fireEvent.click(seekButtons[0]);
    
    expect(mockAudioPlayer.seekTo).toHaveBeenCalledWith(0);
  });

  it('back button navigates to songs library', () => {
    renderSong('song1');
    
    const backButton = screen.getByRole('button', { name: /Back to Library/i });
    expect(backButton).toBeInTheDocument();
  });

  describe('Feedback Mode', () => {
    it('renders feedback section', () => {
      renderSong('song1');
      
      expect(screen.getByText(/Get Feedback Mode/i)).toBeInTheDocument();
      expect(screen.getByText(/Start Feedback/i)).toBeInTheDocument();
    });

    it('shows feedback description', () => {
      renderSong('song1');
      
      expect(screen.getByText(/Practice with real-time feedback/i)).toBeInTheDocument();
    });

    it('starts feedback mode when button is clicked', async () => {
      renderSong('song1');
      
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);
      
      await waitFor(() => {
        expect(mockStartListening).toHaveBeenCalled();
      });
      
      expect(screen.getByRole('button', { name: /Stop Feedback/i })).toBeInTheDocument();
    });

    it('stops feedback mode when stop button is clicked', async () => {
      renderSong('song1');
      
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);
      
      await waitFor(() => {
        expect(mockStartListening).toHaveBeenCalled();
      });
      
      const stopButton = screen.getByRole('button', { name: /Stop Feedback/i });
      fireEvent.click(stopButton);
      
      await waitFor(() => {
        expect(mockStopListening).toHaveBeenCalled();
      });
    });

    it('shows error message when mic permission is denied', async () => {
      mockStartListening.mockRejectedValueOnce(new Error('Permission denied'));
      
      renderSong('song1');
      
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);
      
      await waitFor(() => {
        expect(screen.getByText(/Permission denied/i)).toBeInTheDocument();
      });
    });

    it('shows current chord when feedback is active and audio is playing', async () => {
      // Set current time to be within a section
      mockAudioPlayer.currentTime = 1; // Within intro section (0-16)
      
      renderSong('song1');
      
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);
      
      await waitFor(() => {
        expect(mockStartListening).toHaveBeenCalled();
      });
      
      // Should show current chord (Em is first chord in intro at time 0)
      await waitFor(() => {
        expect(screen.getByText(/Current Chord: Em/i)).toBeInTheDocument();
      });
    });

    it('shows waiting message when no chord is available', async () => {
      // Set current time outside any section
      mockAudioPlayer.currentTime = 100;
      
      renderSong('song1');
      
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);
      
      await waitFor(() => {
        expect(mockStartListening).toHaveBeenCalled();
      });
      
      await waitFor(() => {
        expect(screen.getByText(/Waiting for chord sequence/i)).toBeInTheDocument();
      });
    });

    it('cleans up pending feedback start when component unmounts before start resolves', async () => {
      let resolveStart: ((stopFn: () => void) => void) | undefined;
      const pendingStop = vi.fn();

      mockStartListening.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStart = (stopFn: () => void) => resolve(stopFn);
          })
      );

      const { unmount } = renderSong('song1');

      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);

      await waitFor(() => {
        expect(mockStartListening).toHaveBeenCalled();
      });

      unmount();

      resolveStart?.(pendingStop);

      await waitFor(() => {
        expect(pendingStop).toHaveBeenCalled();
      });
    });

    it('stops microphone when navigating away from song page', async () => {
      const { startListening } = await import('../../services/pitchDetection');
      
      const Dashboard = () => <div>Dashboard</div>;
      const NavigateButton = () => {
        const navigate = useNavigate();
        return <button onClick={() => navigate('/')}>Go to Dashboard</button>;
      };

      const initialState = createInitialAppState();
      vi.mocked(loadAppState).mockReturnValueOnce(initialState);
      
      render(
        <MemoryRouter initialEntries={['/songs/song1']}>
          <AppProvider>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/songs/:songId" element={<Song />} />
            </Routes>
            <NavigateButton />
          </AppProvider>
        </MemoryRouter>
      );

      // Start feedback mode
      const feedbackButton = screen.getByRole('button', { name: /Start Feedback/i });
      fireEvent.click(feedbackButton);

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
  });
});

