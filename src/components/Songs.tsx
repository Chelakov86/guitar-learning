import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getSongs } from '../services/contentService';
import type { Song } from '../types/content';
import './Songs.css';

type SortOption = 'difficulty' | 'title';
type StyleFilter = Song['style'] | 'all';

export default function Songs() {
  const { appState } = useAppContext();
  const allSongs = getSongs();

  // Filter state
  const [difficultyFilter, setDifficultyFilter] = useState<number | null>(null);
  const [styleFilters, setStyleFilters] = useState<Set<StyleFilter>>(new Set(['all']));
  const [artistSearch, setArtistSearch] = useState('');
  const [chordSearch, setChordSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('title');

  // Get mastered songs from progress
  const masteredSongIds = useMemo(() => {
    return new Set(
      Object.values(appState.progress.songs)
        .filter((song) => song.mastered || song.proficiency === 'performance_ready')
        .map((song) => song.songId)
    );
  }, [appState.progress.songs]);

  // Filter and sort songs
  const filteredSongs = useMemo(() => {
    let filtered = [...allSongs];

    // Filter by difficulty
    if (difficultyFilter !== null) {
      filtered = filtered.filter((song) => song.difficulty === difficultyFilter);
    }

    // Filter by style
    if (!styleFilters.has('all')) {
      filtered = filtered.filter((song) => styleFilters.has(song.style));
    }

    // Filter by artist (case-insensitive search)
    if (artistSearch.trim()) {
      const searchLower = artistSearch.toLowerCase();
      filtered = filtered.filter((song) =>
        song.artist.toLowerCase().includes(searchLower)
      );
    }

    // Filter by chord (case-insensitive search)
    if (chordSearch.trim()) {
      const searchLower = chordSearch.toLowerCase();
      filtered = filtered.filter((song) =>
        song.chordsUsed.some((chord) => chord.toLowerCase().includes(searchLower))
      );
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'difficulty') {
        return a.difficulty - b.difficulty;
      } else {
        return a.title.localeCompare(b.title);
      }
    });

    return filtered;
  }, [allSongs, difficultyFilter, styleFilters, artistSearch, chordSearch, sortBy]);

  // Toggle style filter
  const toggleStyleFilter = (style: StyleFilter) => {
    const newFilters = new Set(styleFilters);
    if (style === 'all') {
      newFilters.clear();
      newFilters.add('all');
    } else {
      newFilters.delete('all');
      if (newFilters.has(style)) {
        newFilters.delete(style);
        if (newFilters.size === 0) {
          newFilters.add('all');
        }
      } else {
        newFilters.add(style);
      }
    }
    setStyleFilters(newFilters);
  };

  // Get unique styles from all songs
  const availableStyles = useMemo(() => {
    const styles = new Set<Song['style']>();
    allSongs.forEach((song) => styles.add(song.style));
    return Array.from(styles).sort();
  }, [allSongs]);

  return (
    <div className="page-shell songs-page">
      <header className="page-header songs-header">
        <p className="page-eyebrow">Repertoire</p>
        <h1>Song Library 🎸</h1>
        <p className="page-subtitle">Browse and practice your favorite songs.</p>
      </header>

      <section className="surface-card songs-filters">
        <div className="filter-group">
          <label className="filter-label">Difficulty</label>
          <div className="difficulty-filter">
            <button
              className={`difficulty-chip ${difficultyFilter === null ? 'active' : ''}`}
              onClick={() => setDifficultyFilter(null)}
            >
              All
            </button>
            {[1, 2, 3, 4, 5].map((level) => (
              <button
                key={level}
                className={`difficulty-chip ${difficultyFilter === level ? 'active' : ''}`}
                onClick={() => setDifficultyFilter(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Style</label>
          <div className="style-filter">
            <button
              className={`style-chip ${styleFilters.has('all') ? 'active' : ''}`}
              onClick={() => toggleStyleFilter('all')}
            >
              All
            </button>
            {availableStyles.map((style) => (
              <button
                key={style}
                className={`style-chip ${styleFilters.has(style) ? 'active' : ''}`}
                onClick={() => toggleStyleFilter(style)}
              >
                {style.charAt(0).toUpperCase() + style.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Artist</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by artist..."
            value={artistSearch}
            onChange={(e) => setArtistSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Chords</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by chord (e.g., Am, G)..."
            value={chordSearch}
            onChange={(e) => setChordSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="title">Title</option>
            <option value="difficulty">Difficulty</option>
          </select>
        </div>
      </section>

      <div className="songs-results-count surface-card">
        Showing {filteredSongs.length} of {allSongs.length} songs
      </div>

      <section className="songs-grid">
        {filteredSongs.length === 0 ? (
          <div className="empty-state">No songs match your filters</div>
        ) : (
          filteredSongs.map((song) => {
            const isMastered = masteredSongIds.has(song.id);
            return (
              <Link
                key={song.id}
                to={`/songs/${song.id}`}
                className={`song-card ${isMastered ? 'mastered' : ''}`}
              >
                <div className="song-card-header">
                  <h3 className="song-card-title">{song.title}</h3>
                  {isMastered && (
                    <span className="mastered-badge" title="Mastered">
                      ✓
                    </span>
                  )}
                </div>
                <p className="song-card-artist">{song.artist}</p>
                <div className="song-card-meta">
                  <span className="song-style">{song.style}</span>
                  <span className="song-difficulty">Difficulty: {song.difficulty}/5</span>
                </div>
                <div className="song-card-chords">
                  <span className="chords-label">Chords:</span>
                  <div className="chords-list">
                    {song.chordsUsed.slice(0, 5).map((chord) => (
                      <span key={chord} className="chord-tag">
                        {chord}
                      </span>
                    ))}
                    {song.chordsUsed.length > 5 && (
                      <span className="chord-tag">+{song.chordsUsed.length - 5}</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </section>
    </div>
  );
}
