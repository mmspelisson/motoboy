import { usePath } from './lib/router';
import { OrderFlow } from './screens/OrderFlow';
import { TrackingScreen } from './screens/TrackingScreen';

export function App() {
  const path = usePath();
  const tracking = path.match(/^\/acompanhar\/([\w-]+)\/?$/);
  return (
    <div className="shell">
      {tracking?.[1] ? <TrackingScreen key={tracking[1]} token={tracking[1]} /> : <OrderFlow />}
    </div>
  );
}
