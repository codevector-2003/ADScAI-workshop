"use client";

import { useEffect, useRef, useState } from "react";

type OrderMenuItem = { id: string; name: string };
type OrderItem = {
  id: string;
  quantity: number;
  unitPriceCents: number;
  menuItem: OrderMenuItem;
};
type Order = {
  id: string;
  status: string;
  totalCents: number;
  notes?: string | null;
  createdAt: string | Date;
  items: OrderItem[];
};

type Toast = { uid: string; message: string };

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(d: string | Date) {
  return new Date(d).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function badgeClass(status: string) {
  const s = status.toLowerCase();
  if (s === "pending") return "badge badge-pending";
  if (s === "ready") return "badge badge-ready";
  if (s === "picked_up" || s === "collected" || s === "completed")
    return "badge badge-collected";
  if (s === "cancelled" || s === "canceled") return "badge badge-cancelled";
  return "badge";
}

export function OrdersClient({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const prevStatuses = useRef<Map<string, string>>(
    new Map(initialOrders.map((o) => [o.id, o.status])),
  );

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/orders");
        if (!res.ok) return;
        const fresh: Order[] = await res.json();

        const newToasts: Toast[] = [];
        for (const order of fresh) {
          const prev = prevStatuses.current.get(order.id);
          if (
            prev !== undefined &&
            prev !== "ready" &&
            order.status === "ready"
          ) {
            newToasts.push({
              uid: `${order.id}-${Date.now()}`,
              message: `Order #${order.id.slice(-6).toUpperCase()} is ready for pickup!`,
            });
          }
          prevStatuses.current.set(order.id, order.status);
        }

        setOrders(fresh);
        if (newToasts.length > 0) {
          setToasts((t) => [...t, ...newToasts]);
        }
      } catch {
        // ignore transient network errors
      }
    }, 10_000);

    return () => clearInterval(interval);
  }, []);

  // Auto-dismiss oldest toast after 6 seconds
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => setToasts((t) => t.slice(1)), 6000);
    return () => clearTimeout(timer);
  }, [toasts]);

  function dismiss(uid: string) {
    setToasts((t) => t.filter((toast) => toast.uid !== uid));
  }

  return (
    <>
      {toasts.length > 0 && (
        <div
          style={{
            position: "fixed",
            top: "1rem",
            right: "1rem",
            zIndex: 100,
            display: "grid",
            gap: "0.5rem",
            width: "min(360px, calc(100vw - 2rem))",
          }}
        >
          {toasts.map((toast) => (
            <div
              key={toast.uid}
              className="card"
              style={{
                padding: "0.85rem 1rem",
                background: "var(--success-soft)",
                borderColor: "var(--success)",
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <span style={{ fontSize: "1.1rem" }} aria-hidden>
                ✅
              </span>
              <span
                style={{
                  flex: 1,
                  fontSize: "0.9rem",
                  color: "var(--success)",
                  fontWeight: 600,
                }}
              >
                {toast.message}
              </span>
              <button
                onClick={() => dismiss(toast.uid)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--success)",
                  fontSize: "1.2rem",
                  lineHeight: 1,
                  padding: "0 0 0 0.25rem",
                  cursor: "pointer",
                }}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {orders.length === 0 && (
        <div
          className="card"
          style={{ padding: "2.5rem 1.5rem", textAlign: "center" }}
        >
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }} aria-hidden>
            🍽
          </div>
          <h3 style={{ margin: "0 0 0.4rem" }}>No orders yet</h3>
          <p
            style={{
              color: "var(--muted)",
              margin: "0 0 1rem",
              fontSize: "0.9rem",
            }}
          >
            Browse the menu and place your first pre-order.
          </p>
          <a
            href="/menu"
            className="btn btn-primary"
            style={{ textDecoration: "none" }}
          >
            Browse menu
          </a>
        </div>
      )}

      <div style={{ display: "grid", gap: "1rem" }}>
        {orders.map((order) => (
          <article
            key={order.id}
            className="card"
            style={{ padding: "1.1rem 1.25rem" }}
          >
            <header
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
                marginBottom: "0.85rem",
                paddingBottom: "0.85rem",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Order
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    marginTop: 2,
                  }}
                >
                  <strong
                    style={{
                      fontSize: "1.05rem",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    #{order.id.slice(-6).toUpperCase()}
                  </strong>
                  <span className={badgeClass(order.status)}>
                    {order.status}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--muted)",
                    marginTop: 3,
                  }}
                >
                  {formatDate(order.createdAt)}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Total
                </div>
                <strong
                  style={{
                    fontSize: "1.15rem",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatPrice(order.totalCents)}
                </strong>
              </div>
            </header>
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: "none",
                display: "grid",
                gap: "0.35rem",
              }}
            >
              {order.items.map((it) => (
                <li
                  key={it.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.9rem",
                  }}
                >
                  <span>
                    <span
                      style={{
                        color: "var(--muted)",
                        fontVariantNumeric: "tabular-nums",
                        marginRight: "0.5rem",
                      }}
                    >
                      {it.quantity}×
                    </span>
                    {it.menuItem.name}
                  </span>
                  <span
                    style={{
                      color: "var(--muted)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatPrice(it.unitPriceCents * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            {order.notes && (
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "var(--muted)",
                  marginTop: "0.85rem",
                  marginBottom: 0,
                  paddingTop: "0.75rem",
                  borderTop: "1px solid var(--border)",
                }}
              >
                <strong style={{ color: "var(--text)" }}>Notes:</strong>{" "}
                {order.notes}
              </p>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
