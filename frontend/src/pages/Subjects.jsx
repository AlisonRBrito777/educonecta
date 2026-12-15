import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSubjects } from '../hooks/useSubjects';
import { Empty, Loading } from '../components/Status';

export default function Subjects() {
  const { token } = useAuth();
  const { notify } = useToast();
  const { subjects, loading, reload } = useSubjects();
  const [name, setName] = useState('');

  const add = async (e) => {
    e.preventDefault();
    try { await api('/subjects', { method: 'POST', body: { name }, token }); notify('success', 'Disciplina criada'); setName(''); reload(); }
    catch (err) { notify('error', err.message); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Excluir "${s.name}"?`)) return;
    try { await api(`/subjects/${s.id}`, { method: 'DELETE', token }); notify('success', 'Disciplina removida'); reload(); }
    catch (err) { notify('error', err.message); }
  };

  return (
    <>
      <h1>Disciplinas</h1>
      <form className="filters" onSubmit={add}>
        <input required minLength={2} placeholder="Nova disciplina…" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Adicionar</button>
      </form>
      {loading && <Loading />}
      {!loading && subjects.length === 0 && <Empty>Nenhuma disciplina cadastrada.</Empty>}
      <ul className="list">
        {subjects.map((s) => (
          <li key={s.id} className="between">
            {s.name}
            <button className="btn small danger" onClick={() => remove(s)}>Excluir</button>
          </li>
        ))}
      </ul>
    </>
  );
}
