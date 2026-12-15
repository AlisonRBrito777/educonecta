import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { Empty, ErrorMsg, Loading } from '../components/Status';
import SessionCard from '../components/SessionCard';

export default function MyEnrollments() {
  const { token } = useAuth();
  const { notify } = useToast();
  const { data, loading, error, reload } = useFetch(() => api('/enrollments/me', { token }), []);

  const cancel = async (id) => {
    try { await api(`/sessions/${id}/enroll`, { method: 'DELETE', token }); notify('success', 'Inscrição cancelada'); reload(); }
    catch (e) { notify('error', e.message); }
  };

  return (
    <>
      <h1>Minhas inscrições</h1>
      {loading && <Loading />}
      {error && <ErrorMsg message={error} />}
      {data?.length === 0 && <Empty>Você ainda não se inscreveu em nenhuma aula. <Link to="/">Ver aulas</Link></Empty>}
      <div className="grid">
        {data?.map((s) => (
          <SessionCard key={s.id} session={s}>
            {s.status === 'aberta' && <button className="btn small danger" onClick={() => cancel(s.id)}>Cancelar inscrição</button>}
            {s.status === 'concluida' && <Link className="btn small" to={`/aulas/${s.id}`}>Avaliar aula</Link>}
          </SessionCard>
        ))}
      </div>
    </>
  );
}
