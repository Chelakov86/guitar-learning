/**
 * Chord Analysis Service
 * Analyzes detected notes against expected chord shapes
 */

export type StringState = 'correct' | 'incorrect' | 'muted';

// Chord definitions: maps chord name to expected notes per string (from low E to high E)
// Each string can have:
// - A note name (e.g., "E2", "A2") - string should play this note
// - null - string should be muted/not played
// - "*" - string can play any note (open string or fretted)
type ChordDefinition = Array<string | null>;

const CHORD_DEFINITIONS: Record<string, ChordDefinition> = {
  // Major chords
  C: [null, 'C3', 'E3', 'G3', 'C4', 'E4'], // x32010
  G: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'], // 320003
  D: [null, null, 'D3', 'A3', 'D4', 'F#4'], // xx0232
  E: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'], // 022100
  A: [null, 'A2', 'E3', 'A3', 'C#4', 'E4'], // x02220
  F: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'], // 133211

  // Minor chords
  Am: [null, 'A2', 'E3', 'A3', 'C4', 'E4'], // x02210
  Em: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'], // 022000
  Dm: [null, null, 'D3', 'A3', 'D4', 'F4'], // xx0231

  // Power chords
  G5: ['G2', 'D3', 'G3', null, null, null], // 355xxx
  C5: [null, 'C3', 'G3', 'C4', null, null], // x355xx
  D5: [null, null, 'D3', 'A3', 'D4', null], // xx023x
  E5: ['E2', 'B2', 'E3', null, null, null], // 022xxx
  A5: [null, 'A2', 'E3', null, null, null], // x02xxx
  F5: ['F2', 'C3', 'F3', null, null, null], // 133xxx
  Bb5: [null, 'A#2', 'F3', 'A#3', null, null], // x133xx
  Db5: [null, 'C#3', 'G#3', 'C#4', null, null], // x466xx
};

const FLAT_TO_SHARP: Partial<Record<string, string>> = {
  Db: 'C#',
  Eb: 'D#',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
};

function normalizePitchClass(pitchClass: string): string {
  return FLAT_TO_SHARP[pitchClass] ?? pitchClass;
}

/**
 * Check if two notes match (within tolerance for octave differences)
 * @param detected Note detected from microphone
 * @param expected Expected note for the chord
 * @returns true if notes match
 */
function notesMatch(detected: string, expected: string): boolean {
  // Extract note name and octave
  const detectedMatch = detected.match(/^([A-G][#b]?)(\d+)$/);
  const expectedMatch = expected.match(/^([A-G][#b]?)(\d+)$/);

  if (!detectedMatch || !expectedMatch) return false;

  const [, detectedNote, detectedOctave] = detectedMatch;
  const [, expectedNote, expectedOctave] = expectedMatch;

  const pitchClassMatch = normalizePitchClass(detectedNote) === normalizePitchClass(expectedNote);

  // Allow octave differences of ±1
  const octaveDiff = Math.abs(Number(detectedOctave) - Number(expectedOctave));
  return pitchClassMatch && octaveDiff <= 1;
}

/**
 * Analyze detected notes against expected chord
 * @param expectedChord Chord name (e.g., "C", "Am", "G5")
 * @param detectedNotes Array of detected note names (e.g., ["C3", "E3", "G3"])
 * @returns Array of string states for each of the 6 strings
 */
export function analyzeChord(
  expectedChord: string,
  detectedNotes: string[]
): StringState[] {
  const chordDef = getChordDefinition(expectedChord);
  
  if (!chordDef) {
    // Unknown chord - return all muted
    return ['muted', 'muted', 'muted', 'muted', 'muted', 'muted'];
  }

  const stringStates: StringState[] = [];

  for (let i = 0; i < 6; i++) {
    const expectedNote = chordDef[i];

    // If string should be muted
    if (expectedNote === null) {
      // Check if any note is detected for this string
      // For simplicity, we'll mark as muted if no matching note is found
      stringStates.push('muted');
      continue;
    }

    // If string can play any note
    if (expectedNote === '*') {
      stringStates.push('correct');
      continue;
    }

    // Check if any detected note matches the expected note for this string
    const hasMatch = detectedNotes.some((detectedNote) =>
      notesMatch(detectedNote, expectedNote)
    );

    if (hasMatch) {
      stringStates.push('correct');
    } else {
      // Check if a note was detected but doesn't match
      // This is a simplified check - in reality, we'd need to know which string
      // each detected note came from
      const hasAnyNote = detectedNotes.length > 0;
      stringStates.push(hasAnyNote ? 'incorrect' : 'muted');
    }
  }

  return stringStates;
}

/**
 * Get chord definition for a chord name
 * @param chordName Chord name
 * @returns Chord definition or null if not found
 */
export function getChordDefinition(chordName: string): ChordDefinition | null {
  return Object.hasOwn(CHORD_DEFINITIONS, chordName) ? CHORD_DEFINITIONS[chordName] : null;
}


