import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Songs from '../Songs';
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
vi.mock('../../services/contentService', () => ({
  getSongs: vi.fn(() => [
    {
      id: 'song1',
      title: 'Wonderwall',
      artist: 'Oasis',
      style: 'rock',
      difficulty: 2,
      requiredSkills: ['basic_chords'],
      chordsUsed: ['Em', 'G', 'D', 'C'],
      bpm: 87,
      sections: [],
    },
    {
      id: 'song2',
      title: 'Blackbird',
      artist: 'The Beatles',
      style: 'pop',
      difficulty: 4,
      requiredSkills: ['fingerpicking'],
      chordsUsed: ['G', 'Am', 'C', 'D'],
      bpm: 94,
      sections: [],
    },
    {
      id: 'song3',
      title: 'Smoke on the Water',
      artist: 'Deep Purple',
      style: 'rock',
      difficulty: 1,
      requiredSkills: ['power_chords'],
      chordsUsed: ['G5', 'Bb5', 'C5'],
      bpm: 112,
      sections: [],
    },
  ]),
}));

describe('Songs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderSongs = (initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter>
        <AppProvider>
          <Songs />
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the song library header', () => {
    renderSongs();
    expect(screen.getByText(/Song Library/i)).toBeInTheDocument();
  });

  it('renders all songs by default', () => {
    renderSongs();
    expect(screen.getByText('Wonderwall')).toBeInTheDocument();
    expect(screen.getByText('Blackbird')).toBeInTheDocument();
    expect(screen.getByText('Smoke on the Water')).toBeInTheDocument();
  });

  it('filters songs by difficulty', () => {
    renderSongs();
    
    // Click difficulty 2
    const difficultyButton = screen.getByRole('button', { name: '2' });
    fireEvent.click(difficultyButton);

    expect(screen.getByText('Wonderwall')).toBeInTheDocument();
    expect(screen.queryByText('Blackbird')).not.toBeInTheDocument();
    expect(screen.queryByText('Smoke on the Water')).not.toBeInTheDocument();
  });

  it('filters songs by style', () => {
    renderSongs();
    
    // Click "Rock" style filter
    const rockButton = screen.getByRole('button', { name: 'Rock' });
    fireEvent.click(rockButton);

    expect(screen.getByText('Wonderwall')).toBeInTheDocument();
    expect(screen.getByText('Smoke on the Water')).toBeInTheDocument();
    expect(screen.queryByText('Blackbird')).not.toBeInTheDocument();
  });

  it('filters songs by artist search', () => {
    renderSongs();
    
    const artistInput = screen.getByPlaceholderText(/Search by artist/i);
    fireEvent.change(artistInput, { target: { value: 'Beatles' } });

    expect(screen.getByText('Blackbird')).toBeInTheDocument();
    expect(screen.queryByText('Wonderwall')).not.toBeInTheDocument();
    expect(screen.queryByText('Smoke on the Water')).not.toBeInTheDocument();
  });

  it('filters songs by chord search', () => {
    renderSongs();
    
    const chordInput = screen.getByPlaceholderText(/Search by chord/i);
    fireEvent.change(chordInput, { target: { value: 'G5' } });

    expect(screen.getByText('Smoke on the Water')).toBeInTheDocument();
    expect(screen.queryByText('Wonderwall')).not.toBeInTheDocument();
    expect(screen.queryByText('Blackbird')).not.toBeInTheDocument();
  });

  it('sorts songs by title', () => {
    renderSongs();
    
    const sortSelect = screen.getByRole('combobox');
    fireEvent.change(sortSelect, { target: { value: 'title' } });

    const songCards = screen.getAllByRole('link');
    // Check that songs are in alphabetical order
    expect(songCards[0]).toHaveAttribute('href', '/songs/song2'); // Blackbird
    expect(songCards[1]).toHaveAttribute('href', '/songs/song3'); // Smoke on the Water
    expect(songCards[2]).toHaveAttribute('href', '/songs/song1'); // Wonderwall
  });

  it('sorts songs by difficulty', () => {
    renderSongs();
    
    const sortSelect = screen.getByRole('combobox');
    fireEvent.change(sortSelect, { target: { value: 'difficulty' } });

    const songCards = screen.getAllByRole('link');
    // Check that songs are sorted by difficulty (ascending)
    expect(songCards[0]).toHaveAttribute('href', '/songs/song3'); // Difficulty 1
    expect(songCards[1]).toHaveAttribute('href', '/songs/song1'); // Difficulty 2
    expect(songCards[2]).toHaveAttribute('href', '/songs/song2'); // Difficulty 4
  });

  it('shows mastered badge for mastered songs', () => {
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

    renderSongs(state);
    
    const wonderwallCard = screen.getByText('Wonderwall').closest('a');
    expect(wonderwallCard).toHaveClass('mastered');
    expect(screen.getByTitle('Mastered')).toBeInTheDocument();
  });

  it('shows correct results count', () => {
    renderSongs();
    expect(screen.getByText(/Showing 3 of 3 songs/i)).toBeInTheDocument();
  });

  it('shows empty state when no songs match filters', () => {
    renderSongs();
    
    const chordInput = screen.getByPlaceholderText(/Search by chord/i);
    fireEvent.change(chordInput, { target: { value: 'X999' } });

    expect(screen.getByText(/No songs match your filters/i)).toBeInTheDocument();
  });

  it('song cards link to correct song detail pages', () => {
    renderSongs();
    
    const wonderwallCard = screen.getByText('Wonderwall').closest('a');
    expect(wonderwallCard).toHaveAttribute('href', '/songs/song1');
  });

  it('displays song metadata correctly', () => {
    renderSongs();
    
    expect(screen.getByText('Wonderwall')).toBeInTheDocument();
    expect(screen.getByText('Oasis')).toBeInTheDocument();
    expect(screen.getByText(/Difficulty: 2\/5/i)).toBeInTheDocument();
    // Multiple songs have "rock" style, so use getAllByText
    const rockElements = screen.getAllByText('rock');
    expect(rockElements.length).toBeGreaterThan(0);
  });
});

