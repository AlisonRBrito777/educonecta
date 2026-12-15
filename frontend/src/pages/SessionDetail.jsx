import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { Empty, ErrorMsg, Loading } from '../components/Status';
import ReviewForm from '../components/ReviewForm';
import Stars from '../components/Stars';
import { formatDate, STATUS } from '../utils/format';

export default function SessionDetail() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const { notify } = useToast();

  const session = useFetch(() => api(`/sessions/${id}`), [id]);
  const reviews = useFetch(() => api(`/sessions/${id}/reviews`), [id]);
  const mine = useFetch(() => (user?.role === 'aluno' ? api('/enrollments/me', { token }) : Promise.resolve([])), [user?.id]);

  const s = session.data;
  const isOwner = s && user && (user.id === s.tutor_id || user.role === 'admin');
  const students = useFetch(
    () => (isOwner ? api(`/sessions/${id}/students`, { token }) : Promise.resolve([])),
    [id, isOwner]
  );
  const enrolled = (mine.data || []).some((x) => x.id === Number(id));

  const run = async (fn, okMsg) => {
    try { await fn(); notify('success', okMsg); session.reload(); mine.reload(); reviews.reload(); students.reload(); }
    catch (e) { notify('error', e.message); }
  };

  if (session.loading) return <Loading />;
  if (session.error) return <ErrorMsg message={session.error} />;

  return (
    <>
      <p><Link to="/">← Voltar às aulas</Link></p>
      <div className="detail">
        <div className="card-top">
          <span className="tag">{s.subject}</span>
          <span className={`badge ${s.status}`}>{STATUS[s.status]}</span>
        </div>
        <h1>{s.title}</h1>
        <p className="muted">Voluntário(a): {s.tutor_name}</p>
        {s.description && <p>{s.description}</p>}
        <ul className="meta">
          <li>🗓 {formatDate(s.starts_at)} · {s.duration_min} min</li>
          <li>{s.mode === 'online' ? '💻 Online' : '📍 Presencial'}{s.location && <> — {/^https?:/.test(s.location) ? <a href={s.location} target="_blank" rel="noreferrer">{s.location}</a> : s.location}</>}</li>
          <li>👥 {s.enrolled}/{s.capacity} inscritos</li>
          {s.avg_rating && <li><Stars value={s.avg_rating} /> {s.avg_rating} média</li>}
        </ul>

        {user?.role === 'aluno' && s.status === 'aberta' && (
          enrolled
            ? <button className="btn danger" onClick={() => run(() => api(`/sessions/${id}/enroll`, { method: 'DELETE', token }), 'Inscrição cancelada')}>Cancelar inscrição</button>
            : <button className="btn" disabled={s.enrolled >= s.capacity} onClick={() => run(() => api(`/sessions/${id}/enroll`, { method: 'POST', token }), 'Inscrição realizada!')}>
                {s.enrolled >= s.capacity ? 'Aula lotada' : 'Inscrever-se'}
              </button>
        )}
        {!user && <p className="muted">Entre na sua conta para se inscrever.</p>}
      </div>

      {isOwner && (
        <section className="section">
          <h2>Alunos inscritos</h2>
          {students.data?.length ? (
            <ul className="list">{students.data.map((u) => <li key={u.id}><strong>{u.name}</strong> <span className="muted">{u.email}</span></li>)}</ul>
          ) : <Empty>Ninguém se inscreveu ainda.</Empty>}
        </section>
      )}

      <section className="section">
        <h2>Avaliações</h2>
        {user?.role === 'aluno' && enrolled && s.status === 'concluida' && (
          <ReviewForm onSubmit={(d) => run(() => api(`/sessions/${id}/reviews`, { method: 'POST', body: d, token }), 'Avaliação enviada. Obrigado!')} />
        )}
        {reviews.data?.length ? (
          <ul className="list">
            {reviews.data.map((r) => (
              <li key={r.id}><Stars value={r.rating} /> <strong>{r.student_name}</strong>{r.comment && <p>{r.comment}</p>}</li>
            ))}
          </ul>
        ) : <Empty>Esta aula ainda não foi avaliada.</Empty>}
      </section>
    </>
  );
}
