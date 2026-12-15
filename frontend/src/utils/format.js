export const formatDate = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

// ISO -> valor do <input type="datetime-local">
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export const STATUS = { aberta: 'Aberta', cancelada: 'Cancelada', concluida: 'Concluída' };
export const ROLES = { aluno: 'Aluno', voluntario: 'Voluntário', admin: 'Administrador' };
