import { useParams } from 'react-router-dom';

export default function Song() {
  const { songId } = useParams<{ songId: string }>();
  return <div>Song Placeholder: {songId}</div>;
}

