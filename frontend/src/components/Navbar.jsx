import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/format';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">📚 EduConecta</Link>
        <nav>
          <NavLink to="/" end>Aulas</NavLink>
          <NavLink to="/impacto">Impacto</NavLink>
          {user?.role === 'aluno' && <NavLink to="/minhas-inscricoes">Minhas inscrições</NavLink>}
          {(user?.role === 'voluntario' || user?.role === 'admin') && <NavLink to="/minhas-aulas">Minhas aulas</NavLink>}
          {user?.role === 'admin' && <NavLink to="/disciplinas">Disciplinas</NavLink>}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <span className="muted">{user.name} · {ROLES[user.role]}</span>
              <button className="btn small ghost" onClick={() => { logout(); navigate('/'); }}>Sair</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn small ghost">Entrar</Link>
              <Link to="/cadastro" className="btn small">Cadastrar</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
