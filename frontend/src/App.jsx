import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import SessionDetail from './pages/SessionDetail';
import MySessions from './pages/MySessions';
import MyEnrollments from './pages/MyEnrollments';
import Subjects from './pages/Subjects';
import Stats from './pages/Stats';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Register />} />
          <Route path="/aulas/:id" element={<SessionDetail />} />
          <Route path="/impacto" element={<Stats />} />
          <Route path="/minhas-aulas" element={<ProtectedRoute roles={['voluntario', 'admin']}><MySessions /></ProtectedRoute>} />
          <Route path="/minhas-inscricoes" element={<ProtectedRoute roles={['aluno']}><MyEnrollments /></ProtectedRoute>} />
          <Route path="/disciplinas" element={<ProtectedRoute roles={['admin']}><Subjects /></ProtectedRoute>} />
          <Route path="*" element={<p className="center">Página não encontrada. <Link to="/">Voltar</Link></p>} />
        </Routes>
      </main>
      <footer className="footer">EduConecta · ODS 4 – Educação de Qualidade</footer>
    </>
  );
}
