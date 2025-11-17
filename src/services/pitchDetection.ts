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
  const noteIndex = midiNote % 12;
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
function detectFundamentalFrequency(audioData: Float32Array, sampleRate: number): number {
  const bufferSize = audioData.length;
  if (bufferSize < 2) return 0;

  // Find the maximum amplitude
  let maxAmplitude = 0;
  for (let i = 0; i < bufferSize; i++) {
    const amplitude = Math.abs(audioData[i]);
    if (amplitude > maxAmplitude) {
      maxAmplitude = amplitude;
    }
  }

  // If signal is too quiet, return 0
  if (maxAmplitude < 0.01) return 0;

  // Autocorrelation to find fundamental frequency
  const minPeriod = Math.floor(sampleRate / 1000); // Minimum period for ~1000 Hz
  const maxPeriod = Math.floor(sampleRate / 50); // Maximum period for ~50 Hz

  let bestPeriod = 0;
  let bestCorrelation = 0;

  for (let period = minPeriod; period < maxPeriod && period < bufferSize / 2; period++) {
    let correlation = 0;
    for (let i = 0; i < bufferSize - period; i++) {
      correlation += audioData[i] * audioData[i + period];
    }

    // Normalize by period length
    correlation = correlation / (bufferSize - period);

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestPeriod = period;
    }
  }

  if (bestPeriod === 0 || bestCorrelation < 0.1) return 0;

  return sampleRate / bestPeriod;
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
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    // Connect microphone to analyser
    microphone = audioContext.createMediaStreamSource(stream);
    microphone.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);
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
      audioContext.close();
      audioContext = null;
    }

    analyser = null;
  }

  return stop;
}


