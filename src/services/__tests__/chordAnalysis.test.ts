import { describe, expect, it } from 'vitest';
import { analyzeChord, getChordDefinition } from '../chordAnalysis';

describe('chordAnalysis', () => {
  describe('analyzeChord', () => {
    it('returns correct states for a matching C major chord', () => {
      const detectedNotes = ['C3', 'E3', 'G3', 'C4', 'E4'];
      const states = analyzeChord('C', detectedNotes);
      
      // C chord: ['C3', 'E3', 'G3', 'C4', 'E4', null]
      expect(states[0]).toBe('correct'); // C3
      expect(states[1]).toBe('correct'); // E3
      expect(states[2]).toBe('correct'); // G3
      expect(states[3]).toBe('correct'); // C4
      expect(states[4]).toBe('correct'); // E4
      expect(states[5]).toBe('muted'); // null (6th string muted)
    });

    it('returns incorrect states for wrong notes', () => {
      const detectedNotes = ['D3', 'F3', 'A3']; // Wrong notes
      const states = analyzeChord('C', detectedNotes);
      
      // Should have incorrect or muted states
      expect(states.some((s) => s === 'incorrect' || s === 'muted')).toBe(true);
    });

    it('handles unknown chord names', () => {
      const detectedNotes = ['C3', 'E3', 'G3'];
      const states = analyzeChord('UnknownChord', detectedNotes);
      
      // All strings should be muted for unknown chords
      expect(states.every((s) => s === 'muted')).toBe(true);
    });

    it('handles empty detected notes', () => {
      const states = analyzeChord('C', []);
      
      // Should return muted states
      expect(states.length).toBe(6);
      expect(states.every((s) => s === 'muted')).toBe(true);
    });

    it('handles G major chord', () => {
      const detectedNotes = ['G2', 'B2', 'D3', 'G3', 'B3', 'E4'];
      const states = analyzeChord('G', detectedNotes);
      
      // G chord: ['G2', 'B2', 'D3', 'G3', 'B3', 'E4']
      expect(states.every((s) => s === 'correct')).toBe(true);
    });

    it('handles Am minor chord', () => {
      const detectedNotes = ['A2', 'E3', 'A3', 'C4', 'E4'];
      const states = analyzeChord('Am', detectedNotes);
      
      // Am chord: [null, 'A2', 'E3', 'A3', 'C4', 'E4']
      expect(states[0]).toBe('muted'); // 6th string muted
      expect(states[1]).toBe('correct'); // A2
      expect(states[2]).toBe('correct'); // E3
      expect(states[3]).toBe('correct'); // A3
      expect(states[4]).toBe('correct'); // C4
      expect(states[5]).toBe('correct'); // E4
    });

    it('handles power chords', () => {
      const detectedNotes = ['G2', 'D3', 'G3'];
      const states = analyzeChord('G5', detectedNotes);
      
      // G5 chord: ['G2', 'D3', 'G3', null, null, null]
      expect(states[0]).toBe('correct'); // G2
      expect(states[1]).toBe('correct'); // D3
      expect(states[2]).toBe('correct'); // G3
      expect(states[3]).toBe('muted'); // 4th string muted
      expect(states[4]).toBe('muted'); // 5th string muted
      expect(states[5]).toBe('muted'); // 6th string muted
    });
  });

  describe('getChordDefinition', () => {
    it('returns chord definition for known chord', () => {
      const def = getChordDefinition('C');
      expect(def).not.toBeNull();
      expect(Array.isArray(def)).toBe(true);
      expect(def?.length).toBe(6);
    });

    it('returns null for unknown chord', () => {
      const def = getChordDefinition('UnknownChord');
      expect(def).toBeNull();
    });
  });
});


