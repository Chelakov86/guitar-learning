/**
 * Pitch Detection Service
 * Uses Web Audio API to analyze microphone input and detect frequencies/notes
 */

// Standard guitar tuning frequencies (in Hz) for open strings
// E2, A2, D3, G3, B3, E4
export const GUITAR_STRING_FREQUENCIES = [82.41, 110.00, 146.83, 196.00, 246.94, 329.63];

// Note names for each string (open position)
export const GUITAR_STRING_NOTES = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];

// Note frequency mapping (A4 = 440 Hz)
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const AUDIO_RESUME_TIMEOUT_MS = 3000;

/**
 * Convert frequency to note name
 * @param frequency Frequency in Hz
 * @returns Note name (e.g., "A4", "C#3")
 */
export function frequencyToNote(frequency: number): string {
  if (frequency <= 0) return '';

  // A4 = 440 Hz
  const A4_FREQ = 440;
  const A4_MIDI = 69;

  // Calculate MIDI note number
  const midiNote = Math.round(12 * Math.log2(frequency / A4_FREQ) + A4_MIDI);
  
  // Convert MIDI to note name and octave
  const noteIndex = ((midiNote % 12) + 12) % 12;
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = NOTE_NAMES[noteIndex];

  return `${noteName}${octave}`;
}

/**
 * Get the fundamental frequency from audio data using autocorrelation
 * @param audioData Audio buffer data
 * @param sampleRate Sample rate of the audio
 * @returns Detected frequency in Hz, or 0 if none detected
 */
export function detectFundamentalFrequency(audioData: Float32Array, sampleRate: number): number {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) return 0;

  const bufferSize = audioData.length;
  const minPeriod = Math.max(1, Math.floor(sampleRate / 1000));
  const maxPeriod = Math.min(Math.ceil(sampleRate / 50), Math.floor(bufferSize / 2) - 1);
  if (maxPeriod < minPeriod) return 0;

  let sum = 0;
  let minSample = Infinity;
  let maxSample = -Infinity;
  for (const sample of audioData) {
    sum += sample;
    minSample = Math.min(minSample, sample);
    maxSample = Math.max(maxSample, sample);
  }
  const mean = sum / bufferSize;
  if (Math.max(maxSample - mean, mean - minSample) < 0.01) return 0;

  // Normalize each lag by the energy of the two overlapping windows.
  const centered = audioData.map((sample) => sample - mean);
  const correlations = new Float64Array(maxPeriod + 2);
  const firstPeriod = minPeriod - 1;
  let energy = 0;
  for (let i = 0; i < bufferSize - firstPeriod; i++) {
    const sample = centered[i];
    const shifted = centered[i + firstPeriod];
    energy += sample * sample + shifted * shifted;
  }

  for (let period = firstPeriod; period <= maxPeriod + 1; period++) {
    let correlation = 0;
    const overlap = bufferSize - period;
    for (let i = 0; i < overlap; i++) {
      correlation += centered[i] * centered[i + period];
    }
    correlations[period] = energy > 0 ? (2 * correlation) / energy : 0;

    // At the next lag the first window loses its tail and the second loses its head.
    const tail = centered[overlap - 1];
    const head = centered[period];
    energy -= tail * tail + head * head;
  }

  const peaks: number[] = [];
  let bestCorrelation = 0;
  for (let period = minPeriod; period <= maxPeriod; period++) {
    const correlation = correlations[period];
    if (correlation >= 0.6 && correlation > correlations[period - 1] && correlation >= correlations[period + 1]) {
      peaks.push(period);
      bestCorrelation = Math.max(bestCorrelation, correlation);
    }
  }

  // Prefer the first near-best peak so repeated cycles do not lower the detected octave.
  const period = peaks.find((peak) => correlations[peak] >= 0.9 * bestCorrelation);
  if (period === undefined) return 0;

  // Interpolate around the peak for precision between whole-sample lags.
  const left = correlations[period - 1];
  const center = correlations[period];
  const right = correlations[period + 1];
  const offset = (left - right) / (2 * (left - 2 * center + right));
  return sampleRate / (period + offset);
}

/**
 * Analyze audio frame and return detected frequencies
 * @param audioData Audio buffer data
 * @param sampleRate Sample rate
 * @returns Array of detected frequencies (one per string, or empty if not detected)
 */
function analyzeAudioFrame(audioData: Float32Array, sampleRate: number): number[] {
  const frequencies: number[] = [];
  
  // For now, detect the dominant frequency
  // In a more advanced implementation, we could use FFT to detect multiple frequencies
  const fundamentalFreq = detectFundamentalFrequency(audioData, sampleRate);
  
  if (fundamentalFreq > 0) {
    frequencies.push(fundamentalFreq);
  }

  return frequencies;
}

/**
 * Start listening to microphone input
 * @param onFrame Callback function called with detected frequencies for each frame
 * @returns Promise that resolves to a stop function
 */
export async function startListening(
  onFrame: (frequencies: number[]) => void
): Promise<() => void> {
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let microphone: MediaStreamAudioSourceNode | null = null;
  let stream: MediaStream | null = null;
  let animationFrameId: number | null = null;
  let isRunning = true;

  try {
    // Request microphone access
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    // Create audio context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') {
      // Autoplay restrictions can leave resume pending while the microphone is live.
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          audioContext.resume(),
          new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
              reject(new Error('Audio did not start. Try starting the microphone again.'));
            }, AUDIO_RESUME_TIMEOUT_MS);
          }),
        ]);
      } finally {
        clearTimeout(timeoutId);
      }
    }
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.8;

    // Connect microphone to analyser
    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);

    const dataArray = new Float32Array(analyser.fftSize);
    const sampleRate = audioContext.sampleRate;

    // Process audio frames
    const processFrame = () => {
      // Check if we should continue before processing
      if (!isRunning || !analyser) {
        animationFrameId = null;
        return;
      }

      // Get time domain data
      analyser.getFloatTimeDomainData(dataArray);

      // Analyze and detect frequencies
      const frequencies = analyzeAudioFrame(dataArray, sampleRate);
      onFrame(frequencies);

      // Only schedule next frame if still running
      if (isRunning && analyser) {
        animationFrameId = requestAnimationFrame(processFrame);
      } else {
        animationFrameId = null;
      }
    };

    // Start processing
    processFrame();
  } catch (error) {
    // Clean up on error
    stop();
    throw error;
  }

  // Stop function
  function stop() {
    isRunning = false;

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    if (microphone) {
      microphone.disconnect();
      microphone = null;
    }

    if (audioContext && audioContext.state !== 'closed') {
      void audioContext.close().catch(() => {
        // The stream and animation frame have already been released.
      });
    }
    audioContext = null;

    analyser = null;
  }

  return stop;
}


