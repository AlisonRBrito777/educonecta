import { api } from '../api/client';
import { useFetch } from '../hooks/useFetch';
import { ErrorMsg, Loading } from '../components/Status';

const Kpi = ({ label, value }) => (
  <div className="kpi"><strong>{value ?? '—'}</strong><span>{label}</span></div>
);

export default function Stats() {
  const { data: s, loading, error } = useFetch(() => api('/stats'), []);
  if (loading) return <Loading />;
  if (error) return <ErrorMsg message={error} />;
  const max = Math.max(1, ...s.aulas_por_disciplina.map((d) => d.aulas));
  return (
    <>
      <h1>Nosso impacto</h1>
      <p className="muted">Indicadores em tempo real da plataforma, ligados ao ODS 4 – Educação de Qualidade.</p>
      <div className="kpis">
        <Kpi label="Alunos" value={s.alunos} />
        <Kpi label="Voluntários" value={s.voluntarios} />
        <Kpi label="Aulas concluídas" value={s.aulas_concluidas} />
        <Kpi label="Inscrições" value={s.inscricoes} />
        <Kpi label="Horas de aula" value={Number(s.horas_de_aula).toFixed(1)} />
        <Kpi label="Nota média" value={s.media_avaliacoes} />
      </div>
      <h2>Aulas por disciplina</h2>
      <div className="bars">
        {s.aulas_por_disciplina.map((d) => (
          <div key={d.disciplina} className="bar-row">
            <span>{d.disciplina}</span>
            <div className="bar"><div style={{ width: `${(d.aulas / max) * 100}%` }} /></div>
            <strong>{d.aulas}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
