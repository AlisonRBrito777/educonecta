import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { Empty, ErrorMsg, Loading } from '../components/Status';
import Modal from '../components/Modal';
import SessionCard from '../components/SessionCard';
import SessionForm from '../components/SessionForm';
import { Link } from 'react-router-dom';

export default function MySessions() {
  const { token } = useAuth();
  const { notify } = useToast();
  const { data, loading, error, reload } = useFetch(() => api('/sessions/mine', { token }), []);
  const [editing, setEditing] = useState(null); // null | 'new' | sessão

  const save = async (payload) => {
    try {
      if (editing === 'new') await api('/sessions', { method: 'POST', body: payload, token });
      else await api(`/sessions/${editing.id}`, { method: 'PUT', body: payload, token });
      notify('success', editing === 'new' ? 'Aula criada!' : 'Aula atualizada!');
      setEditing(null); reload();
    } catch (e) { notify('error', e.message); }
  };

  const setStatus = async (s, status) => {
    try { await api(`/sessions/${s.id}`, { method: 'PUT', body: { status }, token }); notify('success', `Aula marcada como ${status}`); reload(); }
    catch (e) { notify('error', e.message); }
  };

  const remove = async (s) => {
    if (!window.confirm(`Excluir a aula "${s.title}"?`)) return;
    try { await api(`/sessions/${s.id}`, { method: 'DELETE', token }); notify('success', 'Aula excluída'); reload(); }
    catch (e) { notify('error', e.message); }
  };

  return (
    <>
      <div className="page-head">
        <h1>Minhas aulas</h1>
        <button className="btn" onClick={() => setEditing('new')}>+ Nova aula</button>
      </div>
      {loading && <Loading />}
      {error && <ErrorMsg message={error} />}
      {data?.length === 0 && <Empty>Você ainda não criou nenhuma aula. Que tal começar agora?</Empty>}
      <div className="grid">
        {data?.map((s) => (
          <SessionCard key={s.id} session={s}>
            <Link className="btn small ghost" to={`/aulas/${s.id}`}>Inscritos</Link>
            <button className="btn small ghost" onClick={() => setEditing(s)}>Editar</button>
            {s.status === 'aberta' && <>
              <button className="btn small" onClick={() => setStatus(s, 'concluida')}>Concluir</button>
              <button className="btn small ghost" onClick={() => setStatus(s, 'cancelada')}>Cancelar</button>
            </>}
            <button className="btn small danger" onClick={() => remove(s)}>Excluir</button>
          </SessionCard>
        ))}
      </div>
      {editing && (
        <Modal title={editing === 'new' ? 'Nova aula' : 'Editar aula'} onClose={() => setEditing(null)}>
          <SessionForm initial={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
