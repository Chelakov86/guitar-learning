import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getSong } from '../services/contentService';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { startListening, frequencyToNote } from '../services/pitchDetection';
import { analyzeChord, type StringState } from '../services/chordAnalysis';
import ChordDiagram from './ChordDiagram';
import './Song.css';

export default function Song() {
  const { songId } = useParams<{ songId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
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
  
  // Feedback mode state
  const [isFeedbackModeActive, setIsFeedbackModeActive] = useState(false);
  const [micPermissionError, setMicPermissionError] = useState<string | null>(null);
  const [currentChord, setCurrentChord] = useState<string | null>(null);
  const initialStringStates = useMemo<StringState[]>(() => ['muted', 'muted', 'muted', 'muted', 'muted', 'muted'], []);
  const [stringStates, setStringStates] = useState<StringState[]>(initialStringStates);
  const [accuracy, setAccuracy] = useState<number>(0);
  const stopListeningRef = useRef<(() => void) | null>(null);
  const feedbackRequestIdRef = useRef(0);
  const accuracyHistoryRef = useRef<number[]>([]);
  const isMountedRef = useRef(true);
  const currentPathRef = useRef(location.pathname);

  const cancelFeedbackMode = useCallback(() => {
    feedbackRequestIdRef.current += 1;
    if (stopListeningRef.current) {
      stopListeningRef.current();
      stopListeningRef.current = null;
    }
  }, []);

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

  // Get current expected chord based on audio time
  const getCurrentChord = useCallback((): string | null => {
    if (!song) return null;

    const currentTime = audioPlayer.currentTime;

    // Find the section that contains the current time
    const currentSection = song.sections.find(
      (section) => currentTime >= section.startTime && currentTime < section.endTime
    );

    if (!currentSection || currentSection.chordSequence.length === 0) {
      return null;
    }

    // Calculate time within the section
    const timeInSection = currentTime - currentSection.startTime;

    // Find the current chord based on chord sequence
    let currentChord: string | null = null;
    for (let i = currentSection.chordSequence.length - 1; i >= 0; i--) {
      const chordChange = currentSection.chordSequence[i];
      if (timeInSection >= chordChange.time) {
        currentChord = chordChange.chord;
        break;
      }
    }

    // If no chord found, use the first chord in the sequence
    if (!currentChord && currentSection.chordSequence.length > 0) {
      currentChord = currentSection.chordSequence[0].chord;
    }

    return currentChord;
  }, [song, audioPlayer.currentTime]);

  // Update current chord when audio time changes
  // Use useMemo to derive current chord instead of setState in effect
  const derivedCurrentChord = useMemo(() => {
    if (isFeedbackModeActive && song) {
      return getCurrentChord();
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFeedbackModeActive, song, getCurrentChord, audioPlayer.currentTime]);
  
  useEffect(() => {
    setCurrentChord(derivedCurrentChord);
  }, [derivedCurrentChord]);

  // Handle feedback mode toggle
  const toggleFeedbackMode = useCallback(async () => {
    if (isFeedbackModeActive) {
      // Stop feedback mode
      cancelFeedbackMode();
      setIsFeedbackModeActive(false);
      setMicPermissionError(null);
      setStringStates([...initialStringStates]);
      setAccuracy(0);
      accuracyHistoryRef.current = [];
    } else {
      // Start feedback mode
      setMicPermissionError(null);
      const requestId = feedbackRequestIdRef.current;
      try {
        const stopFn = await startListening((frequencies: number[]) => {
          // Don't process if component is unmounted or request was cancelled
          if (!isMountedRef.current || feedbackRequestIdRef.current !== requestId) {
            return;
          }
          // Convert frequencies to note names
          const detectedNotes = frequencies
            .map((freq) => frequencyToNote(freq))
            .filter((note) => note !== '');

          // Get current expected chord
          const expectedChord = getCurrentChord();
          if (expectedChord) {
            // Analyze chord
            const states = analyzeChord(expectedChord, detectedNotes);
            setStringStates(states);

            // Calculate accuracy (percentage of correct strings)
            const correctCount = states.filter((s) => s === 'correct').length;
            const totalCount = states.filter((s) => s !== 'muted').length;
            const currentAccuracy = totalCount > 0 ? (correctCount / totalCount) * 100 : 0;

            // Update rolling average
            accuracyHistoryRef.current.push(currentAccuracy);
            if (accuracyHistoryRef.current.length > 10) {
              accuracyHistoryRef.current.shift();
            }
            const avgAccuracy =
              accuracyHistoryRef.current.reduce((sum, acc) => sum + acc, 0) /
              accuracyHistoryRef.current.length;
            setAccuracy(Math.round(avgAccuracy));
          }
        });

        if (feedbackRequestIdRef.current !== requestId || !isMountedRef.current) {
          stopFn();
          return;
        }

        stopListeningRef.current = stopFn;
        setIsFeedbackModeActive(true);
      } catch (error) {
        if (feedbackRequestIdRef.current !== requestId || !isMountedRef.current) {
          return;
        }
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'Failed to access microphone. Please check your browser permissions.';
        setMicPermissionError(errorMessage);
        setIsFeedbackModeActive(false);
      }
    }
  }, [isFeedbackModeActive, getCurrentChord, cancelFeedbackMode, initialStringStates]);

  // Cleanup function - idempotent, can be called multiple times safely
  const cleanupFeedbackMode = useCallback(() => {
    if (!isMountedRef.current && !stopListeningRef.current) {
      // Already cleaned up
      return;
    }
    isMountedRef.current = false;
    feedbackRequestIdRef.current += 1;
    if (stopListeningRef.current) {
      const stopFn = stopListeningRef.current;
      stopListeningRef.current = null;
      // Call stop function synchronously - this stops the microphone stream
      try {
        stopFn();
      } catch (error) {
        // Ignore errors during cleanup
        console.warn('Error stopping microphone in Song component:', error);
      }
    }
    setIsFeedbackModeActive(false);
  }, []);

  // Initialize and cleanup on mount/unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      cleanupFeedbackMode();
    };
  }, [cleanupFeedbackMode]);

  // Track current pathname and cleanup when route changes
  useEffect(() => {
    const previousPath = currentPathRef.current;
    currentPathRef.current = location.pathname;
    
    // If we navigated away from the song page, cleanup immediately
    // (but not on initial mount when previousPath === currentPath)
    if (previousPath.startsWith('/songs/') && !location.pathname.startsWith('/songs/')) {
      cleanupFeedbackMode();
    }
    
    return () => {
      // Cleanup on unmount
      cleanupFeedbackMode();
    };
  }, [location.pathname, cleanupFeedbackMode]);

    if (!song) {
      return (
        <div className="page-shell song-page">
          <div className="song-error surface-card">
            <h2>Song not found</h2>
            <button onClick={() => navigate('/songs')} className="back-button">
              Back to Song Library
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="page-shell song-page">
        <header className="page-header song-header">
        <button onClick={() => navigate('/songs')} className="back-button">
          ← Back to Library
        </button>
        <div className="song-title-section">
          <h1>{song.title}</h1>
          <p className="song-artist">{song.artist}</p>
        </div>
      </header>

      {/* Song Info */}
        <section className="song-info surface-card">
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
        <section className="audio-player-section surface-card">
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
        <section className="sections-section surface-card">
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

      {/* Get Feedback Mode */}
        <section className="feedback-section surface-card">
        <h2>Get Feedback Mode</h2>
        <p className="feedback-description">
          Practice with real-time feedback on your chord accuracy. Your microphone will analyze
          the notes you play and show which strings are correct (green) or incorrect (red).
        </p>

        <div className="feedback-controls">
          <button
            className={`feedback-toggle-button ${isFeedbackModeActive ? 'active' : ''}`}
            onClick={toggleFeedbackMode}
            disabled={!song}
          >
            {isFeedbackModeActive ? '🛑 Stop Feedback' : '🎤 Start Feedback'}
          </button>

          {micPermissionError && (
            <div className="feedback-error">
              <p>⚠️ {micPermissionError}</p>
              <p className="error-hint">
                Please allow microphone access in your browser settings and try again. You can
                still practice with the backing track without feedback.
              </p>
            </div>
          )}

          {isFeedbackModeActive && (
            <div className="feedback-display">
              {currentChord ? (
                <>
                  <div className="current-chord-info">
                    <h3>Current Chord: {currentChord}</h3>
                    <div className="accuracy-display">
                      Accuracy: {accuracy}%
                    </div>
                  </div>
                  <ChordDiagram
                    chordName={currentChord}
                    stringStates={stringStates}
                    leftHanded={appState.settings.leftHandedMode}
                  />
                </>
              ) : (
                <div className="no-chord-message">
                  <p>Waiting for chord sequence...</p>
                  <p className="hint">Start playing the backing track to see chord feedback.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Mark as Mastered */}
        <section className="mastery-section surface-card">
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
