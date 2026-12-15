import { Link } from 'react-router-dom';
import { formatDate, STATUS } from '../utils/format';
import Stars from './Stars';

// Card de aula; os botões de ação entram como children
export default function SessionCard({ session: s, children }) {
  const spots = s.capacity - s.enrolled;
  return (
    <article className="card">
      <div className="card-top">
        <span className="tag">{s.subject}</span>
        <span className={`badge ${s.status}`}>{STATUS[s.status]}</span>
      </div>
      <h3><Link to={`/aulas/${s.id}`}>{s.title}</Link></h3>
      <p className="muted small-text">com {s.tutor_name}</p>
      <ul className="meta">
        <li>🗓 {formatDate(s.starts_at)} · {s.duration_min} min</li>
        <li>{s.mode === 'online' ? '💻 Online' : '📍 Presencial'}</li>
        <li>👥 {s.enrolled}/{s.capacity} {spots > 0 ? `(${spots} vagas)` : '(lotada)'}</li>
        {s.avg_rating && <li><Stars value={s.avg_rating} /> {s.avg_rating}</li>}
      </ul>
      {children && <div className="card-actions">{children}</div>}
    </article>
  );
}
