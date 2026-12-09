import type { TuningState } from '../types/tuner';

// A4 = 440 Hz reference
const A4_FREQ = 440;
const A4_MIDI = 69;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * Convert note name to frequency in Hz
 * @param note Note name (e.g., "E2", "A#4")
 * @returns Frequency in Hz
 */
export function noteToFrequency(note: string): number {
  // Parse note name (e.g., "E2", "A#4", "Bb3")
  const match = note.match(/^([A-G])([#b]?)(\d+)$/);
  if (!match) return 0;

  const [, baseNote, accidental, octaveStr] = match;
  const octave = parseInt(octaveStr, 10);

  let noteIndex = NOTE_NAMES.indexOf(baseNote);
  if (noteIndex === -1) return 0;

  // Handle sharps and flats
  if (accidental === '#') {
    noteIndex = (noteIndex + 1) % 12;
  } else if (accidental === 'b') {
    noteIndex = (noteIndex - 1 + 12) % 12;
  }

  // Calculate MIDI note number
  const midiNote = (octave + 1) * 12 + noteIndex;

  // Convert MIDI to frequency
  return A4_FREQ * Math.pow(2, (midiNote - A4_MIDI) / 12);
}

/**
 * Calculate cents deviation between two frequencies
 * @param freq Current frequency in Hz
 * @param targetFreq Target frequency in Hz
 * @returns Cents deviation (positive = sharp, negative = flat)
 */
export function frequencyToCents(freq: number, targetFreq: number): number {
  if (targetFreq <= 0 || freq <= 0) return 0;
  return 1200 * Math.log2(freq / targetFreq);
}

/**
 * Get the nearest note to a given frequency
 * @param frequency Frequency in Hz
 * @returns Object with note name, exact frequency, and cents deviation
 */
export function getNearestNote(frequency: number): {
  note: string;
  frequency: number;
  cents: number;
} {
  if (frequency <= 0) {
    return { note: '', frequency: 0, cents: 0 };
  }

  // Calculate MIDI note number
  const midiNote = Math.round(12 * Math.log2(frequency / A4_FREQ) + A4_MIDI);

  // Convert MIDI to note name and octave
  const noteIndex = ((midiNote % 12) + 12) % 12;
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = NOTE_NAMES[noteIndex];

  // Calculate exact frequency for this note
  const exactFrequency = A4_FREQ * Math.pow(2, (midiNote - A4_MIDI) / 12);

  // Calculate cents deviation
  const cents = frequencyToCents(frequency, exactFrequency);

  return {
    note: `${noteName}${octave}`,
    frequency: exactFrequency,
    cents,
  };
}

/**
 * Determine tuning state based on frequency deviation
 * @param frequency Current frequency in Hz
 * @param targetFrequency Target frequency in Hz
 * @param tolerance Cents tolerance for "in tune" (default: 5 cents)
 * @returns Tuning state
 */
export function getTuningState(
  frequency: number,
  targetFrequency: number,
  tolerance: number = 5
): TuningState {
  if (frequency <= 0 || targetFrequency <= 0) {
    return 'no_signal';
  }

  const cents = frequencyToCents(frequency, targetFrequency);

  if (Math.abs(cents) <= tolerance) {
    return 'in_tune';
  } else if (cents < 0) {
    return 'too_low';
  } else {
    return 'too_high';
  }
}

