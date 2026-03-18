import type { StringState } from '../services/chordAnalysis';
import './ChordDiagram.css';

interface ChordDiagramProps {
  chordName: string;
  stringStates: StringState[];
  leftHanded?: boolean;
}

/**
 * ChordDiagram component
 * Displays a guitar chord diagram with visual feedback for each string
 */
export default function ChordDiagram({
  chordName,
  stringStates,
  leftHanded = false,
}: ChordDiagramProps) {
  // Guitar strings from low E (6th) to high E (1st)
  const strings = [
    { number: 6, name: 'E' },
    { number: 5, name: 'A' },
    { number: 4, name: 'D' },
    { number: 3, name: 'G' },
    { number: 2, name: 'B' },
    { number: 1, name: 'e' },
  ];

  // Reverse strings if left-handed mode
  const displayStrings = leftHanded ? [...strings].reverse() : strings;
  const displayStates = leftHanded ? [...stringStates].reverse() : stringStates;

  const getStringClassName = (state: StringState): string => {
    switch (state) {
      case 'correct':
        return 'string-correct';
      case 'incorrect':
        return 'string-incorrect';
      case 'muted':
        return 'string-muted';
      default:
        return '';
    }
  };

  return (
    <div className={`chord-diagram ${leftHanded ? 'left-handed' : ''}`}>
      <div className="chord-name">{chordName}</div>
      <div className="chord-fretboard">
        {displayStrings.map((string, index) => {
          const state = displayStates[index];
          return (
            <div key={string.number} className="chord-string-row">
              <div className="string-label">{string.name}</div>
              <div className={`string-line ${getStringClassName(state)}`} />
              <div className="string-state-indicator">
                {state === 'correct' && '✓'}
                {state === 'incorrect' && '✗'}
                {state === 'muted' && '○'}
              </div>
            </div>
          );
        })}
      </div>
      <div className="chord-legend">
        <div className="legend-item">
          <span className="legend-color correct" />
          <span>Correct</span>
        </div>
        <div className="legend-item">
          <span className="legend-color incorrect" />
          <span>Incorrect</span>
        </div>
        <div className="legend-item">
          <span className="legend-color muted" />
          <span>Muted</span>
        </div>
      </div>
    </div>
  );
}

