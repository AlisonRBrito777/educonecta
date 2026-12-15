import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const load = () => {
  try { return JSON.parse(localStorage.getItem('educonecta_auth')) || {}; } catch { return {}; }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load);
  const { notify } = useToast();

  const save = (data) => {
    setAuth(data);
    if (data.token) localStorage.setItem('educonecta_auth', JSON.stringify(data));
    else localStorage.removeItem('educonecta_auth');
  };

  const login = async (email, password) => save(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (form) => save(await api('/auth/register', { method: 'POST', body: form }));
  const logout = useCallback(() => save({}), []);

  // Sessão expirada (token inválido): desloga e avisa
  useEffect(() => {
    const onExpired = () => { logout(); notify('error', 'Sua sessão expirou. Entre novamente.'); };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout, notify]);

  return (
    <AuthContext.Provider value={{ user: auth.user, token: auth.token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
