import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import OnboardingGuard from '../OnboardingGuard';
import Onboarding from '../Onboarding';
import Dashboard from '../Dashboard';
import { loadAppState } from '../../services/localStorageAdapter';
import { createInitialAppState } from '../../types/appState';
import type { AppState } from '../../types/appState';

// Mock the localStorageAdapter
vi.mock('../../services/localStorageAdapter', () => {
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn(),
    clearAppState: vi.fn(),
  };
});

describe('OnboardingGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows access to /onboarding when userProfile is null', () => {
    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);

    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <AppProvider>
          <OnboardingGuard>
            <Routes>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/" element={<Dashboard />} />
            </Routes>
          </OnboardingGuard>
        </AppProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome to Guitar Learning!')).toBeInTheDocument();
  });

  it('redirects to /onboarding when userProfile is null and navigating to /', async () => {
    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppProvider>
          <OnboardingGuard>
            <Routes>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/" element={<Dashboard />} />
            </Routes>
          </OnboardingGuard>
        </AppProvider>
      </MemoryRouter>
    );

    // Should redirect to onboarding, so Dashboard should not be visible
    await waitFor(() => {
      expect(screen.queryByText(/Welcome back/i)).not.toBeInTheDocument();
      expect(screen.getByText('Welcome to Guitar Learning!')).toBeInTheDocument();
    });
  });

  it('allows access to main routes when userProfile is not null', () => {
    const initialState: AppState = {
      ...createInitialAppState(),
      userProfile: {
        id: 'user-1',
        name: 'Test User',
        experienceLevel: 'beginner',
        goals: ['learn chords'],
        createdAt: new Date().toISOString(),
      },
    };
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppProvider>
          <OnboardingGuard>
            <Routes>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/" element={<Dashboard />} />
            </Routes>
          </OnboardingGuard>
        </AppProvider>
      </MemoryRouter>
    );

    // Dashboard should render with welcome message
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
  });

  it('redirects to /onboarding when userProfile is null and navigating to protected routes', async () => {
    const initialState = createInitialAppState();
    vi.mocked(loadAppState).mockReturnValueOnce(initialState);

    const routes = ['/', '/path', '/songs', '/theory', '/tuner', '/metronome', '/settings'];

    for (const route of routes) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <AppProvider>
            <OnboardingGuard>
              <Routes>
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="*" element={<div>Protected Content</div>} />
              </Routes>
            </OnboardingGuard>
          </AppProvider>
        </MemoryRouter>
      );

      // Should redirect to onboarding, so protected content should not be visible
      await waitFor(() => {
        expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
        expect(screen.getByText('Welcome to Guitar Learning!')).toBeInTheDocument();
      });
      unmount();
    }
  });
});

