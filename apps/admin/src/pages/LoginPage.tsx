import { Logo } from '@ee/ui';
import { useState } from 'react';
import { api } from '../lib/api';
import { setAccessKey } from '../lib/auth';

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.checkKey(key.trim());
      setAccessKey(key.trim());
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card login-card" onSubmit={(e) => void submit(e)}>
        <Logo subtitle="Painel do administrador" size={40} />
        <label htmlFor="key">Chave de acesso</label>
        <input id="key" type="password" autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)} autoFocus />
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy || !key.trim()}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
