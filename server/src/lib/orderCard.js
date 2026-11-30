// Turns a saved order into the tracking card the chat panel draws (OrderCard in MessageParts.jsx).

const STEPS = [
  { status: 'placed', label: 'Order placed' },
  { status: 'shipped', label: 'Shipped' },
  { status: 'out_for_delivery', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];
const DELIVERY_DAYS = { standard: 5, express: 2 };

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export function toOrderCard(order) {
  const reached = STEPS.findIndex((s) => s.status === order.status);
  const placedAt = new Date(order.createdAt);
  const expected = new Date(placedAt.getTime() + (DELIVERY_DAYS[order.shipping] ?? 5) * 86_400_000);
  const itemCount = order.items.reduce((n, i) => n + i.qty, 0);

  return {
    id: order.orderNumber,
    summary: `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${inr(order.total)}`,
    status: order.status,
    steps: STEPS.map((s, i) => ({
      label: s.label,
      done: reached >= i,
      when: i === 0 ? dayFormat.format(placedAt) : i === STEPS.length - 1 && reached < i ? `Expected ${dayFormat.format(expected)}` : '',
    })),
  };
}
