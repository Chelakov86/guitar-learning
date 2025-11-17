import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { startListening } from '../services/pitchDetection';
import { getNearestNote, getTuningState, frequencyToCents } from '../services/tunerUtils';
import type { TunerMode, TuningType, TuningState } from '../types/tuner';
import { TUNINGS } from '../types/tuner';
import './Tuner.css';

export default function Tuner() {
  const location = useLocation();
  const { appState } = useAppContext();
  const [mode, setMode] = useState<TunerMode>('chromatic');
  const [selectedTuning, setSelectedTuning] = useState<TuningType>('standardE');
  const [currentFrequency, setCurrentFrequency] = useState<number | null>(null);
  const [currentNote, setCurrentNote] = useState<string | null>(null);
  const [centsDeviation, setCentsDeviation] = useState<number | null>(null);
  const [stringStates, setStringStates] = useState<TuningState[]>(
    Array(6).fill('no_signal')
  );
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stopListeningRef = useRef<(() => void) | null>(null);
  const isMountedRef = useRef(true);
  const currentPathRef = useRef(location.pathname);
  const listeningSessionIdRef = useRef(0);
  
  const leftHandedMode = appState.settings.leftHandedMode;

  const handleStartListening = useCallback(async () => {
    try {
      setError(null);
      setIsListening(true);
      const sessionId = ++listeningSessionIdRef.current;

      const stop = await startListening((frequencies) => {
        // Don't process if component is unmounted, session cancelled, or navigated away
        if (
          !isMountedRef.current ||
          currentPathRef.current !== '/tuner' ||
          sessionId !== listeningSessionIdRef.current
        ) {
          return;
        }
        if (frequencies.length === 0 || frequencies[0] <= 0) {
          // No signal detected
          setCurrentFrequency(null);
          setCurrentNote(null);
          setCentsDeviation(null);
          if (mode === 'guided') {
            setStringStates(Array(6).fill('no_signal'));
          }
          return;
        }

        const frequency = frequencies[0]; // Use the first detected frequency
        setCurrentFrequency(frequency);

        if (mode === 'chromatic') {
          // Chromatic mode: show nearest note and deviation
          const nearest = getNearestNote(frequency);
          setCurrentNote(nearest.note);
          setCentsDeviation(nearest.cents);
        } else {
          // Guided mode: compare to each string's target frequency
          const tuning = TUNINGS[selectedTuning];
          const states: TuningState[] = [];
          let closestStringIndex = -1;
          let closestDistance = Infinity;

          for (let i = 0; i < 6; i++) {
            const targetFreq = tuning.frequencies[i];
            const state = getTuningState(frequency, targetFreq);
            states.push(state);

            // Find the closest string
            const distance = Math.abs(frequency - targetFreq);
            if (distance < closestDistance) {
              closestDistance = distance;
              closestStringIndex = i;
            }
          }

          // Only show state for the closest string, others show no_signal
          const finalStates: TuningState[] = Array(6).fill('no_signal');
          if (closestStringIndex >= 0 && closestDistance < 50) {
            // Only highlight if within 50 Hz of a string
            finalStates[closestStringIndex] = states[closestStringIndex];
            setCurrentNote(tuning.notes[closestStringIndex]);
            setCentsDeviation(
              frequencyToCents(frequency, tuning.frequencies[closestStringIndex])
            );
          } else {
            setCurrentNote(null);
            setCentsDeviation(null);
          }

          setStringStates(finalStates);
        }
      });

      // Only set the ref if component is still mounted and session is current
      if (isMountedRef.current && sessionId === listeningSessionIdRef.current) {
        stopListeningRef.current = stop;
      } else {
        // Component unmounted or session invalid while starting, stop immediately
        stop();
      }
    } catch (err) {
      // Only update state if component is still mounted
      if (!isMountedRef.current) {
        return;
      }
      listeningSessionIdRef.current += 1; // invalidate session
      setIsListening(false);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError('Microphone access denied. Please enable microphone permissions and try again.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError('No microphone found. Please connect a microphone and try again.');
        } else {
          setError(`Error accessing microphone: ${err.message}`);
        }
      } else {
        setError('An unknown error occurred while accessing the microphone.');
      }
    }
  }, [mode, selectedTuning]);

  const handleStopListening = useCallback(() => {
    if (stopListeningRef.current) {
      stopListeningRef.current();
      stopListeningRef.current = null;
    }
    setIsListening(false);
    setCurrentFrequency(null);
    setCurrentNote(null);
    setCentsDeviation(null);
    setStringStates(Array(6).fill('no_signal'));
  }, []);

  // Cleanup function - idempotent, can be called multiple times safely
  const cleanup = useCallback(() => {
    if (!isMountedRef.current && !stopListeningRef.current) {
      // Already cleaned up
      return;
    }
    isMountedRef.current = false;
    listeningSessionIdRef.current += 1;
    if (stopListeningRef.current) {
      const stopFn = stopListeningRef.current;
      stopListeningRef.current = null;
      // Call stop function synchronously - this stops the microphone stream
      try {
        stopFn();
      } catch (error) {
        // Ignore errors during cleanup
        console.warn('Error stopping microphone:', error);
      }
    }
    setIsListening(false);
  }, []);

  // Auto-start listening on mount
  useEffect(() => {
    isMountedRef.current = true;
    handleStartListening();
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track current pathname and cleanup when route changes
  useEffect(() => {
    const previousPath = currentPathRef.current;
    currentPathRef.current = location.pathname;
    
    // If we navigated away from /tuner, cleanup immediately
    // (but not on initial mount when previousPath === currentPath)
    if (previousPath === '/tuner' && location.pathname !== '/tuner') {
      cleanup();
    }
    
    return () => {
      // Cleanup on unmount
      cleanup();
    };
  }, [location.pathname, cleanup]);

  // Restart listening when mode or tuning changes
  useEffect(() => {
    if (isListening) {
      handleStopListening();
      handleStartListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedTuning, isListening]);

  const handleRetry = () => {
    setError(null);
    handleStartListening();
  };

  const tuning = TUNINGS[selectedTuning];

  return (
    <div className="page-shell tuner-page">
      <header className="page-header tuner-header">
        <p className="page-eyebrow">Pitch Lab</p>
        <h1>Guitar Tuner</h1>
        <p className="page-subtitle">
          Stay in tune with chromatic or guided modes, optimized for left-handed mirroring.
        </p>
      </header>

      {error && (
        <div className="tuner-error surface-card">
          <p>{error}</p>
          <button onClick={handleRetry} className="tuner-retry-button">
            Retry
          </button>
        </div>
      )}

      {!error && (
        <div className="surface-card tuner-panel">
          {/* Mode Toggle */}
          <div className="tuner-mode-toggle">
            <button
              className={`tuner-mode-button ${mode === 'chromatic' ? 'active' : ''}`}
              onClick={() => setMode('chromatic')}
            >
              Chromatic
            </button>
            <button
              className={`tuner-mode-button ${mode === 'guided' ? 'active' : ''}`}
              onClick={() => setMode('guided')}
            >
              Guided
            </button>
          </div>

          {/* Chromatic Mode */}
          {mode === 'chromatic' && (
            <div className="tuner-chromatic">
              <div className="tuner-note-display">
                {currentNote ? (
                  <>
                    <div className="tuner-note-name">{currentNote}</div>
                    {currentFrequency && (
                      <div className="tuner-frequency">
                        {currentFrequency.toFixed(1)} Hz
                      </div>
                    )}
                    {centsDeviation !== null && (
                      <div
                        className={`tuner-deviation ${
                          Math.abs(centsDeviation) <= 5
                            ? 'in-tune'
                            : centsDeviation < 0
                            ? 'too-low'
                            : 'too-high'
                        }`}
                      >
                        {Math.abs(centsDeviation) <= 5
                          ? 'In Tune'
                          : `${centsDeviation > 0 ? '+' : ''}${centsDeviation.toFixed(1)} cents`}
                      </div>
                    )}
                    {centsDeviation !== null && Math.abs(centsDeviation) > 5 && (
                      <div className="tuner-arrow">
                        {centsDeviation < 0 ? '↓' : '↑'}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="tuner-no-signal">No signal detected</div>
                )}
              </div>
            </div>
          )}

          {/* Guided Mode */}
          {mode === 'guided' && (
            <div className="tuner-guided">
              <div className="tuner-tuning-selector">
                <label htmlFor="tuning-select">Tuning:</label>
                <select
                  id="tuning-select"
                  value={selectedTuning}
                  onChange={(e) => setSelectedTuning(e.target.value as TuningType)}
                  className="tuner-select"
                >
                  {Object.entries(TUNINGS).map(([key, tuning]) => (
                    <option key={key} value={key}>
                      {tuning.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tuner-strings">
                {(leftHandedMode ? [...tuning.notes].reverse() : tuning.notes).map((note, originalIndex) => {
                  // Calculate the original index (accounting for reverse)
                  const index = leftHandedMode ? 5 - originalIndex : originalIndex;
                  const stringNumber = 6 - index; // 6 to 1 (thickest to thinnest)
                  const state = stringStates[index];
                  const isActive = state !== 'no_signal';
                  const targetFreq = tuning.frequencies[index];

                  return (
                    <div
                      key={index}
                      className={`tuner-string ${isActive ? 'active' : ''} ${state}`}
                    >
                      <div className="tuner-string-number">String {stringNumber}</div>
                      <div className="tuner-string-note">{note}</div>
                      <div className="tuner-string-indicator">
                        {state === 'in_tune' && '✓'}
                        {state === 'too_low' && '↓'}
                        {state === 'too_high' && '↑'}
                        {state === 'no_signal' && '—'}
                      </div>
                      {isActive && centsDeviation !== null && (
                        <div className="tuner-string-cents">
                          {centsDeviation > 0 ? '+' : ''}
                          {centsDeviation.toFixed(1)} cents
                        </div>
                      )}
                      {isActive && currentFrequency && (
                        <div className="tuner-string-frequency">
                          {currentFrequency.toFixed(1)} Hz / {targetFreq.toFixed(1)} Hz
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Control Buttons */}
          <div className="tuner-controls">
            {isListening ? (
              <button onClick={handleStopListening} className="tuner-stop-button">
                Stop
              </button>
            ) : (
              <button onClick={handleStartListening} className="tuner-start-button">
                Start
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
