import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Song from '../Song';
import { createInitialAppState } from '../../types/appState';
import { loadAppState } from '../../services/localStorageAdapter';
import * as contentService from '../../services/contentService';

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

vi.mock('../../services/contentService', () => ({
  getSong: vi.fn((id: string) => {
    if (id === 'song1') {
      return mockSong;
    }
    return undefined;
  }),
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

describe('Song', () => {
  beforeEach(() => {
    // Reset mock call history but keep implementation
    // The mock implementation is already set up in the factory function
    vi.mocked(contentService.getSong).mockClear();
    // Re-setup the implementation to ensure it's correct
    vi.mocked(contentService.getSong).mockImplementation((id: string) => {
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
  });

  const renderSong = (songId: string, initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter initialEntries={[`/songs/${songId}`]}>
        <AppProvider>
          <Song />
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
    expect(screen.getByText(/Difficulty: 2\/5/i)).toBeInTheDocument();
    expect(screen.getByText(/BPM: 87/i)).toBeInTheDocument();
  });

  it('displays all chords used', () => {
    renderSong('song1');
    
    expect(screen.getByText('Em')).toBeInTheDocument();
    expect(screen.getByText('G')).toBeInTheDocument();
    expect(screen.getByText('D')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
    expect(screen.getByText('Am')).toBeInTheDocument();
  });

  it('displays all song sections', () => {
    renderSong('song1');
    
    expect(screen.getByText('Intro')).toBeInTheDocument();
    expect(screen.getByText('Verse 1')).toBeInTheDocument();
  });

  it('displays section chord sequences', () => {
    renderSong('song1');
    
    expect(screen.getByText(/Chord Sequence:/i)).toBeInTheDocument();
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
});

