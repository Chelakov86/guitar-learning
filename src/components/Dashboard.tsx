import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import {
  getLessonCount,
  getMasteredSkillCount,
  getMasteredSongCount,
  getLastWeekPracticeMinutes,
  getRecommendedSkills,
  getRecommendedSongs,
} from '../services/progressService';
import { skills } from '../data/skills';
import { songs } from '../data/songs';
import './Dashboard.css';

export default function Dashboard() {
  const { appState } = useAppContext();
  const { progress, userProfile } = appState;

  // Calculate stats
  const lessonsCompleted = getLessonCount(progress);
  const skillsMastered = getMasteredSkillCount(progress);
  const songsMastered = getMasteredSongCount(progress);
  const weeklyPracticeMinutes = getLastWeekPracticeMinutes(progress);

  // Get recommendations
  const recommendedSkills = getRecommendedSkills(progress, skills);
  const recommendedSongs = getRecommendedSongs(progress, songs);

  const userName = userProfile?.name || 'Guitarist';

  return (
    <div className="page-shell dashboard-page">
      <header className="page-header">
        <p className="page-eyebrow">Practice pulse</p>
        <h1>Welcome back, {userName}! 🎸</h1>
        <p className="page-subtitle">Keep your streak alive with focused reps and quick shortcuts.</p>
      </header>

      <section className="surface-card dashboard-stat-grid">
        <div className="stat-card">
          <div className="stat-value">{lessonsCompleted}</div>
          <div className="stat-label">Lessons Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{skillsMastered}</div>
          <div className="stat-label">Skills Mastered</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{songsMastered}</div>
          <div className="stat-label">Songs Mastered</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{weeklyPracticeMinutes}</div>
          <div className="stat-label">Weekly Minutes</div>
        </div>
      </section>

      <section className="surface-card dashboard-section">
        <div className="section-heading">
          <h2>Recommended Skills</h2>
          <p>Build momentum with the next best reps tailored to your progress.</p>
        </div>
        {recommendedSkills.length > 0 ? (
          <div className="recommendations-row">
            {recommendedSkills.map((skill) => (
              <Link
                key={skill.id}
                to="/path"
                className="recommendation-card skill-card"
              >
                <h3 className="card-title">{skill.name}</h3>
                <p className="card-description">{skill.description}</p>
                {skill.difficulty && (
                  <div className="chip chip--accent">
                    Difficulty {skill.difficulty}/5
                  </div>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty-state">No recommended skills available. Great job on your progress!</p>
        )}
      </section>

      <section className="surface-card dashboard-section">
        <div className="section-heading">
          <h2>Recommended Songs</h2>
          <p>Bring theory to life with songs that match your current pace.</p>
        </div>
        {recommendedSongs.length > 0 ? (
          <div className="recommendations-row">
            {recommendedSongs.map((song) => (
              <Link
                key={song.id}
                to={`/songs/${song.id}`}
                className="recommendation-card song-card"
              >
                <h3 className="card-title">{song.title}</h3>
                <p className="card-artist">{song.artist}</p>
                <div className="song-meta">
                  <span className="tag">{song.style}</span>
                  <span className="chip chip--accent">Difficulty {song.difficulty}/5</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty-state">No recommended songs available. Keep practicing!</p>
        )}
      </section>

      <section className="surface-card dashboard-section">
        <div className="section-heading">
          <h2>Quick Navigation</h2>
          <p>Jump into the tools you reach for before each session.</p>
        </div>
        <div className="quick-nav">
          <Link to="/path" className="nav-button">
            <span className="nav-icon">🗺️</span>
            <span className="nav-label">Learning Path</span>
          </Link>
          <Link to="/songs" className="nav-button">
            <span className="nav-icon">🎵</span>
            <span className="nav-label">Song Library</span>
          </Link>
          <Link to="/theory" className="nav-button">
            <span className="nav-icon">📚</span>
            <span className="nav-label">Theory Library</span>
          </Link>
          <Link to="/tuner" className="nav-button">
            <span className="nav-icon">🎯</span>
            <span className="nav-label">Tuner</span>
          </Link>
          <Link to="/metronome" className="nav-button">
            <span className="nav-icon">⏱️</span>
            <span className="nav-label">Metronome</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
