import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(f.email, f.password);
      notify('success', 'Bem-vindo(a) de volta!');
      navigate('/');
    } catch (err) { notify('error', err.message); } finally { setLoading(false); }
  };

  return (
    <form className="form auth-box" onSubmit={submit}>
      <h2>Entrar</h2>
      <label>E-mail<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Senha<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      <button className="btn" disabled={loading}>{loading ? 'Entrando…' : 'Entrar'}</button>
      <p className="muted center">Não tem conta? <Link to="/cadastro">Cadastre-se</Link></p>
    </form>
  );
}
