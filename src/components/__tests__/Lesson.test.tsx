import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import Lesson from '../Lesson';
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
    getLesson: vi.fn((id: string) => {
      if (id === 'lesson_basic_chords') {
        return {
          id: 'lesson_basic_chords',
          title: 'Basic Open Chords',
          difficulty: 1,
          skillTags: ['basic_chords'],
          sections: [
            {
              id: 'section_1',
              title: 'Introduction to Open Chords',
              type: 'video',
              estimatedMinutes: 5,
            },
            {
              id: 'section_2',
              title: 'Practice Exercise',
              type: 'exercise',
              estimatedMinutes: 10,
            },
            {
              id: 'section_3',
              title: 'Playalong Practice',
              type: 'playalong',
              estimatedMinutes: 15,
              backingTrackId: 'track_1',
            },
          ],
        };
      }
      return undefined;
    }),
  };
});

describe('Lesson', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderLesson = (lessonId: string, initialState = createInitialAppState()) => {
    vi.mocked(loadAppState).mockReturnValue(initialState);

    return render(
      <MemoryRouter initialEntries={[`/lessons/${lessonId}`]}>
        <AppProvider>
          <Routes>
            <Route path="/lessons/:lessonId" element={<Lesson />} />
            <Route path="/path" element={<div>Learning Path</div>} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );
  };

  it('renders lesson title and metadata', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText('Basic Open Chords')).toBeInTheDocument();
    expect(screen.getByText(/Difficulty:/i)).toBeInTheDocument();
  });

  it('displays all lesson sections', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText('Introduction to Open Chords')).toBeInTheDocument();
    expect(screen.getByText('Practice Exercise')).toBeInTheDocument();
    expect(screen.getByText('Playalong Practice')).toBeInTheDocument();
  });

  it('displays section types correctly', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText('video')).toBeInTheDocument();
    expect(screen.getByText('exercise')).toBeInTheDocument();
    expect(screen.getByText('playalong')).toBeInTheDocument();
  });

  it('displays backing track info for playalong sections', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText(/Backing Track: track_1/i)).toBeInTheDocument();
  });

  it('shows "Mark lesson as completed" button when lesson is not completed', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText(/Mark Lesson as Completed/i)).toBeInTheDocument();
  });

  it('marks lesson as completed when button is clicked', async () => {
    const initialState = createInitialAppState();
    renderLesson('lesson_basic_chords', initialState);

    const completeButton = screen.getByText(/Mark Lesson as Completed/i);
    fireEvent.click(completeButton);

    await waitFor(() => {
      expect(screen.getByText(/Lesson Completed/i)).toBeInTheDocument();
    });
  });

  it('shows completion status when lesson is already completed', () => {
    const initialState = createInitialAppState();
    initialState.progress.lessons = {
      lesson_basic_chords: {
        lessonId: 'lesson_basic_chords',
        completed: true,
        completedAt: '2024-01-01T00:00:00Z',
        practiceMinutes: 30,
        lastPracticedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLesson('lesson_basic_chords', initialState);
    expect(screen.getByText(/Lesson Completed/i)).toBeInTheDocument();
    expect(screen.getByText(/Mark as Incomplete/i)).toBeInTheDocument();
  });

  it('allows marking completed lesson as incomplete', async () => {
    const initialState = createInitialAppState();
    initialState.progress.lessons = {
      lesson_basic_chords: {
        lessonId: 'lesson_basic_chords',
        completed: true,
        completedAt: '2024-01-01T00:00:00Z',
        practiceMinutes: 30,
        lastPracticedAt: '2024-01-01T00:00:00Z',
      },
    };

    renderLesson('lesson_basic_chords', initialState);
    const incompleteButton = screen.getByText(/Mark as Incomplete/i);
    fireEvent.click(incompleteButton);

    await waitFor(() => {
      expect(screen.getByText(/Mark Lesson as Completed/i)).toBeInTheDocument();
    });
  });

  it('displays error message when lesson is not found', () => {
    renderLesson('nonexistent_lesson');
    expect(screen.getByText(/Lesson Not Found/i)).toBeInTheDocument();
  });

  it('displays skill tags', () => {
    renderLesson('lesson_basic_chords');
    expect(screen.getByText('basic_chords')).toBeInTheDocument();
  });

  it('calculates and displays total estimated minutes', () => {
    renderLesson('lesson_basic_chords');
    // Total should be 5 + 10 + 15 = 30 minutes
    expect(screen.getByText(/30 min/i)).toBeInTheDocument();
  });

  it('has back button that navigates to learning path', () => {
    renderLesson('lesson_basic_chords');
    const backButton = screen.getByText(/Back to Learning Path/i);
    expect(backButton).toBeInTheDocument();
    fireEvent.click(backButton);
    expect(screen.getByText('Learning Path')).toBeInTheDocument();
  });
});

