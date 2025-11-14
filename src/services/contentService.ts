import { lessons } from '../data/lessons';
import { theoryArticles } from '../data/theory';
import type { Lesson, TheoryArticle } from '../types/content';

/**
 * Get a lesson by its ID
 */
export function getLesson(id: string): Lesson | undefined {
  return lessons.find(lesson => lesson.id === id);
}

/**
 * Get all lessons associated with a skill (by skill ID)
 */
export function getLessonsForSkill(skillId: string): Lesson[] {
  return lessons.filter(lesson => lesson.skillTags.includes(skillId));
}

/**
 * Get all theory articles
 */
export function getTheoryArticles(): TheoryArticle[] {
  return [...theoryArticles];
}

/**
 * Get a theory article by its ID
 */
export function getTheoryArticle(id: string): TheoryArticle | undefined {
  return theoryArticles.find(article => article.id === id);
}

