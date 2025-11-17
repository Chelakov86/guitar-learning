import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import {
  startMetronome,
  calculateTapTempo,
  type TimeSignature,
} from "../services/metronomeEngine";
import "./Metronome.css";

const TEMPO_RANGE = {
  min: 40,
  max: 240,
};

const TEMPO_PRESETS = [
  { label: "Largo", description: "Slow & broad", bpm: 60 },
  { label: "Andante", description: "Walking tempo", bpm: 76 },
  { label: "Allegro", description: "Brisk & bright", bpm: 120 },
  { label: "Presto", description: "Very fast", bpm: 180 },
];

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
  const [timeSignature, setTimeSignature] = useState<TimeSignature>({
    beatsPerBar: 4,
    beatUnit: 4,
  });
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
      currentPathRef.current === "/metronome" &&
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
        console.warn("Error stopping metronome:", error);
      }
    }
    setIsPlaying(false);
    setCurrentBeat(0);
  }, []);

  // Initialize and cleanup on mount/unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // Track current pathname and cleanup when route changes
  useEffect(() => {
    const previousPath = currentPathRef.current;
    currentPathRef.current = location.pathname;

    // If we navigated away from /metronome, cleanup on the next animation frame
    if (previousPath === "/metronome" && location.pathname !== "/metronome") {
      // Defer cleanup to avoid synchronous setState in effect
      const timeoutId = setTimeout(() => {
        cleanup();
      }, 0);

      return () => {
        clearTimeout(timeoutId);
      };
    }

    return undefined;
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
    <div className="metronome-page">
      <header className="metronome-header">
        <div className="metronome-header-copy">
          <p className="eyebrow">Practice toolkit</p>
          <h1>Metronome</h1>
          <p className="lede">
            Lock in your time feel with a modern workspace that mirrors studio
            metronomes.
          </p>
        </div>
        <div className="meter-pill" aria-live="polite">
          <span className="meter-label">Current meter</span>
          <span className="meter-value">
            {timeSignature.beatsPerBar}/{timeSignature.beatUnit}
          </span>
        </div>
      </header>

      <div className="metronome-layout">
        <section className="metronome-hero" aria-live="polite">
          <div className="tempo-readout">
            <span className="tempo-readout-label">Tempo</span>
            <div className="tempo-readout-value">
              <span className="tempo-number">{bpm}</span>
              <span className="tempo-unit">BPM</span>
            </div>
            <p className="tempo-readout-helper">
              Adjust while playing—changes take effect immediately.
            </p>
          </div>

          <div
            className={`pulse-visual ${isPlaying ? "is-playing" : ""}`}
            aria-hidden="true"
          >
            <div className="pulse-core" />
            <div className="pulse-ring pulse-ring--one" />
            <div className="pulse-ring pulse-ring--two" />
            <div className="beat-track" data-testid="beat-indicator">
              {Array.from({ length: timeSignature.beatsPerBar }, (_, i) => (
                <span
                  key={i}
                  className={`beat-dot ${i === currentBeat ? "active" : ""} ${i === 0 ? "accent" : ""}`}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className={`hero-toggle ${isPlaying ? "stop" : "start"}`}
              onClick={handleToggle}
            >
              {isPlaying ? "Stop" : "Start"}
            </button>
            <div className="hero-meter">
              <span className="hero-meter-label">Subdivision</span>
              <span className="hero-meter-value">
                {timeSignature.beatsPerBar} beats • {timeSignature.beatUnit}{" "}
                note
              </span>
            </div>
          </div>
        </section>

        <section className="metronome-controls">
          <div className="panel-card tempo-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-eyebrow">Tempo controls</span>
                <h2>Shape your groove</h2>
              </div>
              <span className="panel-range">
                {TEMPO_RANGE.min}–{TEMPO_RANGE.max} BPM
              </span>
            </div>

            <label htmlFor="bpm-slider" className="control-label">
              Tempo (BPM)
            </label>
            <input
              id="bpm-slider"
              type="range"
              min={TEMPO_RANGE.min}
              max={TEMPO_RANGE.max}
              step={1}
              value={bpm}
              onChange={(event) => handleBpmChange(Number(event.target.value))}
              className="tempo-slider"
              aria-valuemin={TEMPO_RANGE.min}
              aria-valuemax={TEMPO_RANGE.max}
              aria-valuenow={bpm}
            />

            <div
              className="tempo-input-row"
              role="group"
              aria-label="Tempo fine controls"
            >
              <button
                type="button"
                onClick={handleBpmDecrement}
                aria-label="Decrease tempo"
              >
                −
              </button>
              <div className="tempo-input-wrapper">
                <label htmlFor="bpm-input" className="sr-only">
                  Tempo (number input)
                </label>
                <input
                  id="bpm-input"
                  type="number"
                  value={bpm}
                  onChange={(event) => {
                    const value = parseInt(event.target.value, 10);
                    if (!Number.isNaN(value)) {
                      handleBpmChange(value);
                    }
                  }}
                  min={TEMPO_RANGE.min}
                  max={TEMPO_RANGE.max}
                  aria-label="Tempo input"
                  inputMode="numeric"
                />
              </div>
              <button
                type="button"
                onClick={handleBpmIncrement}
                aria-label="Increase tempo"
              >
                +
              </button>
            </div>

            <div
              className="preset-grid"
              role="group"
              aria-label="Tempo presets"
            >
              {TEMPO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`preset-chip ${bpm === preset.bpm ? "active" : ""}`}
                  onClick={() => handleBpmChange(preset.bpm)}
                  aria-pressed={bpm === preset.bpm}
                >
                  <span className="preset-label">{preset.label}</span>
                  <span className="preset-bpm">{preset.bpm} BPM</span>
                  <span className="preset-description">
                    {preset.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="panel-grid">
            <div className="panel-card compact">
              <div className="panel-heading">
                <div>
                  <span className="panel-eyebrow">Tap tempo</span>
                  <h2>Follow your pulse</h2>
                </div>
              </div>
              <p className="panel-helper">
                Tap at least twice and we’ll calculate the BPM for you.
              </p>
              <button
                type="button"
                className="tap-tempo-button"
                onClick={handleTapTempo}
              >
                Tap tempo
              </button>
            </div>

            <div className="panel-card compact">
              <div className="panel-heading">
                <div>
                  <span className="panel-eyebrow">Time signature</span>
                  <h2>Set your meter</h2>
                </div>
              </div>
              <p className="panel-helper">
                Choose the meter that matches your piece—changes update
                instantly.
              </p>
              <div
                className="time-signature-buttons"
                role="group"
                aria-label="Time signature"
              >
                {TIME_SIGNATURES.map((sig) => {
                  const isActive =
                    timeSignature.beatsPerBar === sig.beatsPerBar &&
                    timeSignature.beatUnit === sig.beatUnit;
                  return (
                    <button
                      key={`${sig.beatsPerBar}/${sig.beatUnit}`}
                      type="button"
                      className={`time-signature-button ${isActive ? "active" : ""}`}
                      onClick={() => handleTimeSignatureChange(sig)}
                      aria-pressed={isActive}
                    >
                      <span className="time-signature-value">
                        {sig.beatsPerBar}/{sig.beatUnit}
                      </span>
                      <span className="time-signature-label">
                        {sig.beatsPerBar === 6 ? "Compound" : "Simple"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
