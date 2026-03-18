import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import OnboardingGuard from './components/OnboardingGuard';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import LearningPath from './components/LearningPath';
import Lesson from './components/Lesson';
import Songs from './components/Songs';
import Song from './components/Song';
import Theory from './components/Theory';
import TheoryArticle from './components/TheoryArticle';
import Tuner from './components/Tuner';
import Metronome from './components/Metronome';
import Settings from './components/Settings';
import ExploratoryTesting from './components/ExploratoryTesting';
import ThemeManager from './components/ThemeManager';
import ThemeToggle from './components/ThemeToggle';
import './components/ThemeToggle.css';
import './App.css';

function App() {
  return (
      <BrowserRouter>
        <AppProvider>
          <ThemeManager />
          <OnboardingGuard>
            <header className="app-top-bar">
              <ThemeToggle variant="inline" ariaLabel="Theme preference" />
            </header>
            <main className="app-content">
              <Routes>
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/" element={<Dashboard />} />
                <Route path="/path" element={<LearningPath />} />
                <Route path="/lessons/:lessonId" element={<Lesson />} />
                <Route path="/songs" element={<Songs />} />
                <Route path="/songs/:songId" element={<Song />} />
                <Route path="/theory" element={<Theory />} />
                <Route path="/theory/:articleId" element={<TheoryArticle />} />
                <Route path="/tuner" element={<Tuner />} />
                <Route path="/metronome" element={<Metronome />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </main>
            <ExploratoryTesting />
          </OnboardingGuard>
        </AppProvider>
      </BrowserRouter>
  );
}

export default App;
