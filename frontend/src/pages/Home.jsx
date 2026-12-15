import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import SessionCard from '../components/SessionCard';
import SessionFilters from '../components/SessionFilters';
import { Empty, ErrorMsg, Loading } from '../components/Status';

const LIMIT = 9;

export default function Home() {
  const { user, token } = useAuth();
  const { notify } = useToast();
  const [filters, setFilters] = useState({ q: '', subject_id: '', mode: '', status: 'aberta' });
  const [page, setPage] = useState(1);

  const sessions = useFetch(() => {
    const p = new URLSearchParams({ page, limit: LIMIT });
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    return api(`/sessions?${p}`);
  }, [filters, page]);

  const mine = useFetch(
    () => (user?.role === 'aluno' ? api('/enrollments/me', { token }) : Promise.resolve([])),
    [user?.id]
  );
  const enrolledIds = new Set((mine.data || []).map((s) => s.id));

  const enroll = async (id) => {
    try {
      await api(`/sessions/${id}/enroll`, { method: 'POST', token });
      notify('success', 'Inscrição realizada!');
      sessions.reload(); mine.reload();
    } catch (e) { notify('error', e.message); }
  };

  const total = sessions.data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <section className="hero">
        <h1>Reforço escolar gratuito, feito por voluntários</h1>
        <p>Encontre uma aula, inscreva-se e aprenda. Ou ensine e transforme a vida de um estudante.</p>
      </section>

      <SessionFilters value={filters} onApply={(f) => { setFilters(f); setPage(1); }} />

      {sessions.loading && <Loading />}
      {sessions.error && <ErrorMsg message={sessions.error} />}
      {sessions.data && sessions.data.data.length === 0 && <Empty>Nenhuma aula encontrada com esses filtros.</Empty>}

      <div className="grid">
        {sessions.data?.data.map((s) => (
          <SessionCard key={s.id} session={s}>
            {user?.role === 'aluno' && s.status === 'aberta' && (
              enrolledIds.has(s.id)
                ? <span className="muted">✔ Inscrito</span>
                : <button className="btn small" disabled={s.enrolled >= s.capacity} onClick={() => enroll(s.id)}>
                    {s.enrolled >= s.capacity ? 'Lotada' : 'Inscrever-se'}
                  </button>
            )}
            {!user && s.status === 'aberta' && <span className="muted small-text">Entre para se inscrever</span>}
          </SessionCard>
        ))}
      </div>

      {pages > 1 && (
        <div className="pager">
          <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Anterior</button>
          <span>Página {page} de {pages}</span>
          <button className="btn small ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima →</button>
        </div>
      )}
    </>
  );
}
