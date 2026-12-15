CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('aluno','voluntario','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subjects (
  id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE sessions (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tutor_id     INTEGER NOT NULL REFERENCES users(id),
  subject_id   INTEGER NOT NULL REFERENCES subjects(id),
  title        TEXT NOT NULL,
  description  TEXT,
  starts_at    TIMESTAMPTZ NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 60 CHECK (duration_min BETWEEN 15 AND 240),
  capacity     INTEGER NOT NULL DEFAULT 10 CHECK (capacity BETWEEN 1 AND 100),
  mode         TEXT NOT NULL CHECK (mode IN ('online','presencial')),
  location     TEXT,
  status       TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','cancelada','concluida')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_starts_at ON sessions (starts_at);
CREATE INDEX idx_sessions_tutor     ON sessions (tutor_id);
CREATE INDEX idx_sessions_subject   ON sessions (subject_id, status);

CREATE TABLE enrollments (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, student_id)
);
CREATE INDEX idx_enrollments_student ON enrollments (student_id);

CREATE TABLE reviews (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id),
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, student_id)
);
