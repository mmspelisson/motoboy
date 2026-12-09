import { useState } from 'react';
import { Sidebar, type Page } from './components/Sidebar';
import { useLiveOrders } from './hooks/useLiveOrders';
import { getAccessKey } from './lib/auth';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { TariffsPage } from './pages/TariffsPage';

export function App() {
  const [authed, setAuthed] = useState(() => !!getAccessKey());
  if (!authed) return <LoginPage onLogin={() => setAuthed(true)} />;
  return <Panel onLogout={() => setAuthed(false)} />;
}

function Panel({ onLogout }: { onLogout: () => void }) {
  const [page, setPage] = useState<Page>('orders');
  const live = useLiveOrders(onLogout);
  return (
    <div className="app">
      <Sidebar page={page} onNavigate={setPage} activeCount={live.activeCount} connected={live.connected} onLogout={onLogout} />
      <main>{page === 'orders' ? <OrdersPage {...live} /> : <TariffsPage onUnauthorized={onLogout} />}</main>
    </div>
  );
}
