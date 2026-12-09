import { Logo } from '@ee/ui';
import { clearAccessKey } from '../lib/auth';

export type Page = 'orders' | 'tariffs';

interface Props {
  page: Page;
  onNavigate: (p: Page) => void;
  activeCount: number;
  connected: boolean;
  onLogout: () => void;
}

export function Sidebar({ page, onNavigate, activeCount, connected, onLogout }: Props) {
  return (
    <aside className="side">
      <div className="brand"><Logo subtitle="Painel do administrador" /></div>
      <nav className="nav" aria-label="Seções">
        <button type="button" aria-current={page === 'orders' ? 'page' : undefined} onClick={() => onNavigate('orders')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>
          Acompanhamento
          <span className="count num">{activeCount}</span>
        </button>
        <button type="button" aria-current={page === 'tariffs' ? 'page' : undefined} onClick={() => onNavigate('tariffs')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5v11" /></svg>
          Taxas
        </button>
      </nav>
      <div className="foot">
        <div className={`live ${connected ? '' : 'off'}`}>
          <i aria-hidden="true" />
          {connected ? 'Tempo real ativo' : 'Reconectando…'}
        </div>
        Status atualizados pelos webhooks do Foody.
        <button type="button" className="logout" onClick={() => { clearAccessKey(); onLogout(); }}>Sair</button>
      </div>
    </aside>
  );
}
