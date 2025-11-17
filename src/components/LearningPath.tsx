import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { skills } from '../data/skills';
import { computeSkillStatus } from '../services/progressService';
import type { SkillNode } from '../types/content';
import type { SkillStatus } from '../types/appState';
import './LearningPath.css';

export default function LearningPath() {
  const { appState } = useAppContext();
  const { progress } = appState;
  const navigate = useNavigate();
  const [selectedNode, setSelectedNode] = useState<SkillNode | null>(null);

  // Compute status for each skill
  const skillStatuses = useMemo(() => {
    const statuses: Record<string, SkillStatus> = {};
    skills.forEach(skill => {
      statuses[skill.id] = computeSkillStatus(skill, progress);
    });
    return statuses;
  }, [progress]);

  // Calculate bounds for the world map
  const bounds = useMemo(() => {
    if (skills.length === 0) {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    }
    const xs = skills.map(s => s.worldPosition.x);
    const ys = skills.map(s => s.worldPosition.y);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  }, []);

  // Calculate padding and scale
  const padding = 100;
  const width = Math.max(800, bounds.maxX - bounds.minX + padding * 2);
  const height = Math.max(600, bounds.maxY - bounds.minY + padding * 2);

  const handleNodeClick = (skill: SkillNode) => {
    setSelectedNode(skill);
  };

  const handleClosePanel = () => {
    setSelectedNode(null);
  };

  const handleOpenLesson = (lessonId: string) => {
    navigate(`/lessons/${lessonId}`);
  };

  const handleOpenSong = (songId: string) => {
    navigate(`/songs/${songId}`);
  };

  const getStatusColor = (status: SkillStatus): string => {
    switch (status) {
      case 'locked':
        return '#666';
      case 'available':
        return '#646cff';
      case 'in_progress':
        return '#ffa500';
      case 'mastered':
        return '#4caf50';
      default:
        return '#666';
    }
  };

  const getStatusLabel = (status: SkillStatus): string => {
    switch (status) {
      case 'locked':
        return '🔒 Locked';
      case 'available':
        return '✨ Available';
      case 'in_progress':
        return '🔄 In Progress';
      case 'mastered':
        return '✅ Mastered';
      default:
        return status;
    }
  };

  const getNodeClassName = (status: SkillStatus): string => {
    return `skill-node skill-node--${status}`;
  };

  return (
    <div className="learning-path">
      <header className="learning-path-header">
        <h1>Learning Path 🗺️</h1>
        <p className="learning-path-subtitle">
          Explore your guitar learning journey. Click on nodes to see details and start learning.
        </p>
      </header>

      <div className="learning-path-container">
        <div className="world-map-container">
          <div
            className="world-map"
            style={{
              width: `${width}px`,
              height: `${height}px`,
              position: 'relative',
            }}
          >
            {/* Draw connections between prerequisites */}
            {skills.map(skill => {
              return skill.prerequisites.map(prereqId => {
                const prereq = skills.find(s => s.id === prereqId);
                if (!prereq) return null;

                const startX = prereq.worldPosition.x - bounds.minX + padding;
                const startY = prereq.worldPosition.y - bounds.minY + padding;
                const endX = skill.worldPosition.x - bounds.minX + padding;
                const endY = skill.worldPosition.y - bounds.minY + padding;

                return (
                  <svg
                    key={`${prereqId}-${skill.id}`}
                    className="connection-line"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: '100%',
                      height: '100%',
                      pointerEvents: 'none',
                      zIndex: 0,
                    }}
                  >
                    <line
                      x1={startX}
                      y1={startY}
                      x2={endX}
                      y2={endY}
                      stroke="rgba(100, 108, 255, 0.3)"
                      strokeWidth="2"
                    />
                  </svg>
                );
              });
            })}

            {/* Render skill nodes */}
            {skills.map(skill => {
              const status = skillStatuses[skill.id];
              const x = skill.worldPosition.x - bounds.minX + padding;
              const y = skill.worldPosition.y - bounds.minY + padding;
              const skillProgress = progress.skills[skill.id];

              return (
                <div
                  key={skill.id}
                  className={getNodeClassName(status)}
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                    backgroundColor: getStatusColor(status),
                    transform: 'translate(-50%, -50%)',
                  }}
                  onClick={() => handleNodeClick(skill)}
                  title={skill.name}
                >
                  <div className="skill-node-content">
                    <div className="skill-node-icon">
                      {status === 'locked' && '🔒'}
                      {status === 'available' && '✨'}
                      {status === 'in_progress' && '🔄'}
                      {status === 'mastered' && '✅'}
                    </div>
                    <div className="skill-node-name">{skill.name}</div>
                    {skillProgress && skillProgress.stars > 0 && (
                      <div className="skill-node-stars">
                        {'⭐'.repeat(skillProgress.stars)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar panel for selected node */}
        {selectedNode && (
          <div className="skill-detail-panel">
            <button
              className="close-panel-button"
              onClick={handleClosePanel}
              aria-label="Close panel"
            >
              ×
            </button>
            <div className="skill-detail-content">
              <h2 className="skill-detail-title">{selectedNode.name}</h2>
              <div className="skill-detail-status">
                <span
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(skillStatuses[selectedNode.id]) }}
                >
                  {getStatusLabel(skillStatuses[selectedNode.id])}
                </span>
              </div>
              <p className="skill-detail-description">{selectedNode.description}</p>

              {selectedNode.difficulty && (
                <div className="skill-detail-meta">
                  <span className="meta-label">Difficulty:</span>
                  <span className="meta-value">{selectedNode.difficulty}/5</span>
                </div>
              )}

              {selectedNode.prerequisites.length > 0 && (
                <div className="skill-detail-prerequisites">
                  <span className="meta-label">Prerequisites:</span>
                  <div className="prerequisites-list">
                    {selectedNode.prerequisites.map(prereqId => {
                      const prereq = skills.find(s => s.id === prereqId);
                      const prereqStatus = prereq ? skillStatuses[prereqId] : 'locked';
                      return (
                        <span
                          key={prereqId}
                          className={`prerequisite-tag prerequisite-tag--${prereqStatus}`}
                        >
                          {prereq?.name || prereqId}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="skill-detail-actions">
                {selectedNode.relatedLessonId && (
                  <button
                    className="action-button action-button--primary"
                    onClick={() => handleOpenLesson(selectedNode.relatedLessonId!)}
                    disabled={skillStatuses[selectedNode.id] === 'locked'}
                  >
                    📚 Open Related Lesson
                  </button>
                )}

                {selectedNode.relatedSongIds && selectedNode.relatedSongIds.length > 0 && (
                  <div className="song-actions">
                    {selectedNode.relatedSongIds.map((songId, index) => (
                      <button
                        key={songId}
                        className="action-button action-button--secondary"
                        onClick={() => handleOpenSong(songId)}
                        disabled={skillStatuses[selectedNode.id] === 'locked'}
                      >
                        🎵 Open Song {index + 1}
                      </button>
                    ))}
                  </div>
                )}

                {!selectedNode.relatedLessonId &&
                  (!selectedNode.relatedSongIds || selectedNode.relatedSongIds.length === 0) && (
                    <p className="no-actions-message">
                      No related content available for this skill yet.
                    </p>
                  )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
