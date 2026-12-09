import { describe, expect, it } from 'vitest';
import {
  noteToFrequency,
  frequencyToCents,
  getNearestNote,
  getTuningState,
} from '../tunerUtils';

describe('tunerUtils', () => {
  describe('noteToFrequency', () => {
    it('converts A4 to 440 Hz', () => {
      const freq = noteToFrequency('A4');
      expect(freq).toBeCloseTo(440, 1);
    });

    it('converts E2 to correct frequency', () => {
      const freq = noteToFrequency('E2');
      expect(freq).toBeCloseTo(82.41, 1);
    });

    it('converts C4 to correct frequency', () => {
      const freq = noteToFrequency('C4');
      expect(freq).toBeCloseTo(261.63, 1);
    });

    it('handles sharps correctly', () => {
      const freqCSharp = noteToFrequency('C#4');
      const freqDb = noteToFrequency('Db4');
      // C# and Db should be the same note
      expect(freqCSharp).toBeCloseTo(freqDb, 1);
    });

    it('handles flats correctly', () => {
      const freqBb = noteToFrequency('Bb3');
      expect(freqBb).toBeCloseTo(233.08, 1);
    });

    it('returns 0 for invalid note format', () => {
      expect(noteToFrequency('invalid')).toBe(0);
      expect(noteToFrequency('')).toBe(0);
    });

    it('converts all standard guitar tuning notes correctly', () => {
      const notes = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
      const expectedFreqs = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63];

      notes.forEach((note, index) => {
        const freq = noteToFrequency(note);
        expect(freq).toBeCloseTo(expectedFreqs[index], 1);
      });
    });
  });

  describe('frequencyToCents', () => {
    it('returns 0 cents for identical frequencies', () => {
      expect(frequencyToCents(440, 440)).toBeCloseTo(0, 1);
    });

    it('returns positive cents when frequency is higher', () => {
      const cents = frequencyToCents(466.16, 440); // A#4 vs A4
      expect(cents).toBeCloseTo(100, 0);
    });

    it('returns negative cents when frequency is lower', () => {
      const cents = frequencyToCents(415.3, 440); // Ab4 vs A4
      expect(cents).toBeCloseTo(-100, 0);
    });

    it('returns 0 for zero or negative frequencies', () => {
      expect(frequencyToCents(0, 440)).toBe(0);
      expect(frequencyToCents(440, 0)).toBe(0);
      expect(frequencyToCents(-100, 440)).toBe(0);
    });

    it('calculates small deviations correctly', () => {
      // 5 cents above A4
      const freq5Cents = 440 * Math.pow(2, 5 / 1200);
      const cents = frequencyToCents(freq5Cents, 440);
      expect(cents).toBeCloseTo(5, 1);
    });
  });

  describe('getNearestNote', () => {
    it('returns A4 for 440 Hz', () => {
      const result = getNearestNote(440);
      expect(result.note).toBe('A4');
      expect(result.frequency).toBeCloseTo(440, 1);
      expect(result.cents).toBeCloseTo(0, 1);
    });

    it('returns correct note for E2', () => {
      const result = getNearestNote(82.41);
      expect(result.note).toMatch(/E2/);
      expect(result.frequency).toBeCloseTo(82.41, 1);
    });

    it('wraps pitches below MIDI note zero to a valid note name', () => {
      const result = getNearestNote(7.71692658);
      expect(result.note).toBe('B-2');
      expect(result.cents).toBeCloseTo(0, 1);
    });

    it('calculates cents deviation correctly', () => {
      // Slightly sharp A4
      const sharpA4 = 440 * Math.pow(2, 10 / 1200); // 10 cents sharp
      const result = getNearestNote(sharpA4);
      expect(result.note).toBe('A4');
      expect(result.cents).toBeCloseTo(10, 1);
    });

    it('handles zero or negative frequency', () => {
      const result = getNearestNote(0);
      expect(result.note).toBe('');
      expect(result.frequency).toBe(0);
      expect(result.cents).toBe(0);
    });

    it('returns correct note for frequencies between notes', () => {
      // Frequency between A4 and A#4
      const freq = 450; // Closer to A4
      const result = getNearestNote(freq);
      expect(result.note).toBe('A4');
    });
  });

  describe('getTuningState', () => {
    it('returns in_tune when within tolerance', () => {
      const targetFreq = 440;
      const freq = 440 * Math.pow(2, 4 / 1200); // 4 cents sharp (within 5 cent tolerance)
      expect(getTuningState(freq, targetFreq, 5)).toBe('in_tune');
    });

    it('returns too_high when above tolerance', () => {
      const targetFreq = 440;
      const freq = 440 * Math.pow(2, 10 / 1200); // 10 cents sharp
      expect(getTuningState(freq, targetFreq, 5)).toBe('too_high');
    });

    it('returns too_low when below tolerance', () => {
      const targetFreq = 440;
      const freq = 440 * Math.pow(2, -10 / 1200); // 10 cents flat
      expect(getTuningState(freq, targetFreq, 5)).toBe('too_low');
    });

    it('returns no_signal for zero or negative frequencies', () => {
      expect(getTuningState(0, 440)).toBe('no_signal');
      expect(getTuningState(440, 0)).toBe('no_signal');
      expect(getTuningState(-100, 440)).toBe('no_signal');
    });

    it('uses default tolerance of 5 cents', () => {
      const targetFreq = 440;
      const freq = 440 * Math.pow(2, 4 / 1200); // 4 cents sharp
      expect(getTuningState(freq, targetFreq)).toBe('in_tune');
    });

    it('respects custom tolerance', () => {
      const targetFreq = 440;
      const freq = 440 * Math.pow(2, 8 / 1200); // 8 cents sharp
      expect(getTuningState(freq, targetFreq, 10)).toBe('in_tune');
      expect(getTuningState(freq, targetFreq, 5)).toBe('too_high');
    });
  });
});

