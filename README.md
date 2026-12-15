# EduConecta API 📚

API de **reforço escolar voluntário** — projeto do **ODS 4: Educação de Qualidade**.

## Problema
Muitos estudantes de escolas públicas e comunidades carentes não têm acesso a reforço escolar, o que amplia a evasão e a desigualdade de aprendizagem. Ao mesmo tempo, há universitários e professores dispostos a ajudar, mas sem um canal organizado.

## Solução
O **EduConecta** conecta **voluntários** (que publicam aulas gratuitas, online ou presenciais) a **alunos** (que buscam por disciplina e se inscrevem). Após a aula, os alunos avaliam, e a plataforma expõe indicadores de impacto (horas de aula, alunos atendidos etc.).

## Stack
Node.js 18+ · Express · **PostgreSQL** · JWT · Zod · Swagger UI (OpenAPI 3) · React + Vite · Docker · GitHub Actions

> 📖 **Passo a passo completo (local, Docker e deploy): [GUIA-DEPLOY.md](GUIA-DEPLOY.md)**

## Início rápido (PostgreSQL local)
```bash
# 1) crie o banco (psql): CREATE USER educonecta WITH PASSWORD 'educonecta'; CREATE DATABASE educonecta OWNER educonecta;
npm install && cp .env.example .env
npm run migrate && npm run seed && npm start        # API em :3000  (Swagger em /docs)

cd frontend && npm install && cp .env.example .env && npm run dev   # front em :5173
```

## Docker (PostgreSQL + API + front)
```bash
cp .env.example .env   # defina JWT_SECRET, ADMIN_PASSWORD e POSTGRES_PASSWORD
docker compose up -d --build   # http://localhost:8080
```

## Testes
`npm test` (exige PostgreSQL com um banco `educonecta_test`; roda também no GitHub Actions).

Contas de exemplo após `npm run seed` (senha `123456`): `ana@educonecta.org` (voluntário), `joao@educonecta.org` (aluno). Admin: valores de `ADMIN_EMAIL`/`ADMIN_PASSWORD`.

## Endpoints
| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | /auth/register | público | Cadastro (aluno ou voluntário) |
| POST | /auth/login | público | Login, retorna JWT |
| GET | /users/me | autenticado | Perfil logado |
| GET | /subjects | público | Lista disciplinas |
| POST | /subjects | admin | Cria disciplina |
| DELETE | /subjects/:id | admin | Remove disciplina |
| GET | /sessions | público | Lista aulas (filtros: subject_id, mode, status, from, q, page, limit) |
| GET | /sessions/:id | público | Detalha aula |
| GET | /sessions/mine | voluntário | Minhas aulas |
| POST | /sessions | voluntário/admin | Cria aula |
| PUT | /sessions/:id | dono/admin | Atualiza (inclui `status`) |
| DELETE | /sessions/:id | dono/admin | Remove aula |
| POST | /sessions/:id/enroll | aluno | Inscrição |
| DELETE | /sessions/:id/enroll | aluno | Cancela inscrição |
| GET | /sessions/:id/students | dono/admin | Alunos inscritos |
| GET | /enrollments/me | aluno | Minhas inscrições |
| GET | /sessions/:id/reviews | público | Avaliações da aula |
| POST | /sessions/:id/reviews | aluno inscrito | Avalia aula concluída |
| GET | /stats | público | Indicadores de impacto |
| GET | /health | público | Health check (API + banco) |

## Regras de negócio
- Só voluntários criam aulas; só alunos se inscrevem.
- Inscrição bloqueada se a aula estiver lotada, não estiver aberta, já tiver começado ou o aluno já estiver inscrito.
- Avaliação (1–5) apenas por aluno inscrito, em aula `concluida`, uma vez por aluno.
- Aulas presenciais exigem `location`.

## Front-end (Sprint 2)
React 18 + Vite + React Router. Consome todas as rotas da API (GET, POST, PUT, DELETE), com autenticação JWT, mensagens de sucesso/erro e rotas protegidas por perfil.

| Página | Quem acessa | O que faz |
|---|---|---|
| `/` Aulas | todos | Lista com filtros e paginação; aluno se inscreve |
| `/aulas/:id` | todos | Detalhes, inscrição, avaliações; dono vê inscritos |
| `/login`, `/cadastro` | visitante | Autenticação |
| `/minhas-aulas` | voluntário/admin | CRUD de aulas, concluir/cancelar |
| `/minhas-inscricoes` | aluno | Ver/cancelar inscrições, avaliar |
| `/disciplinas` | admin | CRUD de disciplinas |
| `/impacto` | todos | Indicadores do `/stats` |

## Estrutura
```
src/ (app, server, config, db, migrate, bootstrap, seed, auth, routes/)  ·  migrations/  ·  test/  ·  openapi.yaml
Dockerfile · docker-compose.yml · render.yaml · .github/workflows/ci.yml
frontend/src/
  api/         cliente HTTP
  context/     AuthContext, ToastContext
  hooks/       useFetch, useSubjects
  components/  Navbar, SessionCard, SessionForm, SessionFilters, Modal, ...
  pages/       Home, Login, Register, SessionDetail, MySessions, ...
```

## Autor
Alison Ricardo Brito do Nascimento — allybrito98@gmail.com
