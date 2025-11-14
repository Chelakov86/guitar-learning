import { useParams, Link } from 'react-router-dom';
import { getTheoryArticle } from '../services/contentService';
import './Theory.css';

const categoryLabels: Record<string, string> = {
  chords: 'Chords',
  rhythm: 'Rhythm',
  scales: 'Scales',
  theory_basics: 'Theory Basics',
  gear: 'Gear',
};

export default function TheoryArticle() {
  const { articleId } = useParams<{ articleId: string }>();
  const article = articleId ? getTheoryArticle(articleId) : undefined;

  if (!article) {
    return (
      <div className="theory-article-page">
        <div className="article-error">
          <h2>Article Not Found</h2>
          <p>The article you're looking for doesn't exist.</p>
          <Link to="/theory" className="button button--primary">
            Back to Theory Library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="theory-article-page">
      <header className="article-header">
        <Link to="/theory" className="back-link">
          ← Back to Theory Library
        </Link>
        <h1 className="article-title">{article.title}</h1>
        <span className="article-category-badge">
          {categoryLabels[article.category] || article.category}
        </span>
      </header>

      <div
        className="article-content"
        dangerouslySetInnerHTML={{ __html: article.contentHtml }}
      />
    </div>
  );
}
