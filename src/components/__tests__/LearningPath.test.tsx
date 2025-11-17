import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import LearningPath from '../LearningPath';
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

// Mock the data files
vi.mock('../../data/skills', () => ({
  skills: [
    {
      id: 'basic_chords',
      name: 'Basic Open Chords',
      description: 'Learn the fundamental open chords',
      prerequisites: [],
      contentType: 'lesson',
      relatedLessonId: 'lesson_basic_chords',
      difficulty: 1,
      worldPosition: { x: 0, y: 0 },
    },
    {
      id: 'strumming_patterns',
      name: 'Basic Strumming Patterns',
      description: 'Master common strumming patterns',
      prerequisites: ['basic_chords'],
      contentType: 'lesson',
      relatedLessonId: 'lesson_strumming',
      difficulty: 2,
      worldPosition: { x: 150, y: 0 },
    },
    {
      id: 'barre_chords',
      name: 'Barre Chords',
      description: 'Learn to play barre chords',
      prerequisites: ['basic_chords', 'strumming_patterns'],
      contentType: 'lesson',
      relatedLessonId: 'lesson_barre_chords',
      difficulty: 3,
      worldPosition: { x: 300, y: 0 },
    },
  ],
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('LearningPath', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
  });

  const renderLearningPath = (initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter>
        <AppProvider>
          <LearningPath />
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders the learning path header', () => {
    renderLearningPath();
    expect(screen.getByText(/Learning Path/i)).toBeInTheDocument();
    expect(screen.getByText(/Explore your guitar learning journey/i)).toBeInTheDocument();
  });

  it('renders skill nodes on the map', () => {
    renderLearningPath();
    expect(screen.getByText('Basic Open Chords')).toBeInTheDocument();
    expect(screen.getByText('Basic Strumming Patterns')).toBeInTheDocument();
    expect(screen.getByText('Barre Chords')).toBeInTheDocument();
  });

  it('shows nodes with unmet prerequisites as locked', () => {
    const state = createInitialAppState();
    // No skills mastered, so strumming_patterns and barre_chords should be locked
    renderLearningPath(state);

    const strummingNode = screen.getByText('Basic Strumming Patterns').closest('.skill-node');
    expect(strummingNode).toHaveClass('skill-node--locked');

    const barreNode = screen.getByText('Barre Chords').closest('.skill-node');
    expect(barreNode).toHaveClass('skill-node--locked');
  });

  it('shows nodes with no prerequisites as available', () => {
    const state = createInitialAppState();
    renderLearningPath(state);

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    expect(basicChordsNode).toHaveClass('skill-node--available');
  });

  it('shows nodes as available when all prerequisites are mastered', () => {
    const state = createInitialAppState();
    state.progress.skills = {
      basic_chords: {
        skillId: 'basic_chords',
        status: 'mastered',
        stars: 3,
        lastUpdatedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLearningPath(state);

    // After mastering basic_chords, strumming_patterns should become available
    const strummingNode = screen.getByText('Basic Strumming Patterns').closest('.skill-node');
    expect(strummingNode).toHaveClass('skill-node--available');
  });

  it('shows nodes as in_progress when they have stars > 0', () => {
    const state = createInitialAppState();
    state.progress.skills = {
      basic_chords: {
        skillId: 'basic_chords',
        status: 'in_progress',
        stars: 2,
        lastUpdatedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLearningPath(state);

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    expect(basicChordsNode).toHaveClass('skill-node--in_progress');
  });

  it('shows nodes as mastered when status is mastered', () => {
    const state = createInitialAppState();
    state.progress.skills = {
      basic_chords: {
        skillId: 'basic_chords',
        status: 'mastered',
        stars: 3,
        lastUpdatedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLearningPath(state);

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    expect(basicChordsNode).toHaveClass('skill-node--mastered');
  });

  it('opens detail panel when clicking a node', async () => {
    const user = userEvent.setup();
    renderLearningPath();

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    expect(basicChordsNode).toBeInTheDocument();

    await user.click(basicChordsNode!);

    // Panel should appear with skill details
    await waitFor(() => {
      expect(screen.getByText('Learn the fundamental open chords')).toBeInTheDocument();
      // Check that the detail panel title exists
      const detailPanel = document.querySelector('.skill-detail-panel');
      expect(detailPanel).toBeInTheDocument();
      expect(detailPanel?.querySelector('.skill-detail-title')).toHaveTextContent('Basic Open Chords');
    });
  });

  it('shows skill status in detail panel', async () => {
    const user = userEvent.setup();
    const state = createInitialAppState();
    state.progress.skills = {
      basic_chords: {
        skillId: 'basic_chords',
        status: 'mastered',
        stars: 3,
        lastUpdatedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLearningPath(state);

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    await user.click(basicChordsNode!);

    await waitFor(() => {
      expect(screen.getByText(/✅ Mastered/i)).toBeInTheDocument();
    });
  });

  it('shows prerequisites in detail panel', async () => {
    const user = userEvent.setup();
    renderLearningPath();

    const strummingNode = screen.getByText('Basic Strumming Patterns').closest('.skill-node');
    await user.click(strummingNode!);

    await waitFor(() => {
      expect(screen.getByText(/Prerequisites:/i)).toBeInTheDocument();
      // Check for prerequisite in the detail panel context
      const detailPanel = document.querySelector('.skill-detail-panel');
      expect(detailPanel).toBeInTheDocument();
      expect(detailPanel?.textContent).toContain('Basic Open Chords');
    });
  });

  it('shows action buttons for related lesson', async () => {
    const user = userEvent.setup();
    renderLearningPath();

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    await user.click(basicChordsNode!);

    await waitFor(() => {
      const lessonButton = screen.getByRole('button', { name: /Open Related Lesson/i });
      expect(lessonButton).toBeInTheDocument();
    });
  });

  it('navigates to lesson page when clicking lesson button', async () => {
    const user = userEvent.setup();
    renderLearningPath();

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    await user.click(basicChordsNode!);

    await waitFor(() => {
      const lessonButton = screen.getByRole('button', { name: /Open Related Lesson/i });
      expect(lessonButton).toBeInTheDocument();
    });

    const lessonButton = screen.getByRole('button', { name: /Open Related Lesson/i });
    await user.click(lessonButton);

    expect(mockNavigate).toHaveBeenCalledWith('/lessons/lesson_basic_chords');
  });

  it('disables action buttons for locked skills', async () => {
    const user = userEvent.setup();
    const state = createInitialAppState();
    // No skills mastered, so strumming_patterns is locked

    renderLearningPath(state);

    const strummingNode = screen.getByText('Basic Strumming Patterns').closest('.skill-node');
    await user.click(strummingNode!);

    await waitFor(() => {
      const lessonButton = screen.getByRole('button', { name: /Open Related Lesson/i });
      expect(lessonButton).toBeDisabled();
    });
  });

  it('closes detail panel when clicking close button', async () => {
    const user = userEvent.setup();
    renderLearningPath();

    const basicChordsNode = screen.getByText('Basic Open Chords').closest('.skill-node');
    await user.click(basicChordsNode!);

    await waitFor(() => {
      expect(screen.getByText('Learn the fundamental open chords')).toBeInTheDocument();
    });

    const closeButton = screen.getByRole('button', { name: /Close panel/i });
    await user.click(closeButton);

    await waitFor(() => {
      // Panel should be closed - the description should not be in the detail panel context
      // We can check that the close button is gone
      expect(screen.queryByRole('button', { name: /Close panel/i })).not.toBeInTheDocument();
    });
  });

  it('shows correct status when prerequisite is mastered', () => {
    const state = createInitialAppState();
    // Master basic_chords so strumming_patterns becomes available
    state.progress.skills = {
      basic_chords: {
        skillId: 'basic_chords',
        status: 'mastered',
        stars: 3,
        lastUpdatedAt: '2024-01-01T00:00:00Z',
      },
    };
    
    renderLearningPath(state);
    
    // strumming_patterns should be available since basic_chords is mastered
    const strummingNode = screen.getByText('Basic Strumming Patterns').closest('.skill-node');
    expect(strummingNode).toHaveClass('skill-node--available');
    
    // barre_chords should still be locked since strumming_patterns is not mastered
    const barreNode = screen.getByText('Barre Chords').closest('.skill-node');
    expect(barreNode).toHaveClass('skill-node--locked');
  });
});

