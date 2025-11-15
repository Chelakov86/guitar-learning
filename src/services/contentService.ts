import { lessons } from '../data/lessons';
import { theoryArticles } from '../data/theory';
import { songs } from '../data/songs';
import type { Lesson, TheoryArticle, Song } from '../types/content';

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

/**
 * Get all songs
 */
export function getSongs(): Song[] {
  return [...songs];
}

/**
 * Get a song by its ID
 */
export function getSong(id: string): Song | undefined {
  return songs.find(song => song.id === id);
}

