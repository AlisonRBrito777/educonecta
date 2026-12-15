import { useState } from 'react';
import { useSubjects } from '../hooks/useSubjects';
import { toLocalInput } from '../utils/format';

export default function SessionForm({ initial, onSubmit, onCancel }) {
  const { subjects } = useSubjects();
  const [f, setF] = useState({
    subject_id: initial?.subject_id || '',
    title: initial?.title || '',
    description: initial?.description || '',
    starts_at: initial ? toLocalInput(initial.starts_at) : '',
    duration_min: initial?.duration_min || 60,
    capacity: initial?.capacity || 10,
    mode: initial?.mode || 'online',
    location: initial?.location || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      subject_id: Number(f.subject_id),
      title: f.title,
      description: f.description || undefined,
      starts_at: new Date(f.starts_at).toISOString(),
      duration_min: Number(f.duration_min),
      capacity: Number(f.capacity),
      mode: f.mode,
      location: f.location || undefined,
    };
    try { await onSubmit(payload); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="form">
      <label>Disciplina
        <select required value={f.subject_id} onChange={set('subject_id')}>
          <option value="">Selecione…</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Título
        <input required minLength={3} value={f.title} onChange={set('title')} placeholder="Ex.: Frações do zero ao ENEM" />
      </label>
      <label>Descrição
        <textarea rows={3} value={f.description} onChange={set('description')} />
      </label>
      <label>Data e hora
        <input required type="datetime-local" value={f.starts_at} onChange={set('starts_at')} />
      </label>
      <div className="row">
        <label>Duração (min)
          <input type="number" min={15} max={240} value={f.duration_min} onChange={set('duration_min')} />
        </label>
        <label>Vagas
          <input type="number" min={1} max={100} value={f.capacity} onChange={set('capacity')} />
        </label>
      </div>
      <label>Modalidade
        <select value={f.mode} onChange={set('mode')}>
          <option value="online">Online</option>
          <option value="presencial">Presencial</option>
        </select>
      </label>
      <label>{f.mode === 'online' ? 'Link da sala' : 'Endereço'}
        <input required={f.mode === 'presencial'} value={f.location} onChange={set('location')} />
      </label>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button>
        <button className="btn" disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  );
}
