import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import type { AppState, ExperienceLevel, SkillStatus, SkillProgress, SongProficiency, ProgressState } from '../types/appState';
import './ExploratoryTesting.css';

export default function ExploratoryTesting() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'state' | 'navigation' | 'scenarios' | 'localStorage'>('state');
  const { appState, setAppState, resetAppState, hardReset } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  // Toggle with Ctrl+Shift+T
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

    const updateState = useCallback((path: string, value: unknown) => {
      setAppState((prev) => {
        const newState = JSON.parse(JSON.stringify(prev)) as AppState;
        const keys = path.split('.');
        type MutableRecord = Record<string, unknown>;
        let current: MutableRecord = newState as unknown as MutableRecord;

        for (let i = 0; i < keys.length - 1; i++) {
          const key = keys[i];
          const nextValue = current[key];
          if (typeof nextValue !== 'object' || nextValue === null) {
            current[key] = {};
          }
          current = current[key] as MutableRecord;
        }

        const finalKey = keys[keys.length - 1];
        current[finalKey] = value;
        return newState;
      });
    }, [setAppState]);

  const applyScenario = useCallback((scenario: () => AppState) => {
    setAppState(scenario());
  }, [setAppState]);

  const scenarios: Record<string, () => AppState> = {
    newUser: (): AppState => ({
      ...appState,
      userProfile: null,
      progress: {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      },
    }),
    beginnerWithProgress: (): AppState => ({
      ...appState,
      userProfile: {
        id: 'test-1',
        name: 'Test Beginner',
        experienceLevel: 'beginner' as ExperienceLevel,
        goals: ['Learn chords', 'Play songs'],
        createdAt: new Date().toISOString(),
      },
      progress: {
        lessons: {
          'lesson_basic_chords': {
            lessonId: 'lesson_basic_chords',
            completed: true,
            completedAt: new Date().toISOString(),
            practiceMinutes: 30,
            lastPracticedAt: new Date().toISOString(),
          },
        },
        skills: {
          'basic_chords': {
            skillId: 'basic_chords',
            status: 'mastered' as SkillStatus,
            stars: 3 as const,
            lastUpdatedAt: new Date().toISOString(),
          } as SkillProgress,
        } as Record<string, SkillProgress>,
        songs: {},
        practiceTime: { totalMinutes: 30, weekly: [] },
      } as ProgressState,
    }),
    intermediateWithSongs: (): AppState => ({
      ...appState,
      userProfile: {
        id: 'test-2',
        name: 'Test Intermediate',
        experienceLevel: 'intermediate' as ExperienceLevel,
        goals: ['Master songs', 'Improve technique'],
        createdAt: new Date().toISOString(),
      },
      progress: {
        lessons: {
          'lesson_basic_chords': {
            lessonId: 'lesson_basic_chords',
            completed: true,
            completedAt: new Date().toISOString(),
            practiceMinutes: 60,
            lastPracticedAt: new Date().toISOString(),
          },
        },
        skills: {
          'basic_chords': {
            skillId: 'basic_chords',
            status: 'mastered' as SkillStatus,
            stars: 3 as const,
            lastUpdatedAt: new Date().toISOString(),
          } as SkillProgress,
        } as Record<string, SkillProgress>,
        songs: {
          'wonderwall': {
            songId: 'wonderwall',
            proficiency: 'learning' as SongProficiency,
            mastered: false,
            targetTempoBpm: 87,
            currentTempoPercent: 75,
            lastPracticedAt: new Date().toISOString(),
          },
        },
        practiceTime: { totalMinutes: 120, weekly: [] },
      } as ProgressState,
    }),
  };

  if (!isOpen) {
    return (
      <button
        className="exploratory-testing-toggle"
        onClick={() => setIsOpen(true)}
        title="Open Exploratory Testing (Ctrl+Shift+T)"
      >
        🧪
      </button>
    );
  }

  return (
    <div className="exploratory-testing-panel">
      <div className="exploratory-testing-header">
        <h2>🧪 Exploratory Testing</h2>
        <button onClick={() => setIsOpen(false)} className="close-btn">×</button>
      </div>

      <div className="exploratory-testing-tabs">
        <button
          className={activeTab === 'state' ? 'active' : ''}
          onClick={() => setActiveTab('state')}
        >
          State
        </button>
        <button
          className={activeTab === 'navigation' ? 'active' : ''}
          onClick={() => setActiveTab('navigation')}
        >
          Navigation
        </button>
        <button
          className={activeTab === 'scenarios' ? 'active' : ''}
          onClick={() => setActiveTab('scenarios')}
        >
          Scenarios
        </button>
        <button
          className={activeTab === 'localStorage' ? 'active' : ''}
          onClick={() => setActiveTab('localStorage')}
        >
          localStorage
        </button>
      </div>

      <div className="exploratory-testing-content">
        {activeTab === 'state' && (
          <StateViewer appState={appState} updateState={updateState} />
        )}

        {activeTab === 'navigation' && (
          <NavigationPanel navigate={navigate} currentPath={location.pathname} />
        )}

        {activeTab === 'scenarios' && (
          <ScenariosPanel
            scenarios={scenarios}
            applyScenario={applyScenario}
            resetAppState={resetAppState}
            hardReset={hardReset}
          />
        )}

        {activeTab === 'localStorage' && (
          <LocalStorageViewer />
        )}
      </div>
    </div>
  );
}

function StateViewer({
  appState,
  updateState,
}: {
  appState: AppState;
  updateState: (path: string, value: unknown) => void;
}) {
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const startEdit = (path: string, currentValue: unknown) => {
    setEditingPath(path);
    setEditValue(JSON.stringify(currentValue));
  };

  const saveEdit = () => {
    if (editingPath) {
      try {
        const parsed = JSON.parse(editValue);
        updateState(editingPath, parsed);
        setEditingPath(null);
      } catch (e) {
        alert('Invalid JSON: ' + (e as Error).message);
      }
    }
  };

  const cancelEdit = () => {
    setEditingPath(null);
    setEditValue('');
  };

  return (
    <div className="state-viewer">
      <div className="state-section">
        <h3>User Profile</h3>
        {appState.userProfile ? (
          <StateField
            label="Name"
            path="userProfile.name"
            value={appState.userProfile.name}
            editingPath={editingPath}
            editValue={editValue}
            onStartEdit={startEdit}
            onSave={saveEdit}
            onCancel={cancelEdit}
            onValueChange={setEditValue}
          />
        ) : (
          <p className="null-value">null</p>
        )}
      </div>

      <div className="state-section">
        <h3>Settings</h3>
        <StateField
          label="Left Handed Mode"
          path="settings.leftHandedMode"
          value={appState.settings.leftHandedMode}
          editingPath={editingPath}
          editValue={editValue}
          onStartEdit={startEdit}
          onSave={saveEdit}
          onCancel={cancelEdit}
          onValueChange={setEditValue}
        />
        <StateField
          label="Master Volume"
          path="settings.masterVolume"
          value={appState.settings.masterVolume}
          editingPath={editingPath}
          editValue={editValue}
          onStartEdit={startEdit}
          onSave={saveEdit}
          onCancel={cancelEdit}
          onValueChange={setEditValue}
        />
      </div>

      <div className="state-section">
        <h3>Progress</h3>
        <div className="progress-stats">
          <p>Lessons: {Object.keys(appState.progress.lessons).length}</p>
          <p>Skills: {Object.keys(appState.progress.skills).length}</p>
          <p>Songs: {Object.keys(appState.progress.songs).length}</p>
          <p>Total Practice: {appState.progress.practiceTime.totalMinutes} min</p>
        </div>
      </div>

      <div className="state-section">
        <h3>Raw JSON</h3>
        <pre className="json-viewer">{JSON.stringify(appState, null, 2)}</pre>
      </div>
    </div>
  );
}

function StateField({
  label,
  path,
  value,
  editingPath,
  editValue,
  onStartEdit,
  onSave,
  onCancel,
  onValueChange,
}: {
  label: string;
  path: string;
  value: unknown;
  editingPath: string | null;
  editValue: string;
  onStartEdit: (path: string, value: unknown) => void;
  onSave: () => void;
  onCancel: () => void;
  onValueChange: (value: string) => void;
}) {
  const isEditing = editingPath === path;

  if (isEditing) {
    return (
      <div className="state-field">
        <label>{label}:</label>
        <input
          type="text"
          value={editValue}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSave();
            if (e.key === 'Escape') onCancel();
          }}
          autoFocus
        />
        <button onClick={onSave}>✓</button>
        <button onClick={onCancel}>✗</button>
      </div>
    );
  }

  return (
    <div className="state-field">
      <label>{label}:</label>
      <span className="value-display">{String(value)}</span>
      <button onClick={() => onStartEdit(path, value)} className="edit-btn">Edit</button>
    </div>
  );
}

function NavigationPanel({
  navigate,
  currentPath,
}: {
  navigate: (path: string) => void;
  currentPath: string;
}) {
  const routes = [
    { path: '/', label: 'Dashboard' },
    { path: '/onboarding', label: 'Onboarding' },
    { path: '/path', label: 'Learning Path' },
    { path: '/lessons/lesson_basic_chords', label: 'Lesson: Basic Chords' },
    { path: '/lessons/lesson_strumming', label: 'Lesson: Strumming' },
    { path: '/songs', label: 'Songs' },
    { path: '/songs/wonderwall', label: 'Song: Wonderwall' },
    { path: '/songs/house_of_rising_sun', label: 'Song: House of Rising Sun' },
    { path: '/theory', label: 'Theory' },
    { path: '/theory/theory_chord_construction', label: 'Theory: Chord Construction' },
    { path: '/theory/theory_major_scale', label: 'Theory: Major Scale' },
    { path: '/tuner', label: 'Tuner' },
    { path: '/metronome', label: 'Metronome' },
    { path: '/settings', label: 'Settings' },
  ];

  return (
    <div className="navigation-panel">
      <p className="current-path">Current: <strong>{currentPath}</strong></p>
      <div className="route-buttons">
        {routes.map(route => (
          <button
            key={route.path}
            onClick={() => navigate(route.path)}
            className={currentPath === route.path ? 'active-route' : ''}
          >
            {route.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ScenariosPanel({
  scenarios,
  applyScenario,
  resetAppState,
  hardReset,
}: {
  scenarios: Record<string, () => AppState>;
  applyScenario: (scenario: () => AppState) => void;
  resetAppState: () => void;
  hardReset: () => void;
}) {
  return (
    <div className="scenarios-panel">
      <h3>Test Scenarios</h3>
      <div className="scenario-buttons">
        <button onClick={() => applyScenario(scenarios.newUser)}>
          New User (No Profile)
        </button>
        <button onClick={() => applyScenario(scenarios.beginnerWithProgress)}>
          Beginner with Progress
        </button>
        <button onClick={() => applyScenario(scenarios.intermediateWithSongs)}>
          Intermediate with Songs
        </button>
      </div>

      <h3>Reset Actions</h3>
      <div className="reset-buttons">
        <button onClick={resetAppState} className="warning">
          Reset State (Keep localStorage)
        </button>
        <button onClick={hardReset} className="danger">
          Hard Reset (Clear localStorage)
        </button>
      </div>
    </div>
  );
}

function LocalStorageViewer() {
  const [storageData, setStorageData] = useState<string>('');

  useEffect(() => {
    const updateStorage = () => {
      const data: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          data[key] = localStorage.getItem(key) || '';
        }
      }
      setStorageData(JSON.stringify(data, null, 2));
    };
    updateStorage();
    const interval = setInterval(updateStorage, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="localstorage-viewer">
      <h3>localStorage Contents</h3>
      <pre className="json-viewer">{storageData || '{}'}</pre>
    </div>
  );
}
