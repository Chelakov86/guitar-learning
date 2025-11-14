export interface SkillNode {
  id: string;
  name: string;
  description: string;
  prerequisites: string[];
  contentType: 'lesson' | 'exercise' | 'song';
  relatedLessonId?: string;
  relatedSongIds?: string[];
  worldPosition: { x: number; y: number };
  difficulty?: number; // 1-5, optional for recommendation sorting
}

export interface SongSection {
  id: string;
  name: string;
  startTime: number; // seconds in backing track
  endTime: number;
  chordSequence: Array<{
    time: number; // seconds from section start
    chord: string; // e.g. "Am", "G5"
  }>;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  style: 'rock' | 'pop' | 'blues' | 'metal' | 'jazz' | 'country' | 'other';
  difficulty: 1 | 2 | 3 | 4 | 5;
  requiredSkills: string[];
  chordsUsed: string[];
  bpm: number;
  sections: SongSection[];
}

