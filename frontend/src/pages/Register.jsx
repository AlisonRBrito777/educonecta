import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'aluno' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(f);
      notify('success', 'Cadastro realizado com sucesso!');
      navigate('/');
    } catch (err) { notify('error', err.message); } finally { setLoading(false); }
  };

  return (
    <form className="form auth-box" onSubmit={submit}>
      <h2>Criar conta</h2>
      <label>Nome completo<input required minLength={2} value={f.name} onChange={set('name')} /></label>
      <label>E-mail<input type="email" required value={f.email} onChange={set('email')} /></label>
      <label>Senha (mín. 6 caracteres)<input type="password" required minLength={6} value={f.password} onChange={set('password')} /></label>
      <label>Quero ser
        <select value={f.role} onChange={set('role')}>
          <option value="aluno">Aluno (assistir aulas)</option>
          <option value="voluntario">Voluntário (dar aulas)</option>
        </select>
      </label>
      <button className="btn" disabled={loading}>{loading ? 'Cadastrando…' : 'Cadastrar'}</button>
      <p className="muted center">Já tem conta? <Link to="/login">Entrar</Link></p>
    </form>
  );
}
