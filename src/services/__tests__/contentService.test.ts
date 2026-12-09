import { describe, expect, it } from 'vitest';
import { skills } from '../../data/skills';
import { getLesson, getLessonsForSkill, getSong, getTheoryArticles, getTheoryArticle } from '../contentService';

describe('contentService', () => {
  it.each(skills)('resolves related content for $name', ({ relatedLessonId, relatedSongIds }) => {
    if (relatedLessonId) {
      expect(getLesson(relatedLessonId), relatedLessonId).toBeDefined();
    }

    for (const songId of relatedSongIds ?? []) {
      expect(getSong(songId), songId).toBeDefined();
    }
  });

  describe('getLesson', () => {
    it('returns a lesson when it exists', () => {
      const lesson = getLesson('lesson_basic_chords');
      expect(lesson).toBeDefined();
      expect(lesson?.id).toBe('lesson_basic_chords');
      expect(lesson?.title).toBe('Basic Open Chords');
    });

    it('returns undefined when lesson does not exist', () => {
      const lesson = getLesson('nonexistent_lesson');
      expect(lesson).toBeUndefined();
    });

    it('returns lesson with all required properties', () => {
      const lesson = getLesson('lesson_basic_chords');
      expect(lesson).toBeDefined();
      if (lesson) {
        expect(lesson.id).toBeDefined();
        expect(lesson.title).toBeDefined();
        expect(lesson.difficulty).toBeGreaterThanOrEqual(1);
        expect(lesson.difficulty).toBeLessThanOrEqual(5);
        expect(Array.isArray(lesson.skillTags)).toBe(true);
        expect(Array.isArray(lesson.sections)).toBe(true);
      }
    });

    it('returns lesson with valid sections', () => {
      const lesson = getLesson('lesson_basic_chords');
      expect(lesson).toBeDefined();
      if (lesson && lesson.sections.length > 0) {
        const section = lesson.sections[0];
        expect(section.id).toBeDefined();
        expect(section.title).toBeDefined();
        expect(['video', 'exercise', 'playalong']).toContain(section.type);
        expect(section.estimatedMinutes).toBeGreaterThan(0);
      }
    });
  });

  describe('getLessonsForSkill', () => {
    it('returns lessons associated with a skill', () => {
      const lessons = getLessonsForSkill('basic_chords');
      expect(Array.isArray(lessons)).toBe(true);
      expect(lessons.length).toBeGreaterThan(0);
      expect(lessons.some(l => l.id === 'lesson_basic_chords')).toBe(true);
    });

    it('returns empty array when no lessons exist for skill', () => {
      const lessons = getLessonsForSkill('nonexistent_skill');
      expect(Array.isArray(lessons)).toBe(true);
      expect(lessons.length).toBe(0);
    });

    it('returns all lessons that have the skill in skillTags', () => {
      const lessons = getLessonsForSkill('strumming_patterns');
      expect(lessons.length).toBeGreaterThan(0);
      lessons.forEach(lesson => {
        expect(lesson.skillTags).toContain('strumming_patterns');
      });
    });
  });

  describe('getTheoryArticles', () => {
    it('returns an array of theory articles', () => {
      const articles = getTheoryArticles();
      expect(Array.isArray(articles)).toBe(true);
      expect(articles.length).toBeGreaterThan(0);
    });

    it('returns articles with all required properties', () => {
      const articles = getTheoryArticles();
      articles.forEach(article => {
        expect(article.id).toBeDefined();
        expect(article.title).toBeDefined();
        expect(['chords', 'rhythm', 'scales', 'theory_basics', 'gear']).toContain(
          article.category
        );
        expect(article.contentHtml).toBeDefined();
        expect(typeof article.contentHtml).toBe('string');
      });
    });

    it('returns a new array (not the original)', () => {
      const articles1 = getTheoryArticles();
      const articles2 = getTheoryArticles();
      expect(articles1).not.toBe(articles2);
    });
  });

  describe('getTheoryArticle', () => {
    it('returns a theory article when it exists', () => {
      const article = getTheoryArticle('theory_chord_construction');
      expect(article).toBeDefined();
      expect(article?.id).toBe('theory_chord_construction');
      expect(article?.title).toBe('How Chords Are Constructed');
    });

    it('returns undefined when article does not exist', () => {
      const article = getTheoryArticle('nonexistent_article');
      expect(article).toBeUndefined();
    });

    it('returns article with valid category', () => {
      const article = getTheoryArticle('theory_chord_construction');
      expect(article).toBeDefined();
      if (article) {
        expect(['chords', 'rhythm', 'scales', 'theory_basics', 'gear']).toContain(
          article.category
        );
      }
    });

    it('returns article with HTML content', () => {
      const article = getTheoryArticle('theory_chord_construction');
      expect(article).toBeDefined();
      if (article) {
        expect(article.contentHtml).toBeDefined();
        expect(article.contentHtml.length).toBeGreaterThan(0);
      }
    });
  });
});

