import { useParams } from 'react-router-dom';

export default function TheoryArticle() {
  const { articleId } = useParams<{ articleId: string }>();
  return <div>Theory Article Placeholder: {articleId}</div>;
}

