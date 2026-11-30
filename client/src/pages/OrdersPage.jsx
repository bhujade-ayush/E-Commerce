import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Icon from '../components/ui/Icon.jsx';
import { btn, container } from '../components/ui/styles.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { inr, cx } from '../lib/format.js';

const STATUS = {
  placed: { label: 'Order placed', className: 'bg-brand-soft text-brand-dark' },
  shipped: { label: 'Shipped', className: 'bg-brand-soft text-brand-dark' },
  out_for_delivery: { label: 'Out for delivery', className: 'bg-[#FEF3C7] text-[#92400E]' },
  delivered: { label: 'Delivered', className: 'bg-[#DCFCE7] text-success' },
  cancelled: { label: 'Cancelled', className: 'bg-[#FDECEA] text-sale' },
};

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function OrdersPage() {
  const { isLoggedIn, checking } = useAuth();
  const [orders, setOrders] = useState(null); // null = loading
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let cancelled = false;
    api('/api/orders')
      .then((data) => {
        if (!cancelled) setOrders(data.orders);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  if (checking) return <p className="py-24 text-center text-muted">Loading…</p>;
  if (!isLoggedIn) return <Navigate to="/login" state={{ from: '/orders' }} replace />;

  return (
    <main className={`${container} pb-20 pt-10`}>
      <h1 className="m-0 mb-8 font-display text-4xl font-bold tracking-tight">My orders</h1>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FDECEA] p-4 text-sm text-sale">
          {error}
        </div>
      )}

      {!error && orders === null && <p className="text-muted">Loading your orders…</p>}

      {orders?.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center">
          <Icon name="bag" size={48} strokeWidth={1.4} className="text-muted" />
          <h2 className="m-0 text-[22px] font-bold">No orders yet</h2>
          <p className="m-0 text-[15px] text-muted">When you place an order, it will show up here.</p>
          <Link to="/" className={btn.primary}>Start shopping</Link>
        </div>
      )}

      {orders?.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-5 p-0">
          {orders.map((o) => {
            const status = STATUS[o.status] ?? STATUS.placed;
            return (
              <li key={o.id} className="overflow-hidden rounded-2xl border border-line">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4">
                  <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
                    <span>
                      <span className="text-muted">Order </span>
                      <strong>{o.orderNumber}</strong>
                    </span>
                    <span>
                      <span className="text-muted">Placed </span>
                      {dateFormat.format(new Date(o.createdAt))}
                    </span>
                    <span>
                      <span className="text-muted">Total </span>
                      <strong>{inr(o.total)}</strong>
                    </span>
                  </div>
                  <span className={cx('rounded-full px-3 py-1 text-[13px] font-semibold', status.className)}>{status.label}</span>
                </div>
                <ul className="m-0 list-none p-0">
                  {o.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-4 border-t border-line px-5 py-4">
                      {item.image ? (
                        <img src={item.image} alt="" loading="lazy" className="h-16 w-14 shrink-0 rounded-lg bg-surface object-cover" />
                      ) : (
                        <span aria-hidden="true" className="h-16 w-14 shrink-0 rounded-lg bg-surface" />
                      )}
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <Link to={`/product/${item.productId}`} className="font-semibold text-ink no-underline hover:text-brand">
                          {item.name}
                        </Link>
                        <span className="text-sm text-muted">
                          {item.variant} · Qty {item.qty}
                        </span>
                      </div>
                      <span className="font-semibold">{inr(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
