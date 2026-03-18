/**
 * Metronome Engine Service
 * Uses Web Audio API for precise timing and sound generation
 */

import type { MetronomeSound } from '../types/appState';

export interface TimeSignature {
  beatsPerBar: number;
  beatUnit: number;
}

export interface MetronomeOptions {
  bpm: number; // 40-240
  timeSignature: TimeSignature;
  sound: MetronomeSound;
  volume: number; // 0..1
  onTick: (beatIndex: number) => void;
}

/**
 * Calculate BPM from tap timestamps
 * Uses the last 3-5 taps to compute average interval
 * @param timestamps Array of tap timestamps in milliseconds
 * @returns Calculated BPM, or 0 if insufficient data
 */
export function calculateTapTempo(timestamps: number[]): number {
  if (timestamps.length < 2) {
    return 0;
  }

  // Use last 3-5 taps (or all if fewer)
  const tapsToUse = Math.min(timestamps.length - 1, 5);
  const startIndex = Math.max(0, timestamps.length - tapsToUse - 1);
  
  const intervals: number[] = [];
  for (let i = startIndex + 1; i < timestamps.length; i++) {
    const interval = timestamps[i] - timestamps[i - 1];
    // Filter out unrealistic intervals (too fast or too slow)
    if (interval > 100 && interval < 5000) {
      intervals.push(interval);
    }
  }

  if (intervals.length === 0) {
    return 0;
  }

  // Calculate average interval
  const avgInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
  
  // Convert to BPM (60 seconds / interval in seconds)
  const bpm = Math.round(60000 / avgInterval);
  
  // Clamp to valid range
  return Math.max(40, Math.min(240, bpm));
}

/**
 * Create a click sound using Web Audio API
 */
function createClickSound(
  audioContext: AudioContext,
  sound: MetronomeSound,
  volume: number,
  isAccent: boolean
): void {
  const gainNode = audioContext.createGain();
  gainNode.connect(audioContext.destination);
  
  const now = audioContext.currentTime;
  const duration = 0.05; // 50ms
  const baseVolume = volume * (isAccent ? 1.5 : 1.0);
  
  // Create envelope: quick attack, fast decay
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(baseVolume, now + 0.001); // Quick attack
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration); // Fast decay

  if (sound === 'beep') {
    // Sine wave beep
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = isAccent ? 800 : 600;
    oscillator.connect(gainNode);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } else if (sound === 'woodblock') {
    // Lower frequency click (woodblock-like)
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = isAccent ? 400 : 300;
    oscillator.connect(gainNode);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } else {
    // Default: click (white noise burst with filter)
    const bufferSize = audioContext.sampleRate * duration;
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (isAccent ? 0.3 : 0.2);
    }
    
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    
    // Apply low-pass filter for click sound
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isAccent ? 2000 : 1500;
    filter.Q.value = 1;
    
    source.connect(filter);
    filter.connect(gainNode);
    source.start();
    source.stop(audioContext.currentTime + duration);
  }
}

/**
 * Start the metronome
 * @param options Metronome configuration options
 * @returns Function to stop the metronome
 */
export function startMetronome(options: MetronomeOptions): () => void {
  const { bpm, timeSignature, sound, volume, onTick } = options;

  // Validate BPM
  const validBpm = Math.max(40, Math.min(240, bpm));
  
  // Create audio context
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
  const audioContext = new AudioContextClass();

  // Calculate interval in milliseconds
  const beatInterval = (60 / validBpm) * 1000;
  
  let currentBeat = 0;
  let intervalId: number | null = null;
  let isRunning = true;

  const tick = () => {
    if (!isRunning) {
      return;
    }

    // Determine if this is beat 1 (accent)
    const isAccent = currentBeat === 0;
    
    // Play sound
    try {
      createClickSound(audioContext, sound, volume, isAccent);
    } catch (error) {
      console.error('Error playing metronome sound:', error);
    }

    // Call callback for UI updates
    onTick(currentBeat);

    // Advance to next beat
    currentBeat = (currentBeat + 1) % timeSignature.beatsPerBar;
  };

  // Start the metronome
  tick(); // Play first beat immediately
  intervalId = window.setInterval(tick, beatInterval);

  // Return stop function
  return () => {
    isRunning = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    // Close audio context to free resources
    audioContext.close().catch((error) => {
      console.error('Error closing audio context:', error);
    });
  };
}

