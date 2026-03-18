import { Link } from 'react-router-dom';
import { getTheoryArticles } from '../services/contentService';
import type { TheoryArticle } from '../types/content';
import './Theory.css';

const categoryLabels: Record<string, string> = {
  chords: 'Chords',
  rhythm: 'Rhythm',
  scales: 'Scales',
  theory_basics: 'Theory Basics',
  gear: 'Gear',
};

const categoryIcons: Record<string, string> = {
  chords: '🎸',
  rhythm: '🥁',
  scales: '🎵',
  theory_basics: '📚',
  gear: '🔧',
};

export default function Theory() {
  const articles = getTheoryArticles();

  // Group articles by category
  const articlesByCategory = articles.reduce(
    (acc, article) => {
      if (!acc[article.category]) {
        acc[article.category] = [];
      }
      acc[article.category].push(article);
      return acc;
    },
    {} as Record<string, TheoryArticle[]>
  );

  const categories = Object.keys(articlesByCategory).sort();

  return (
    <div className="page-shell theory-page">
      <header className="page-header">
        <p className="page-eyebrow">Deep dives</p>
        <h1>Theory Library 📚</h1>
        <p className="page-subtitle">
          Explore music theory concepts, chord construction, scales, and more.
        </p>
      </header>

      <div className="theory-content">
        {categories.map((category) => (
          <section key={category} className="surface-card theory-category">
            <h2 className="category-title">
              <span className="category-icon">{categoryIcons[category] || '📄'}</span>
              {categoryLabels[category] || category}
            </h2>
            <div className="articles-grid">
              {articlesByCategory[category].map((article) => (
                <Link
                  key={article.id}
                  to={`/theory/${article.id}`}
                  className="article-card"
                >
                  <h3 className="article-card-title">{article.title}</h3>
                  <div className="article-card-category">
                    {categoryLabels[article.category]}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
