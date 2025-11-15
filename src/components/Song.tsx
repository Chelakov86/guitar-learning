import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getSong } from '../services/contentService';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import './Song.css';

export default function Song() {
  const { songId } = useParams<{ songId: string }>();
  const navigate = useNavigate();
  const { appState, setAppState } = useAppContext();
  const song = songId ? getSong(songId) : undefined;

  // Audio player - using a placeholder URL since we don't have actual audio files
  // In a real implementation, this would come from the song data or a CDN
  const audioPlayer = useAudioPlayer(
    song ? `https://example.com/backing-tracks/${song.id}.mp3` : null
  );

  // Local state
  const [loopingSectionId, setLoopingSectionId] = useState<string | null>(null);
  const [muteLeadGuitar, setMuteLeadGuitar] = useState(false);
  const [muteMetronome, setMuteMetronome] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  // Get song progress
  const songProgress = song ? appState.progress.songs[song.id] : undefined;
  const isMastered = songProgress?.mastered || songProgress?.proficiency === 'performance_ready' || false;

  // Update audio player when mute states change
  useEffect(() => {
    audioPlayer.muteLeadGuitar(muteLeadGuitar);
  }, [muteLeadGuitar, audioPlayer]);

  useEffect(() => {
    audioPlayer.muteMetronome(muteMetronome);
  }, [muteMetronome, audioPlayer]);

  // Update playback rate when it changes
  useEffect(() => {
    audioPlayer.setPlaybackRate(playbackRate);
  }, [playbackRate, audioPlayer]);

  // Handle section looping
  const toggleSectionLoop = (sectionId: string) => {
    if (!song) return;

    const section = song.sections.find((s) => s.id === sectionId);
    if (!section) return;

    if (loopingSectionId === sectionId) {
      // Disable loop
      setLoopingSectionId(null);
      audioPlayer.setLoopSection(section.startTime, null);
    } else {
      // Enable loop for this section
      setLoopingSectionId(sectionId);
      audioPlayer.setLoopSection(section.startTime, section.endTime);
    }
  };

  // Handle tempo preset buttons
  const handleTempoPreset = (rate: number) => {
    setPlaybackRate(rate);
  };

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Mark song as mastered
  const handleMarkMastered = () => {
    if (!song) return;

    setAppState((prev) => {
      const newState = { ...prev };
      const existingProgress = newState.progress.songs[song.id];

      newState.progress.songs[song.id] = {
        ...existingProgress,
        songId: song.id,
        proficiency: 'performance_ready',
        mastered: true,
        targetTempoBpm: song.bpm,
        currentTempoPercent: 100,
        lastPracticedAt: new Date().toISOString(),
      };

      return newState;
    });
  };

  // Seek to section start
  const seekToSection = (startTime: number) => {
    audioPlayer.seekTo(startTime);
  };

  if (!song) {
    return (
      <div className="song-page">
        <div className="song-error">
          <h2>Song not found</h2>
          <button onClick={() => navigate('/songs')} className="back-button">
            Back to Song Library
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="song-page">
      <header className="song-header">
        <button onClick={() => navigate('/songs')} className="back-button">
          ← Back to Library
        </button>
        <div className="song-title-section">
          <h1>{song.title}</h1>
          <p className="song-artist">{song.artist}</p>
        </div>
      </header>

      {/* Song Info */}
      <section className="song-info">
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Style:</span>
            <span className="info-value">{song.style}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Difficulty:</span>
            <span className="info-value">{song.difficulty}/5</span>
          </div>
          <div className="info-item">
            <span className="info-label">BPM:</span>
            <span className="info-value">{song.bpm}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Status:</span>
            <span className={`info-value ${isMastered ? 'mastered' : ''}`}>
              {isMastered ? '✓ Mastered' : songProgress?.proficiency || 'Not Started'}
            </span>
          </div>
        </div>

        <div className="chords-section">
          <h3>Chords Used</h3>
          <div className="chords-list">
            {song.chordsUsed.map((chord) => (
              <span key={chord} className="chord-badge">
                {chord}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Audio Player */}
      <section className="audio-player-section">
        <h2>Backing Track</h2>

        {/* Playback Controls */}
        <div className="playback-controls">
          <button
            className="play-pause-button"
            onClick={() => {
              if (audioPlayer.isPlaying) {
                audioPlayer.pause();
              } else {
                audioPlayer.play();
              }
            }}
            disabled={audioPlayer.isLoading || !!audioPlayer.error}
          >
            {audioPlayer.isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>

          <div className="time-display">
            <span>{formatTime(audioPlayer.currentTime)}</span>
            <span>/</span>
            <span>{formatTime(audioPlayer.duration)}</span>
          </div>

          <div className="progress-bar-container">
            <input
              type="range"
              className="progress-bar"
              min="0"
              max={audioPlayer.duration || 0}
              value={audioPlayer.currentTime}
              onChange={(e) => audioPlayer.seekTo(parseFloat(e.target.value))}
              disabled={audioPlayer.isLoading || !!audioPlayer.error}
            />
          </div>
        </div>

        {/* Tempo Presets */}
        <div className="tempo-presets">
          <h3>Tempo Presets</h3>
          <div className="preset-buttons">
            <button
              className={`preset-button ${playbackRate === 0.5 ? 'active' : ''}`}
              onClick={() => handleTempoPreset(0.5)}
            >
              50% ({Math.round(song.bpm * 0.5)} BPM)
            </button>
            <button
              className={`preset-button ${playbackRate === 0.75 ? 'active' : ''}`}
              onClick={() => handleTempoPreset(0.75)}
            >
              75% ({Math.round(song.bpm * 0.75)} BPM)
            </button>
            <button
              className={`preset-button ${playbackRate === 1.0 ? 'active' : ''}`}
              onClick={() => handleTempoPreset(1.0)}
            >
              100% ({song.bpm} BPM)
            </button>
          </div>
        </div>

        {/* Audio Mix Controls */}
        <div className="audio-mix">
          <h3>Audio Mix</h3>
          <div className="mix-controls">
            <label className="mix-control">
              <input
                type="checkbox"
                checked={muteLeadGuitar}
                onChange={(e) => setMuteLeadGuitar(e.target.checked)}
              />
              <span>Mute Lead Guitar</span>
            </label>
            <label className="mix-control">
              <input
                type="checkbox"
                checked={muteMetronome}
                onChange={(e) => setMuteMetronome(e.target.checked)}
              />
              <span>Mute Metronome</span>
            </label>
          </div>
        </div>

        {audioPlayer.error && (
          <div className="audio-error">
            Note: Audio playback requires actual audio files. {audioPlayer.error}
          </div>
        )}
      </section>

      {/* Sections */}
      <section className="sections-section">
        <h2>Song Sections</h2>
        <div className="sections-list">
          {song.sections.map((section) => {
            const isLooping = loopingSectionId === section.id;
            return (
              <div key={section.id} className="section-card">
                <div className="section-header">
                  <h3>{section.name}</h3>
                  <div className="section-actions">
                    <button
                      className="seek-button"
                      onClick={() => seekToSection(section.startTime)}
                    >
                      Go to Section
                    </button>
                    <button
                      className={`loop-button ${isLooping ? 'active' : ''}`}
                      onClick={() => toggleSectionLoop(section.id)}
                    >
                      {isLooping ? '🔄 Looping' : 'Loop Section'}
                    </button>
                  </div>
                </div>
                <div className="section-time">
                  {formatTime(section.startTime)} - {formatTime(section.endTime)}
                </div>
                <div className="section-chords">
                  <h4>Chord Sequence:</h4>
                  <div className="chord-sequence">
                    {section.chordSequence.map((chordChange, idx) => (
                      <div key={idx} className="chord-change">
                        <span className="chord-time">{formatTime(chordChange.time)}</span>
                        <span className="chord-name">{chordChange.chord}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mark as Mastered */}
      <section className="mastery-section">
        <button
          className={`mastery-button ${isMastered ? 'mastered' : ''}`}
          onClick={handleMarkMastered}
        >
          {isMastered ? '✓ Marked as Mastered' : 'Mark as Mastered'}
        </button>
      </section>
    </div>
  );
}
