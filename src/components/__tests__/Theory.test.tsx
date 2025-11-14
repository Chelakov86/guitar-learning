import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Theory from '../Theory';
import { createInitialAppState } from '../../types/appState';
import { loadAppState } from '../../services/localStorageAdapter';

// Mock the localStorageAdapter
vi.mock('../../services/localStorageAdapter', () => {
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn(),
    clearAppState: vi.fn(),
  };
});

// Mock the contentService
vi.mock('../../services/contentService', () => {
  return {
    getTheoryArticles: vi.fn(() => [
      {
        id: 'theory_chord_construction',
        title: 'How Chords Are Constructed',
        category: 'theory_basics',
        contentHtml: '<p>Test content</p>',
      },
      {
        id: 'theory_open_chords',
        title: 'Open Chords Explained',
        category: 'chords',
        contentHtml: '<p>Test content</p>',
      },
      {
        id: 'theory_major_scale',
        title: 'The Major Scale',
        category: 'scales',
        contentHtml: '<p>Test content</p>',
      },
    ]),
  };
});

describe('Theory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderTheory = (initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter>
        <AppProvider>
          <Theory />
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the theory library header', () => {
    renderTheory();
    expect(screen.getByText(/Theory Library/i)).toBeInTheDocument();
  });

  it('displays all theory articles', () => {
    renderTheory();
    expect(screen.getByText('How Chords Are Constructed')).toBeInTheDocument();
    expect(screen.getByText('Open Chords Explained')).toBeInTheDocument();
    expect(screen.getByText('The Major Scale')).toBeInTheDocument();
  });

  it('groups articles by category', () => {
    renderTheory();
    // Check that category sections exist by looking for category titles (h2 elements)
    // Note: textContent includes emoji icons, so we check if the text includes the category name
    const categoryTitles = screen.getAllByRole('heading', { level: 2 });
    const categoryTexts = categoryTitles.map(h => h.textContent || '');
    expect(categoryTexts.some(text => text.includes('Theory Basics'))).toBe(true);
    expect(categoryTexts.some(text => text.includes('Chords'))).toBe(true);
    expect(categoryTexts.some(text => text.includes('Scales'))).toBe(true);
  });

  it('renders article cards as links', () => {
    renderTheory();
    const chordArticle = screen.getByText('Open Chords Explained').closest('a');
    expect(chordArticle).toBeInTheDocument();
    expect(chordArticle).toHaveAttribute('href', '/theory/theory_open_chords');
  });

  it('does not show any completion markers', () => {
    renderTheory();
    // Verify no completion-related text appears
    expect(screen.queryByText(/completed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/mark as/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/progress/i)).not.toBeInTheDocument();
  });

  it('displays category labels correctly', () => {
    renderTheory();
    // Check that category names are displayed in category titles (not the raw category values)
    const categoryTitles = screen.getAllByRole('heading', { level: 2 });
    const categoryTexts = categoryTitles.map(h => h.textContent);
    expect(categoryTexts.some(text => text?.includes('Theory Basics'))).toBe(true);
    expect(categoryTexts.some(text => text?.includes('Chords'))).toBe(true);
    expect(categoryTexts.some(text => text?.includes('Scales'))).toBe(true);
  });
});

