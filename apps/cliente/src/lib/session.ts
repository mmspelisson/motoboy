const KEY = 'ee.session';

/**
 * O link do WhatsApp chega como "/?t=<token assinado>". Guardamos o token e limpamos a URL,
 * para ele não ficar no histórico nem ser compartilhado por engano.
 */
export function captureSessionFromUrl() {
  const url = new URL(window.location.href);
  const t = url.searchParams.get('t');
  if (!t) return;
  localStorage.setItem(KEY, t);
  url.searchParams.delete('t');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
}

export const getSessionToken = () => localStorage.getItem(KEY);
export const clearSession = () => localStorage.removeItem(KEY);
