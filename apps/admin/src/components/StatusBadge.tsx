import { ORDER_STATUS, type OrderStatus } from '@ee/shared';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_STATUS[status];
  return <span className={`badge tone-${s.tone}`}>{s.label}</span>;
}
