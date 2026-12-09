import { describe, expect, it } from 'vitest';
import { getSongs } from '../contentService';
import { analyzeChord, getChordDefinition } from '../chordAnalysis';

describe('chordAnalysis', () => {
  describe('analyzeChord', () => {
    it('returns correct states for a matching C major chord', () => {
      const detectedNotes = ['C3', 'E3', 'G3', 'C4', 'E4'];
      const states = analyzeChord('C', detectedNotes);

      expect(states).toEqual(['muted', 'correct', 'correct', 'correct', 'correct', 'correct']);
    });

    it('returns incorrect states for wrong notes', () => {
      const detectedNotes = ['D3', 'F3', 'A3']; // Wrong notes
      const states = analyzeChord('C', detectedNotes);
      
      expect(states).toEqual(['muted', 'incorrect', 'incorrect', 'incorrect', 'incorrect', 'incorrect']);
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
      const detectedNotes = ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'];
      const states = analyzeChord('G', detectedNotes);

      expect(states.every((s) => s === 'correct')).toBe(true);
    });

    it.each([
      { major: 'E', minor: 'Em', stringIndex: 3, majorThird: 'G#3', minorThird: 'G3' },
      { major: 'A', minor: 'Am', stringIndex: 4, majorThird: 'C#4', minorThird: 'C4' },
      { major: 'D', minor: 'Dm', stringIndex: 5, majorThird: 'F#4', minorThird: 'F4' },
    ])('distinguishes the thirds of $major and $minor', ({ major, minor, stringIndex, majorThird, minorThird }) => {
      expect(analyzeChord(major, [minorThird])[stringIndex]).toBe('incorrect');
      expect(analyzeChord(minor, [minorThird])[stringIndex]).toBe('correct');
      expect(analyzeChord(minor, [majorThird])[stringIndex]).toBe('incorrect');
      expect(analyzeChord(major, [majorThird])[stringIndex]).toBe('correct');
    });

    it.each([
      { chord: 'Bb5', detectedNotes: ['Bb2', 'F3', 'Bb3'] },
      { chord: 'Db5', detectedNotes: ['Db3', 'Ab3', 'Db4'] },
    ])('recognizes $chord from enharmonic notes', ({ chord, detectedNotes }) => {
      expect(analyzeChord(chord, detectedNotes)).toEqual([
        'muted', 'correct', 'correct', 'correct', 'muted', 'muted',
      ]);
    });

    it('preserves one octave of tolerance for a matching pitch class', () => {
      expect(analyzeChord('E', ['Ab4'])[3]).toBe('correct');
      expect(analyzeChord('E', ['Ab5'])[3]).toBe('incorrect');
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
    it.each([
      { chord: 'C', notes: [null, 'C3', 'E3', 'G3', 'C4', 'E4'] },
      { chord: 'G', notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'] },
      { chord: 'D', notes: [null, null, 'D3', 'A3', 'D4', 'F#4'] },
      { chord: 'Dm', notes: [null, null, 'D3', 'A3', 'D4', 'F4'] },
      { chord: 'F', notes: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'] },
      { chord: 'C5', notes: [null, 'C3', 'G3', 'C4', null, null] },
      { chord: 'D5', notes: [null, null, 'D3', 'A3', 'D4', null] },
      { chord: 'Bb5', notes: [null, 'A#2', 'F3', 'A#3', null, null] },
      { chord: 'Db5', notes: [null, 'C#3', 'G#3', 'C#4', null, null] },
    ])('defines $chord from low E to high E', ({ chord, notes }) => {
      expect(getChordDefinition(chord)).toEqual(notes);
    });

    it.each(['UnknownChord', 'constructor'])('returns null for unknown chord %s', (chord) => {
      expect(getChordDefinition(chord)).toBeNull();
    });

    it.each(getSongs())('defines every listed and played chord for $title', ({ chordsUsed, sections }) => {
      const sectionChords = sections.flatMap(({ chordSequence }) => chordSequence.map(({ chord }) => chord));

      for (const chord of new Set([...chordsUsed, ...sectionChords])) {
        expect(getChordDefinition(chord), chord).toHaveLength(6);
      }
    });
  });
});


