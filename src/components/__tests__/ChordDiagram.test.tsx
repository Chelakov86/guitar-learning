import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import ChordDiagram from '../ChordDiagram';
import type { StringState } from '../../services/chordAnalysis';

describe('ChordDiagram', () => {
  const allCorrect: StringState[] = ['correct', 'correct', 'correct', 'correct', 'correct', 'correct'];
  const allIncorrect: StringState[] = ['incorrect', 'incorrect', 'incorrect', 'incorrect', 'incorrect', 'incorrect'];
  const allMuted: StringState[] = ['muted', 'muted', 'muted', 'muted', 'muted', 'muted'];
  const mixed: StringState[] = ['correct', 'incorrect', 'muted', 'correct', 'incorrect', 'muted'];

  it('renders chord name', () => {
    render(<ChordDiagram chordName="C" stringStates={allCorrect} />);
    expect(screen.getByText('C')).toBeInTheDocument();
  });

  it('renders all strings', () => {
    render(<ChordDiagram chordName="C" stringStates={allCorrect} />);
    expect(screen.getByText('E')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('D')).toBeInTheDocument();
    expect(screen.getByText('G')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('e')).toBeInTheDocument();
  });

  it('shows correct indicator for correct strings', () => {
    render(<ChordDiagram chordName="C" stringStates={allCorrect} />);
    const indicators = screen.getAllByText('✓');
    expect(indicators.length).toBe(6);
  });

  it('shows incorrect indicator for incorrect strings', () => {
    render(<ChordDiagram chordName="C" stringStates={allIncorrect} />);
    const indicators = screen.getAllByText('✗');
    expect(indicators.length).toBe(6);
  });

  it('shows muted indicator for muted strings', () => {
    render(<ChordDiagram chordName="C" stringStates={allMuted} />);
    const indicators = screen.getAllByText('○');
    expect(indicators.length).toBe(6);
  });

  it('handles mixed string states', () => {
    render(<ChordDiagram chordName="Am" stringStates={mixed} />);
    const correctIndicators = screen.getAllByText('✓');
    const incorrectIndicators = screen.getAllByText('✗');
    const mutedIndicators = screen.getAllByText('○');
    expect(correctIndicators.length).toBeGreaterThan(0);
    expect(incorrectIndicators.length).toBeGreaterThan(0);
    expect(mutedIndicators.length).toBeGreaterThan(0);
  });

  it('renders legend', () => {
    render(<ChordDiagram chordName="C" stringStates={allCorrect} />);
    expect(screen.getByText('Correct')).toBeInTheDocument();
    expect(screen.getByText('Incorrect')).toBeInTheDocument();
    expect(screen.getByText('Muted')).toBeInTheDocument();
  });

  it('applies left-handed class when leftHanded is true', () => {
    const { container } = render(
      <ChordDiagram chordName="C" stringStates={allCorrect} leftHanded={true} />
    );
    const diagram = container.querySelector('.chord-diagram.left-handed');
    expect(diagram).toBeInTheDocument();
  });

  it('does not apply left-handed class when leftHanded is false', () => {
    const { container } = render(
      <ChordDiagram chordName="C" stringStates={allCorrect} leftHanded={false} />
    );
    const diagram = container.querySelector('.chord-diagram.left-handed');
    expect(diagram).not.toBeInTheDocument();
  });
});


