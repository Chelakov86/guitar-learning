import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getLesson } from '../services/contentService';
import type { LessonProgress } from '../types/appState';
import './Lesson.css';

export default function Lesson() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { appState, setAppState } = useAppContext();
  const navigate = useNavigate();

  const lesson = lessonId ? getLesson(lessonId) : undefined;
  const lessonProgress = lessonId ? appState.progress.lessons[lessonId] : undefined;
  const isCompleted = lessonProgress?.completed ?? false;

  if (!lesson) {
    return (
      <div className="lesson-page">
        <div className="lesson-error">
          <h2>Lesson Not Found</h2>
          <p>The lesson you're looking for doesn't exist.</p>
          <button onClick={() => navigate('/path')} className="button button--primary">
            Back to Learning Path
          </button>
        </div>
      </div>
    );
  }

  const handleMarkCompleted = () => {
    if (!lessonId) return;

    setAppState(prevState => {
      const currentProgress: LessonProgress = prevState.progress.lessons[lessonId] || {
        lessonId,
        completed: false,
        completedAt: null,
        practiceMinutes: 0,
        lastPracticedAt: null,
      };

      const updatedProgress: LessonProgress = {
        ...currentProgress,
        completed: true,
        completedAt: new Date().toISOString(),
      };

      return {
        ...prevState,
        progress: {
          ...prevState.progress,
          lessons: {
            ...prevState.progress.lessons,
            [lessonId]: updatedProgress,
          },
        },
      };
    });
  };

  const handleMarkIncomplete = () => {
    if (!lessonId) return;

    setAppState(prevState => {
      const currentProgress: LessonProgress = prevState.progress.lessons[lessonId];
      if (!currentProgress) return prevState;

      const updatedProgress: LessonProgress = {
        ...currentProgress,
        completed: false,
        completedAt: null,
      };

      return {
        ...prevState,
        progress: {
          ...prevState.progress,
          lessons: {
            ...prevState.progress.lessons,
            [lessonId]: updatedProgress,
          },
        },
      };
    });
  };

  const totalEstimatedMinutes = lesson.sections.reduce(
    (sum, section) => sum + section.estimatedMinutes,
    0
  );

  const getSectionIcon = (type: string) => {
    switch (type) {
      case 'video':
        return '🎥';
      case 'exercise':
        return '💪';
      case 'playalong':
        return '🎵';
      default:
        return '📝';
    }
  };

  return (
    <div className="lesson-page">
      <header className="lesson-header">
        <button onClick={() => navigate('/path')} className="back-button">
          ← Back to Learning Path
        </button>
        <h1 className="lesson-title">{lesson.title}</h1>
        <div className="lesson-meta">
          <span className="lesson-difficulty">
            Difficulty: {'⭐'.repeat(lesson.difficulty)}
          </span>
          <span className="lesson-duration">⏱️ {totalEstimatedMinutes} min</span>
        </div>
        {lesson.skillTags.length > 0 && (
          <div className="lesson-tags">
            {lesson.skillTags.map(tag => (
              <span key={tag} className="skill-tag">
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="lesson-content">
        <div className="lesson-sections">
          <h2 className="sections-title">Lesson Sections</h2>
          {lesson.sections.map((section, index) => (
            <div key={section.id} className="lesson-section">
              <div className="section-header">
                <span className="section-number">{index + 1}</span>
                <span className="section-icon">{getSectionIcon(section.type)}</span>
                <h3 className="section-title">{section.title}</h3>
                <span className="section-type">{section.type}</span>
                <span className="section-duration">{section.estimatedMinutes} min</span>
              </div>
              {section.type === 'playalong' && section.backingTrackId && (
                <div className="section-info">
                  <span className="backing-track-info">
                    🎵 Backing Track: {section.backingTrackId}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="lesson-actions">
          {isCompleted ? (
            <div className="completion-status completed">
              <span className="status-icon">✅</span>
              <div className="status-text">
                <strong>Lesson Completed</strong>
                {lessonProgress?.completedAt && (
                  <span className="completed-date">
                    Completed on{' '}
                    {new Date(lessonProgress.completedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <button
                onClick={handleMarkIncomplete}
                className="button button--secondary"
              >
                Mark as Incomplete
              </button>
            </div>
          ) : (
            <button
              onClick={handleMarkCompleted}
              className="button button--primary button--large"
            >
              ✅ Mark Lesson as Completed
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
