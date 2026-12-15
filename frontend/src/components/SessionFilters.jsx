import { useState } from 'react';
import { useSubjects } from '../hooks/useSubjects';

export default function SessionFilters({ value, onApply }) {
  const { subjects } = useSubjects();
  const [f, setF] = useState(value);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="filters" onSubmit={(e) => { e.preventDefault(); onApply(f); }}>
      <input placeholder="Buscar aula…" value={f.q} onChange={set('q')} />
      <select value={f.subject_id} onChange={set('subject_id')}>
        <option value="">Todas as disciplinas</option>
        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <select value={f.mode} onChange={set('mode')}>
        <option value="">Online e presencial</option>
        <option value="online">Online</option>
        <option value="presencial">Presencial</option>
      </select>
      <select value={f.status} onChange={set('status')}>
        <option value="aberta">Abertas</option>
        <option value="concluida">Concluídas</option>
        <option value="cancelada">Canceladas</option>
        <option value="">Todas</option>
      </select>
      <button className="btn">Filtrar</button>
    </form>
  );
}
