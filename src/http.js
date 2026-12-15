class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Valida dados com um schema zod
const parse = (schema, data) => {
  const r = schema.safeParse(data);
  if (!r.success) {
    const msg = r.error.issues.map((i) => `${i.path.join('.') || 'corpo'}: ${i.message}`).join('; ');
    throw new HttpError(400, msg);
  }
  return r.data;
};
// Converte :id da URL em inteiro seguro (senão 404, em vez de erro do banco)
const parseId = (v) => {
  const n = Number(v);
  if (!/^\d+$/.test(String(v)) || n < 1 || n > 2147483647) throw new HttpError(404, 'Recurso não encontrado');
  return n;
};
module.exports = { HttpError, parse, parseId };
