const KEY = 'ee.admin.key';

/** Chave de acesso provisória. Substituir por login de usuário (ver docs/arquitetura.md). */
export const getAccessKey = () => localStorage.getItem(KEY);
export const setAccessKey = (k: string) => localStorage.setItem(KEY, k);
export const clearAccessKey = () => localStorage.removeItem(KEY);
