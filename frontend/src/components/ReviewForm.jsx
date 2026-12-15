import { useState } from 'react';
import Stars from './Stars';

export default function ReviewForm({ onSubmit }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await onSubmit({ rating, comment: comment || undefined }); setComment(''); } finally { setSaving(false); }
  };
  return (
    <form className="form review-form" onSubmit={submit}>
      <h4>Avaliar esta aula</h4>
      <Stars value={rating} onChange={setRating} />
      <textarea rows={2} placeholder="Comentário (opcional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn" disabled={saving}>Enviar avaliação</button>
    </form>
  );
}
