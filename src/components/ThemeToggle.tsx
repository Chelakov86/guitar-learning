import type { ThemePreference } from '../types/appState';
import { useThemePreference } from '../hooks/useThemePreference';

const OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: string;
  srLabel: string;
}> = [
  {
    value: 'system',
    label: 'System',
    icon: '🌓',
    srLabel: 'Match system preference',
  },
  {
    value: 'light',
    label: 'Light',
    icon: '☀️',
    srLabel: 'Always use light theme',
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: '🌙',
    srLabel: 'Always use dark theme',
  },
];

type ThemeToggleProps = {
  variant?: 'floating' | 'inline';
  ariaLabel?: string;
};

export default function ThemeToggle({
  variant = 'inline',
  ariaLabel = 'Theme preference',
}: ThemeToggleProps) {
  const { themePreference, setThemePreference } = useThemePreference();

  return (
    <div
      className={`theme-toggle theme-toggle--${variant}`}
      role="group"
      aria-label={ariaLabel}
    >
      {OPTIONS.map((option) => {
        const isActive = themePreference === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`theme-toggle__button ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            onClick={() => setThemePreference(option.value)}
          >
            <span className="theme-toggle__icon" aria-hidden="true">
              {option.icon}
            </span>
            <span className="theme-toggle__label">{option.label}</span>
            <span className="sr-only">{option.srLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
