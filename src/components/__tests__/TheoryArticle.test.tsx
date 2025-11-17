import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import TheoryArticle from '../TheoryArticle';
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
    getTheoryArticle: vi.fn((id: string) => {
      if (id === 'theory_chord_construction') {
        return {
          id: 'theory_chord_construction',
          title: 'How Chords Are Constructed',
          category: 'theory_basics',
          contentHtml: '<h2>Understanding Chord Construction</h2><p>Chords are the foundation of harmony.</p>',
        };
      }
      return undefined;
    }),
  };
});

describe('TheoryArticle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderTheoryArticle = (articleId: string, initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter initialEntries={[`/theory/${articleId}`]}>
        <AppProvider>
          <Routes>
            <Route path="/theory/:articleId" element={<TheoryArticle />} />
            <Route path="/theory" element={<div>Theory Library</div>} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the article title', () => {
    renderTheoryArticle('theory_chord_construction');
    expect(screen.getByText('How Chords Are Constructed')).toBeInTheDocument();
  });

  it('renders the article content HTML', () => {
    renderTheoryArticle('theory_chord_construction');
    expect(screen.getByText('Understanding Chord Construction')).toBeInTheDocument();
    expect(screen.getByText('Chords are the foundation of harmony.')).toBeInTheDocument();
  });

  it('displays the article category', () => {
    renderTheoryArticle('theory_chord_construction');
    expect(screen.getByText('Theory Basics')).toBeInTheDocument();
  });

  it('has a back link to theory library', () => {
    renderTheoryArticle('theory_chord_construction');
    const backLink = screen.getByText(/Back to Theory Library/i);
    expect(backLink).toBeInTheDocument();
    expect(backLink.closest('a')).toHaveAttribute('href', '/theory');
  });

  it('displays error message when article is not found', () => {
    renderTheoryArticle('nonexistent_article');
    expect(screen.getByText(/Article Not Found/i)).toBeInTheDocument();
  });

  it('does not show any completion markers', () => {
    renderTheoryArticle('theory_chord_construction');
    // Verify no completion-related text appears
    expect(screen.queryByText(/completed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/mark as/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/progress/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /complete/i })).not.toBeInTheDocument();
  });

  it('renders HTML content safely', () => {
    renderTheoryArticle('theory_chord_construction');
    // Check that HTML tags are rendered as actual HTML elements
    const heading = screen.getByRole('heading', { name: 'Understanding Chord Construction' });
    expect(heading).toBeInTheDocument();
    expect(heading.tagName).toBe('H2');
  });
});

