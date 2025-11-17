import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AppState } from '../types/appState';
import { createInitialAppState } from '../types/appState';
import { loadAppState, saveAppState, clearAppState } from '../services/localStorageAdapter';

interface AppContextValue {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  resetAppState: () => void;
  hardReset: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());

  // Persist appState to localStorage whenever it changes
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  // Reset to initial state (keeps localStorage)
  const resetAppState = useCallback(() => {
    setAppState(createInitialAppState());
  }, []);

  // Hard reset: clear localStorage and reset to initial state
  const hardReset = useCallback(() => {
    clearAppState();
    setAppState(createInitialAppState());
  }, []);

  const value: AppContextValue = {
    appState,
    setAppState,
    resetAppState,
    hardReset,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = (): AppContextValue => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

