import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { startMetronome, calculateTapTempo, type TimeSignature } from '../services/metronomeEngine';
import './Metronome.css';

const TIME_SIGNATURES: TimeSignature[] = [
  { beatsPerBar: 2, beatUnit: 4 },
  { beatsPerBar: 3, beatUnit: 4 },
  { beatsPerBar: 4, beatUnit: 4 },
  { beatsPerBar: 6, beatUnit: 8 },
];

export default function Metronome() {
  const location = useLocation();
  const { appState } = useAppContext();
  const { metronomeSound, masterVolume } = appState.settings;

  const [bpm, setBpm] = useState(120);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>({ beatsPerBar: 4, beatUnit: 4 });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);

  const stopMetronomeRef = useRef<(() => void) | null>(null);
  const isMountedRef = useRef(true);
  const currentPathRef = useRef(location.pathname);
  const metronomeSessionIdRef = useRef(0);

  // Handle metronome tick
  const handleTick = useCallback((beatIndex: number) => {
    // Only update if component is mounted, still on metronome route, and session is current
    if (
      isMountedRef.current &&
      currentPathRef.current === '/metronome' &&
      metronomeSessionIdRef.current > 0
    ) {
      setCurrentBeat(beatIndex);
    }
  }, []);

  // Start/stop metronome
  const handleToggle = useCallback(() => {
    if (isPlaying) {
      // Stop
      if (stopMetronomeRef.current) {
        stopMetronomeRef.current();
        stopMetronomeRef.current = null;
      }
      metronomeSessionIdRef.current = 0;
      setIsPlaying(false);
      setCurrentBeat(0);
    } else {
      // Start
      const sessionId = ++metronomeSessionIdRef.current;
      const stop = startMetronome({
        bpm,
        timeSignature,
        sound: metronomeSound,
        volume: masterVolume,
        onTick: handleTick,
      });
      
      // Only set ref if component is still mounted and session is current
      if (isMountedRef.current && sessionId === metronomeSessionIdRef.current) {
        stopMetronomeRef.current = stop;
        setIsPlaying(true);
      } else {
        // Component unmounted or session invalid while starting, stop immediately
        stop();
      }
    }
  }, [isPlaying, bpm, timeSignature, metronomeSound, masterVolume, handleTick]);

  // Update metronome when settings change
  useEffect(() => {
    if (isPlaying && stopMetronomeRef.current && isMountedRef.current) {
      // Restart with new settings
      const sessionId = ++metronomeSessionIdRef.current;
      stopMetronomeRef.current();
      const stop = startMetronome({
        bpm,
        timeSignature,
        sound: metronomeSound,
        volume: masterVolume,
        onTick: handleTick,
      });
      
      // Only set ref if component is still mounted and session is current
      if (isMountedRef.current && sessionId === metronomeSessionIdRef.current) {
        stopMetronomeRef.current = stop;
      } else {
        stop();
      }
    }
  }, [isPlaying, bpm, timeSignature, metronomeSound, masterVolume, handleTick]);

  // Cleanup function - idempotent, can be called multiple times safely
  const cleanup = useCallback(() => {
    if (!isMountedRef.current && !stopMetronomeRef.current) {
      // Already cleaned up
      return;
    }
    isMountedRef.current = false;
    metronomeSessionIdRef.current = 0;
    if (stopMetronomeRef.current) {
      const stopFn = stopMetronomeRef.current;
      stopMetronomeRef.current = null;
      // Call stop function synchronously
      try {
        stopFn();
      } catch (error) {
        // Ignore errors during cleanup
        console.warn('Error stopping metronome:', error);
      }
    }
    setIsPlaying(false);
    setCurrentBeat(0);
  }, []);

  // Initialize and cleanup on mount/unmount
  useEffect(() => {
    isMountedRef.current = true;
    currentPathRef.current = location.pathname;
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // Track current pathname and cleanup when route changes
  useEffect(() => {
    const previousPath = currentPathRef.current;
    currentPathRef.current = location.pathname;
    
    // If we navigated away from /metronome, cleanup immediately
    // (but not on initial mount when previousPath === currentPath)
    if (previousPath === '/metronome' && location.pathname !== '/metronome') {
      cleanup();
    }
    
    return () => {
      // Cleanup on unmount
      cleanup();
    };
  }, [location.pathname, cleanup]);

  // Tempo controls
  const handleBpmChange = useCallback((newBpm: number) => {
    const clampedBpm = Math.max(40, Math.min(240, newBpm));
    setBpm(clampedBpm);
  }, []);

  const handleBpmIncrement = useCallback(() => {
    handleBpmChange(bpm + 1);
  }, [bpm, handleBpmChange]);

  const handleBpmDecrement = useCallback(() => {
    handleBpmChange(bpm - 1);
  }, [bpm, handleBpmChange]);

  // Tap tempo
  const handleTapTempo = useCallback(() => {
    const now = Date.now();
    const newTimestamps = [...tapTimestamps, now].slice(-5); // Keep last 5 taps
    setTapTimestamps(newTimestamps);

    if (newTimestamps.length >= 2) {
      const calculatedBpm = calculateTapTempo(newTimestamps);
      if (calculatedBpm > 0) {
        setBpm(calculatedBpm);
      }
    }
  }, [tapTimestamps]);

  // Time signature change
  const handleTimeSignatureChange = useCallback((sig: TimeSignature) => {
    setTimeSignature(sig);
    setCurrentBeat(0);
  }, []);

  return (
    <div className="metronome">
      <header className="metronome-header">
        <h1>Metronome</h1>
      </header>

      <div className="metronome-content">
        {/* Visual Beat Indicator */}
        <div className="beat-indicator">
          {Array.from({ length: timeSignature.beatsPerBar }, (_, i) => (
            <div
              key={i}
              className={`beat-circle ${i === currentBeat ? 'active' : ''} ${i === 0 ? 'accent' : ''}`}
            >
              {i === 0 && <span className="accent-mark">1</span>}
            </div>
          ))}
        </div>

        {/* Tempo Controls */}
        <div className="tempo-controls">
          <label htmlFor="bpm-input" className="tempo-label">
            Tempo (BPM)
          </label>
          <div className="tempo-input-group">
            <button
              type="button"
              className="tempo-button"
              onClick={handleBpmDecrement}
              disabled={isPlaying}
              aria-label="Decrease tempo"
            >
              −
            </button>
            <input
              id="bpm-input"
              type="number"
              className="tempo-input"
              value={bpm}
              onChange={(e) => {
                const value = parseInt(e.target.value, 10);
                if (!isNaN(value)) {
                  handleBpmChange(value);
                }
              }}
              min={40}
              max={240}
              disabled={isPlaying}
            />
            <button
              type="button"
              className="tempo-button"
              onClick={handleBpmIncrement}
              disabled={isPlaying}
              aria-label="Increase tempo"
            >
              +
            </button>
          </div>
        </div>

        {/* Tap Tempo Button */}
        <button
          type="button"
          className="tap-tempo-button"
          onClick={handleTapTempo}
          disabled={isPlaying}
        >
          Tap Tempo
        </button>

        {/* Time Signature Selector */}
        <div className="time-signature-controls">
          <label className="time-signature-label">Time Signature</label>
          <div className="time-signature-buttons">
            {TIME_SIGNATURES.map((sig) => (
              <button
                key={`${sig.beatsPerBar}/${sig.beatUnit}`}
                type="button"
                className={`time-signature-button ${
                  timeSignature.beatsPerBar === sig.beatsPerBar &&
                  timeSignature.beatUnit === sig.beatUnit
                    ? 'active'
                    : ''
                }`}
                onClick={() => handleTimeSignatureChange(sig)}
                disabled={isPlaying}
              >
                {sig.beatsPerBar}/{sig.beatUnit}
              </button>
            ))}
          </div>
        </div>

        {/* Start/Stop Button */}
        <button
          type="button"
          className={`start-stop-button ${isPlaying ? 'stop' : 'start'}`}
          onClick={handleToggle}
        >
          {isPlaying ? 'Stop' : 'Start'}
        </button>
      </div>
    </div>
  );
}
