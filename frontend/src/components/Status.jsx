// Estados de carregamento, erro e vazio reutilizáveis
export const Loading = () => <p className="muted center">Carregando…</p>;
export const ErrorMsg = ({ message }) => <p className="alert error">{message}</p>;
export const Empty = ({ children }) => <p className="muted center empty">{children}</p>;
