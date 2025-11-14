import { useParams } from 'react-router-dom';

export default function Lesson() {
  const { lessonId } = useParams<{ lessonId: string }>();
  return <div>Lesson Placeholder: {lessonId}</div>;
}

