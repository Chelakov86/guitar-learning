import { useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import type { ThemePreference } from '../types/appState';

type ResolvedTheme = 'light' | 'dark';

const THEME_MEDIA_QUERY = '(prefers-color-scheme: dark)';

const resolveTheme = (
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme => {
  if (preference === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  return preference;
};

export default function ThemeManager() {
  const { appState } = useAppContext();
  const preference = appState.settings.themePreference;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const mediaQuery = window.matchMedia(THEME_MEDIA_QUERY);
    const root = document.documentElement;
    let frame: number | null = null;

    const applyTheme = () => {
      const effectiveTheme = resolveTheme(preference, mediaQuery.matches);
      root.setAttribute('data-theme', effectiveTheme);
      root.setAttribute('data-theme-mode', preference);
      root.style.setProperty('color-scheme', effectiveTheme);
    };

    const handleChange = () => {
      if (frame) {
        cancelAnimationFrame(frame);
      }
      frame = window.requestAnimationFrame(applyTheme);
    };

    applyTheme();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
    } else {
      mediaQuery.addListener(handleChange);
    }

    return () => {
      if (frame) {
        cancelAnimationFrame(frame);
      }
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleChange);
      } else {
        mediaQuery.removeListener(handleChange);
      }
    };
  }, [preference]);

  return null;
}
