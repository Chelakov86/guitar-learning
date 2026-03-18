import type { ProgressState } from '../types/appState';
import type { SkillNode, Song } from '../types/content';

/**
 * Get the total count of completed lessons
 */
export function getLessonCount(progress: ProgressState): number {
  return Object.values(progress.lessons).filter(lesson => lesson.completed).length;
}

/**
 * Get the count of mastered skills
 */
export function getMasteredSkillCount(progress: ProgressState): number {
  return Object.values(progress.skills).filter(skill => skill.status === 'mastered').length;
}

/**
 * Get the count of mastered songs (mastered flag or performance_ready proficiency)
 */
export function getMasteredSongCount(progress: ProgressState): number {
  return Object.values(progress.songs).filter(song => 
    (song.mastered !== undefined ? song.mastered : false) || song.proficiency === 'performance_ready'
  ).length;
}

/**
 * Get practice minutes from the last week
 * Returns the minutes from the most recent week entry, or 0 if no data
 */
export function getLastWeekPracticeMinutes(progress: ProgressState): number {
  const weekly = progress.practiceTime.weekly;
  if (weekly.length === 0) {
    return 0;
  }
  
  // Sort by weekStart descending to get the most recent week
  const sorted = [...weekly].sort((a, b) => 
    new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime()
  );
  
  return sorted[0].minutes;
}

/**
 * Get recommended skills (3-6 available but not mastered skills)
 * Heuristics:
 * - Only return skills that are available (not locked, not mastered)
 * - Sort by difficulty close to user's current experience level
 * - Favor skills with unmet prerequisites (available but not started)
 */
export function getRecommendedSkills(
  progress: ProgressState,
  allSkills: SkillNode[]
): SkillNode[] {
  // Filter to available but not mastered skills
  const availableSkills = allSkills.filter(skill => {
    const skillProgress = progress.skills[skill.id];
    if (!skillProgress) {
      // If no progress, check if prerequisites are met
      return arePrerequisitesMet(skill.prerequisites, progress);
    }
    return skillProgress.status === 'available';
  });

  // Sort by:
  // 1. Skills with unmet prerequisites (available but not started) first
  // 2. Then by difficulty (ascending, so easier skills first)
  const sorted = availableSkills.sort((a, b) => {
    const aProgress = progress.skills[a.id];
    const bProgress = progress.skills[b.id];
    
    // Prioritize skills that haven't been started yet (no progress or stars === 0)
    const aNotStarted = !aProgress || aProgress.stars === 0;
    const bNotStarted = !bProgress || bProgress.stars === 0;
    
    if (aNotStarted !== bNotStarted) {
      return aNotStarted ? -1 : 1;
    }
    
    // Then sort by difficulty
    const aDiff = a.difficulty || 3;
    const bDiff = b.difficulty || 3;
    return aDiff - bDiff;
  });

  // Return 3-6 skills
  return sorted.slice(0, 6);
}

/**
 * Get recommended songs (3-6 songs matching user skill level and not mastered)
 * Heuristics:
 * - Only return songs that are not performance_ready
 * - Match difficulty to user's current skill level
 * - Favor songs where required skills are mostly met
 */
export function getRecommendedSongs(
  progress: ProgressState,
  allSongs: Song[]
): Song[] {
  // Filter to songs that are not mastered
  const notMasteredSongs = allSongs.filter(song => {
    const songProgress = progress.songs[song.id];
    return !songProgress || songProgress.proficiency !== 'performance_ready';
  });

  // Score each song based on:
  // 1. How many required skills are mastered
  // 2. Difficulty (prefer songs close to user's skill level)
  const scored = notMasteredSongs.map(song => {
    const songProgress = progress.songs[song.id];
    const requiredSkills = song.requiredSkills || [];
    
    // Count mastered required skills
    const masteredCount = requiredSkills.filter(skillId => {
      const skillProgress = progress.skills[skillId];
      return skillProgress?.status === 'mastered';
    }).length;
    
    const skillMatchScore = requiredSkills.length > 0 
      ? masteredCount / requiredSkills.length 
      : 0.5; // If no required skills, give neutral score
    
    // Prefer songs that are not started or in learning phase
    const progressScore = !songProgress || songProgress.proficiency === 'not_started' ? 1 : 0.8;
    
    return {
      song,
      score: skillMatchScore * 0.7 + progressScore * 0.3,
      masteredSkills: masteredCount,
      totalRequired: requiredSkills.length,
    };
  });

  // Sort by score descending, then by difficulty ascending
  const sorted = scored.sort((a, b) => {
    if (Math.abs(a.score - b.score) > 0.1) {
      return b.score - a.score;
    }
    return a.song.difficulty - b.song.difficulty;
  });

  // Return 3-6 songs
  return sorted.slice(0, 6).map(item => item.song);
}

/**
 * Compute the status of a skill based on prerequisites and current progress
 * - locked: if any prerequisites are not mastered
 * - available: if all prerequisites are mastered but this skill is not mastered
 * - mastered: if explicitly marked as mastered
 * - in_progress: if skill has progress but is not mastered
 */
export function computeSkillStatus(
  skill: SkillNode,
  progress: ProgressState
): 'locked' | 'available' | 'in_progress' | 'mastered' {
  const skillProgress = progress.skills[skill.id];
  
  // If explicitly marked as mastered, return mastered
  if (skillProgress?.status === 'mastered') {
    return 'mastered';
  }
  
  // Check prerequisites
  if (skill.prerequisites.length > 0) {
    const allPrerequisitesMet = skill.prerequisites.every(prereqId => {
      const prereqProgress = progress.skills[prereqId];
      return prereqProgress?.status === 'mastered';
    });
    
    if (!allPrerequisitesMet) {
      return 'locked';
    }
  }
  
  // All prerequisites met (or no prerequisites)
  // If there's progress but not mastered, it's in_progress
  if (skillProgress) {
    // If status is already in_progress, return it
    if (skillProgress.status === 'in_progress') {
      return 'in_progress';
    }
    // If there's any progress (stars > 0), it's in_progress
    if (skillProgress.stars > 0) {
      return 'in_progress';
    }
  }
  
  // All prerequisites met and no progress (or status is available), return available
  return 'available';
}

/**
 * Helper: Check if all prerequisites for a skill are met (mastered)
 */
function arePrerequisitesMet(prerequisites: string[], progress: ProgressState): boolean {
  if (prerequisites.length === 0) {
    return true; // No prerequisites means available
  }
  
  return prerequisites.every(prereqId => {
    const prereqProgress = progress.skills[prereqId];
    return prereqProgress?.status === 'mastered';
  });
}

