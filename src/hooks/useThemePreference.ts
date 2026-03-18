import { useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import type { ThemePreference } from '../types/appState';

export function useThemePreference() {
  const { appState, setAppState } = useAppContext();
  const preference = appState.settings.themePreference;

  const setThemePreference = useCallback(
    (nextPreference: ThemePreference) => {
      setAppState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          themePreference: nextPreference,
        },
      }));
    },
    [setAppState],
  );

  return {
    themePreference: preference,
    setThemePreference,
  };
}
