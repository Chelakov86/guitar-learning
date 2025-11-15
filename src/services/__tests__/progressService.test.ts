import { describe, expect, it } from 'vitest';
import type { ProgressState } from '../../types/appState';
import type { SkillNode, Song } from '../../types/content';
import {
  getLessonCount,
  getMasteredSkillCount,
  getMasteredSongCount,
  getLastWeekPracticeMinutes,
  getRecommendedSkills,
  getRecommendedSongs,
  computeSkillStatus,
} from '../progressService';

describe('progressService', () => {
  describe('getLessonCount', () => {
    it('returns 0 when no lessons are completed', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getLessonCount(progress)).toBe(0);
    });

    it('returns correct count of completed lessons', () => {
      const progress: ProgressState = {
        lessons: {
          'lesson1': {
            lessonId: 'lesson1',
            completed: true,
            completedAt: '2024-01-01T00:00:00Z',
            practiceMinutes: 30,
            lastPracticedAt: '2024-01-01T00:00:00Z',
          },
          'lesson2': {
            lessonId: 'lesson2',
            completed: false,
            completedAt: null,
            practiceMinutes: 10,
            lastPracticedAt: '2024-01-02T00:00:00Z',
          },
          'lesson3': {
            lessonId: 'lesson3',
            completed: true,
            completedAt: '2024-01-03T00:00:00Z',
            practiceMinutes: 45,
            lastPracticedAt: '2024-01-03T00:00:00Z',
          },
        },
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getLessonCount(progress)).toBe(2);
    });
  });

  describe('getMasteredSkillCount', () => {
    it('returns 0 when no skills are mastered', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          'skill1': {
            skillId: 'skill1',
            status: 'available',
            stars: 1,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getMasteredSkillCount(progress)).toBe(0);
    });

    it('returns correct count of mastered skills', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          'skill1': {
            skillId: 'skill1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
          'skill2': {
            skillId: 'skill2',
            status: 'available',
            stars: 1,
            lastUpdatedAt: '2024-01-02T00:00:00Z',
          },
          'skill3': {
            skillId: 'skill3',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-03T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getMasteredSkillCount(progress)).toBe(2);
    });
  });

  describe('getMasteredSongCount', () => {
    it('returns 0 when no songs are mastered', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {
          'song1': {
            songId: 'song1',
            proficiency: 'learning',
            mastered: false,
            targetTempoBpm: 120,
            currentTempoPercent: 75,
            lastPracticedAt: '2024-01-01T00:00:00Z',
          },
        },
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getMasteredSongCount(progress)).toBe(0);
    });

    it('returns correct count of mastered songs', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {
          'song1': {
            songId: 'song1',
            proficiency: 'performance_ready',
            mastered: true,
            targetTempoBpm: 120,
            currentTempoPercent: 100,
            lastPracticedAt: '2024-01-01T00:00:00Z',
          },
          'song2': {
            songId: 'song2',
            proficiency: 'learning',
            mastered: false,
            targetTempoBpm: 100,
            currentTempoPercent: 80,
            lastPracticedAt: '2024-01-02T00:00:00Z',
          },
          'song3': {
            songId: 'song3',
            proficiency: 'performance_ready',
            mastered: true,
            targetTempoBpm: 90,
            currentTempoPercent: 100,
            lastPracticedAt: '2024-01-03T00:00:00Z',
          },
        },
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getMasteredSongCount(progress)).toBe(2);
    });
  });

  describe('getLastWeekPracticeMinutes', () => {
    it('returns 0 when no weekly data exists', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };
      expect(getLastWeekPracticeMinutes(progress)).toBe(0);
    });

    it('returns minutes from the most recent week', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: {
          totalMinutes: 300,
          weekly: [
            {
              weekStart: '2024-01-01T00:00:00Z',
              minutes: 60,
            },
            {
              weekStart: '2024-01-08T00:00:00Z',
              minutes: 90,
            },
            {
              weekStart: '2024-01-15T00:00:00Z',
              minutes: 120,
            },
          ],
        },
      };
      expect(getLastWeekPracticeMinutes(progress)).toBe(120);
    });

    it('handles unsorted weekly data correctly', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: {
          totalMinutes: 200,
          weekly: [
            {
              weekStart: '2024-01-15T00:00:00Z',
              minutes: 120,
            },
            {
              weekStart: '2024-01-01T00:00:00Z',
              minutes: 60,
            },
            {
              weekStart: '2024-01-08T00:00:00Z',
              minutes: 90,
            },
          ],
        },
      };
      expect(getLastWeekPracticeMinutes(progress)).toBe(120);
    });
  });

  describe('getRecommendedSkills', () => {
    const mockSkills: SkillNode[] = [
      {
        id: 'skill1',
        name: 'Basic Chords',
        description: 'Learn basic chords',
        prerequisites: [],
        contentType: 'lesson',
        difficulty: 1,
        worldPosition: { x: 0, y: 0 },
      },
      {
        id: 'skill2',
        name: 'Strumming',
        description: 'Learn strumming',
        prerequisites: ['skill1'],
        contentType: 'lesson',
        difficulty: 2,
        worldPosition: { x: 100, y: 0 },
      },
      {
        id: 'skill3',
        name: 'Barre Chords',
        description: 'Learn barre chords',
        prerequisites: ['skill1', 'skill2'],
        contentType: 'lesson',
        difficulty: 3,
        worldPosition: { x: 200, y: 0 },
      },
    ];

    it('returns available skills when prerequisites are met', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          'skill1': {
            skillId: 'skill1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSkills(progress, mockSkills);
      expect(recommended.length).toBeGreaterThan(0);
      expect(recommended.some(s => s.id === 'skill2')).toBe(true);
    });

    it('does not return skills with unmet prerequisites', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSkills(progress, mockSkills);
      // skill1 has no prerequisites, so it should be available
      expect(recommended.some(s => s.id === 'skill1')).toBe(true);
      // skill2 requires skill1, so it should not be available
      expect(recommended.some(s => s.id === 'skill2')).toBe(false);
    });

    it('does not return mastered skills', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          'skill1': {
            skillId: 'skill1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSkills(progress, mockSkills);
      expect(recommended.some(s => s.id === 'skill1')).toBe(false);
    });

    it('returns at most 6 skills', () => {
      const manySkills: SkillNode[] = Array.from({ length: 10 }, (_, i) => ({
        id: `skill${i}`,
        name: `Skill ${i}`,
        description: `Description ${i}`,
        prerequisites: [],
        contentType: 'lesson',
        difficulty: 1,
        worldPosition: { x: i * 100, y: 0 },
      }));

      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSkills(progress, manySkills);
      expect(recommended.length).toBeLessThanOrEqual(6);
    });
  });

  describe('getRecommendedSongs', () => {
    const mockSongs: Song[] = [
      {
        id: 'song1',
        title: 'Easy Song',
        artist: 'Artist 1',
        style: 'rock',
        difficulty: 1,
        requiredSkills: ['skill1'],
        chordsUsed: ['C', 'G'],
        bpm: 120,
        sections: [],
      },
      {
        id: 'song2',
        title: 'Medium Song',
        artist: 'Artist 2',
        style: 'pop',
        difficulty: 3,
        requiredSkills: ['skill1', 'skill2'],
        chordsUsed: ['C', 'G', 'Am'],
        bpm: 100,
        sections: [],
      },
      {
        id: 'song3',
        title: 'Hard Song',
        artist: 'Artist 3',
        style: 'blues',
        difficulty: 5,
        requiredSkills: ['skill1', 'skill2', 'skill3'],
        chordsUsed: ['C', 'G', 'Am', 'F'],
        bpm: 90,
        sections: [],
      },
    ];

    it('does not return mastered songs', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {
          'song1': {
            songId: 'song1',
            proficiency: 'performance_ready',
            mastered: true,
            targetTempoBpm: 120,
            currentTempoPercent: 100,
            lastPracticedAt: '2024-01-01T00:00:00Z',
          },
        },
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSongs(progress, mockSongs);
      expect(recommended.some(s => s.id === 'song1')).toBe(false);
    });

    it('returns songs that are not mastered', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {
          'song1': {
            songId: 'song1',
            proficiency: 'learning',
            mastered: false,
            targetTempoBpm: 120,
            currentTempoPercent: 75,
            lastPracticedAt: '2024-01-01T00:00:00Z',
          },
        },
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSongs(progress, mockSongs);
      expect(recommended.length).toBeGreaterThan(0);
      expect(recommended.some(s => s.id === 'song2' || s.id === 'song3')).toBe(true);
    });

    it('returns at most 6 songs', () => {
      const manySongs: Song[] = Array.from({ length: 10 }, (_, i) => ({
        id: `song${i}`,
        title: `Song ${i}`,
        artist: `Artist ${i}`,
        style: 'rock',
        difficulty: 1,
        requiredSkills: [],
        chordsUsed: ['C'],
        bpm: 120,
        sections: [],
      }));

      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSongs(progress, manySongs);
      expect(recommended.length).toBeLessThanOrEqual(6);
    });

    it('prefers songs with met required skills', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          'skill1': {
            skillId: 'skill1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      const recommended = getRecommendedSongs(progress, mockSongs);
      // song1 only requires skill1 (which is mastered), so it should be prioritized
      expect(recommended.length).toBeGreaterThan(0);
      // The first recommended song should have better skill match
      if (recommended.length > 0) {
        expect(recommended[0].requiredSkills.length).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('computeSkillStatus', () => {
    const mockSkill: SkillNode = {
      id: 'test_skill',
      name: 'Test Skill',
      description: 'A test skill',
      prerequisites: [],
      contentType: 'lesson',
      worldPosition: { x: 0, y: 0 },
    };

    it('returns locked when prerequisites are not mastered', () => {
      const skill: SkillNode = {
        ...mockSkill,
        prerequisites: ['prereq1'],
      };
      const progress: ProgressState = {
        lessons: {},
        skills: {
          prereq1: {
            skillId: 'prereq1',
            status: 'available',
            stars: 0,
            lastUpdatedAt: null,
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(skill, progress)).toBe('locked');
    });

    it('returns available when all prerequisites are mastered and skill has no progress', () => {
      const skill: SkillNode = {
        ...mockSkill,
        prerequisites: ['prereq1'],
      };
      const progress: ProgressState = {
        lessons: {},
        skills: {
          prereq1: {
            skillId: 'prereq1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(skill, progress)).toBe('available');
    });

    it('returns available when skill has no prerequisites and no progress', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(mockSkill, progress)).toBe('available');
    });

    it('returns mastered when skill is explicitly marked as mastered', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          test_skill: {
            skillId: 'test_skill',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(mockSkill, progress)).toBe('mastered');
    });

    it('returns in_progress when skill has stars > 0 but is not mastered', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          test_skill: {
            skillId: 'test_skill',
            status: 'in_progress',
            stars: 2,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(mockSkill, progress)).toBe('in_progress');
    });

    it('returns in_progress when skill has stars > 0 even if status is available', () => {
      const progress: ProgressState = {
        lessons: {},
        skills: {
          test_skill: {
            skillId: 'test_skill',
            status: 'available',
            stars: 1,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(mockSkill, progress)).toBe('in_progress');
    });

    it('returns available when prerequisites are met but skill has no progress', () => {
      const skill: SkillNode = {
        ...mockSkill,
        prerequisites: ['prereq1', 'prereq2'],
      };
      const progress: ProgressState = {
        lessons: {},
        skills: {
          prereq1: {
            skillId: 'prereq1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
          prereq2: {
            skillId: 'prereq2',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(skill, progress)).toBe('available');
    });

    it('returns locked when at least one prerequisite is not mastered', () => {
      const skill: SkillNode = {
        ...mockSkill,
        prerequisites: ['prereq1', 'prereq2'],
      };
      const progress: ProgressState = {
        lessons: {},
        skills: {
          prereq1: {
            skillId: 'prereq1',
            status: 'mastered',
            stars: 3,
            lastUpdatedAt: '2024-01-01T00:00:00Z',
          },
          prereq2: {
            skillId: 'prereq2',
            status: 'available',
            stars: 0,
            lastUpdatedAt: null,
          },
        },
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(skill, progress)).toBe('locked');
    });

    it('returns locked when prerequisite does not exist in progress', () => {
      const skill: SkillNode = {
        ...mockSkill,
        prerequisites: ['prereq1'],
      };
      const progress: ProgressState = {
        lessons: {},
        skills: {},
        songs: {},
        practiceTime: { totalMinutes: 0, weekly: [] },
      };

      expect(computeSkillStatus(skill, progress)).toBe('locked');
    });
  });
});

