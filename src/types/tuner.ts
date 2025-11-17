import { noteToFrequency } from '../services/tunerUtils';

export type TunerMode = 'chromatic' | 'guided';

export type TuningType =
  | 'standardE'
  | 'dropD'
  | 'standardD'
  | 'dropC'
  | 'standardEb'
  | 'openG'
  | 'openD';

export type TuningState = 'too_low' | 'in_tune' | 'too_high' | 'no_signal';

export interface Tuning {
  name: string;
  frequencies: number[]; // Frequencies in Hz for strings 6-1 (thickest to thinnest)
  notes: string[]; // Note names for strings 6-1
}

// Tuning definitions
export const TUNINGS: Record<TuningType, Tuning> = {
  standardE: {
    name: 'Standard E',
    notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    frequencies: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(noteToFrequency),
  },
  dropD: {
    name: 'Drop D',
    notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
    frequencies: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(noteToFrequency),
  },
  standardD: {
    name: 'Standard D',
    notes: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'],
    frequencies: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'].map(noteToFrequency),
  },
  dropC: {
    name: 'Drop C',
    notes: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'],
    frequencies: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'].map(noteToFrequency),
  },
  standardEb: {
    name: 'Standard Eb',
    notes: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'],
    frequencies: ['D#2', 'G#2', 'C#3', 'F#3', 'A#3', 'D#4'].map(noteToFrequency),
  },
  openG: {
    name: 'Open G',
    notes: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'],
    frequencies: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'].map(noteToFrequency),
  },
  openD: {
    name: 'Open D',
    notes: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'],
    frequencies: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'].map(noteToFrequency),
  },
};

