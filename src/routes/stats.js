const router = require('express').Router();
const { one, many } = require('../db');

// Indicadores de impacto social (públicos)
router.get('/stats', async (req, res) => {
  const c = async (sql) => (await one(sql)).c;
  const [alunos, voluntarios, aulas_concluidas, inscricoes, horas, media, porDisciplina] = await Promise.all([
    c("SELECT COUNT(*) c FROM users WHERE role='aluno'"),
    c("SELECT COUNT(*) c FROM users WHERE role='voluntario'"),
    c("SELECT COUNT(*) c FROM sessions WHERE status='concluida'"),
    c('SELECT COUNT(*) c FROM enrollments'),
    c("SELECT COALESCE(SUM(duration_min),0)/60.0 c FROM sessions WHERE status='concluida'"),
    c('SELECT ROUND(AVG(rating),2) c FROM reviews'),
    many(`SELECT sub.name AS disciplina, COUNT(s.id) AS aulas FROM subjects sub
          LEFT JOIN sessions s ON s.subject_id = sub.id GROUP BY sub.id ORDER BY aulas DESC, sub.name`),
  ]);
  res.json({
    alunos, voluntarios, aulas_concluidas, inscricoes,
    horas_de_aula: Math.round(horas * 10) / 10,
    media_avaliacoes: media,
    aulas_por_disciplina: porDisciplina,
  });
});

module.exports = router;
