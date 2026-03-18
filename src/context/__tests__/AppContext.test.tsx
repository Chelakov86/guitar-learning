import { describe, expect, it, beforeEach, vi } from 'vitest';
import React, { useEffect } from 'react';
import { render, act } from '@testing-library/react';
import { AppProvider, useAppContext } from '../AppContext';
import { clearAppState, loadAppState, saveAppState, APP_STORAGE_KEY } from '../../services/localStorageAdapter';
import { createInitialAppState } from '../../types/appState';
import type { AppState } from '../../types/appState';

// Mock the localStorageAdapter
vi.mock('../../services/localStorageAdapter', () => {
  const mockStore: Record<string, string> = {};
  
  return {
    loadAppState: vi.fn(() => createInitialAppState()),
    saveAppState: vi.fn((state: AppState) => {
      mockStore[APP_STORAGE_KEY] = JSON.stringify(state);
    }),
    clearAppState: vi.fn(() => {
      delete mockStore[APP_STORAGE_KEY];
    }),
    APP_STORAGE_KEY: 'guitar-app-v1',
  };
});

const TestComponent: React.FC<{ onContext?: (context: ReturnType<typeof useAppContext>) => void }> = ({ 
  onContext 
}) => {
  const context = useAppContext();
  
  useEffect(() => {
    onContext?.(context);
  }, [context, onContext]);
  
  return <div>Test Component</div>;
};

describe('AppContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads initial state from localStorageAdapter on mount', () => {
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

    let capturedContext: ReturnType<typeof useAppContext> | undefined;

    render(
      <AppProvider>
        <TestComponent onContext={(ctx) => { capturedContext = ctx; }} />
      </AppProvider>
    );

    expect(loadAppState).toHaveBeenCalledTimes(1);
    expect(capturedContext?.appState).toEqual(initialState);
  });

  it('persists appState changes to localStorage via saveAppState', () => {
    let capturedContext: ReturnType<typeof useAppContext> | undefined;

    render(
      <AppProvider>
        <TestComponent onContext={(ctx) => { capturedContext = ctx; }} />
      </AppProvider>
    );

    act(() => {
      capturedContext?.setAppState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          masterVolume: 0.5,
        },
      }));
    });

    // saveAppState should be called when state changes (via useEffect)
    expect(saveAppState).toHaveBeenCalled();
  });

  it('hardReset calls clearAppState and resets AppState to defaults', () => {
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

    let capturedContext: ReturnType<typeof useAppContext> | undefined;

    render(
      <AppProvider>
        <TestComponent onContext={(ctx) => { capturedContext = ctx; }} />
      </AppProvider>
    );

    expect(capturedContext?.appState.userProfile).not.toBeNull();

    act(() => {
      capturedContext?.hardReset();
    });

    expect(clearAppState).toHaveBeenCalledTimes(1);
    expect(capturedContext?.appState).toEqual(createInitialAppState());
    expect(capturedContext?.appState.userProfile).toBeNull();
  });

  it('resetAppState resets to initial state without clearing localStorage', () => {
    let capturedContext: ReturnType<typeof useAppContext> | undefined;

    render(
      <AppProvider>
        <TestComponent onContext={(ctx) => { capturedContext = ctx; }} />
      </AppProvider>
    );

    // Modify state first
    act(() => {
      capturedContext?.setAppState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          masterVolume: 0.3,
        },
      }));
    });

    const beforeReset = capturedContext?.appState.settings.masterVolume;
    expect(beforeReset).toBe(0.3);

    // Reset state
    act(() => {
      capturedContext?.resetAppState();
    });

    expect(capturedContext?.appState).toEqual(createInitialAppState());
    expect(clearAppState).not.toHaveBeenCalled();
  });

  it('useAppContext throws error when used outside AppProvider', () => {
    // Suppress console.error for this test
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<TestComponent />);
    }).toThrow('useAppContext must be used within an AppProvider');

    consoleSpy.mockRestore();
  });
});

