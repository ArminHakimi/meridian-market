"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "../../returns/return-portal.module.scss";

type StaffOrder = {
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
  subtotal: number;
  shipping_fee: number;
  created_at: string;
  order_items: {
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
};

type OrderDraft = {
  status: string;
  trackingNumber: string;
  estimatedDelivery: string;
};

type OrderLoadResult = {
  response: Response;
  result: { orders?: StaffOrder[]; error?: string };
};

const ORDER_STATUSES = ["Processing", "In transit", "Delivered", "Cancelled"];

function toDraft(order: StaffOrder): OrderDraft {
  return {
    status: order.status,
    trackingNumber: order.tracking_number ?? "",
    estimatedDelivery: order.estimated_delivery ?? "",
  };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

export default function StaffOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [drafts, setDrafts] = useState<Record<string, OrderDraft>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const orderRequest = useRef<Promise<OrderLoadResult> | null>(null);

  useEffect(() => {
    let active = true;
    const request =
      orderRequest.current ??
      (orderRequest.current = fetch("/api/staff/orders", { cache: "no-store" }).then(
        async (response) => ({
          response,
          result: (await response.json()) as OrderLoadResult["result"],
        }),
      ));

    async function loadOrders() {
      try {
        const { response, result } = await request;
        if (!response.ok) {
          if (response.status === 401) {
            router.replace("/staff/login");
            return;
          }
          throw new Error(result.error ?? "Could not load orders.");
        }

        const loadedOrders = result.orders ?? [];
        if (active) {
          setOrders(loadedOrders);
          setDrafts(
            Object.fromEntries(
              loadedOrders.map((order) => [order.order_number, toDraft(order)]),
            ),
          );
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load orders.");
        }
      } finally {
        if (orderRequest.current === request) orderRequest.current = null;
        if (active) setLoading(false);
      }
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, [reloadToken, router]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.order_number, order.customer_name, order.customer_email]
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [orders, search]);

  function updateDraft(orderNumber: string, changes: Partial<OrderDraft>) {
    setDrafts((current) => ({
      ...current,
      [orderNumber]: { ...current[orderNumber], ...changes },
    }));
    setMessage("");
  }

  async function saveOrder(orderNumber: string) {
    const draft = drafts[orderNumber];
    if (!draft) return;

    setBusyOrder(orderNumber);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        `/api/staff/orders/${encodeURIComponent(orderNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        },
      );
      const result = (await response.json()) as {
        order?: Pick<
          StaffOrder,
          "order_number" | "status" | "tracking_number" | "estimated_delivery"
        >;
        error?: string;
      };
      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/staff/login");
          return;
        }
        throw new Error(result.error ?? "Could not update this order.");
      }
      const updatedOrder = result.order;
      if (!updatedOrder) throw new Error("Order service returned no updated order.");

      setOrders((current) =>
        current.map((order) =>
          order.order_number === orderNumber
            ? {
                ...order,
                status: updatedOrder.status,
                tracking_number: updatedOrder.tracking_number,
                estimated_delivery: updatedOrder.estimated_delivery,
              }
            : order,
        ),
      );
      setDrafts((current) => ({
        ...current,
        [orderNumber]: {
          status: updatedOrder.status,
          trackingNumber: updatedOrder.tracking_number ?? "",
          estimatedDelivery: updatedOrder.estimated_delivery ?? "",
        },
      }));
      setMessage(`Order ${orderNumber} updated.`);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not update this order.",
      );
    } finally {
      setBusyOrder("");
    }
  }

  async function signOut() {
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      router.replace("/staff/login");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error ? signOutError.message : "Could not sign out.",
      );
    }
  }

  return (
    <main className={`${styles.page} ${styles.queuePage}`}>
      <header className={styles.queueHeader}>
        <div>
          <p className={styles.eyebrow}>STAFF PORTAL</p>
          <h1>Orders</h1>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.secondaryButton} href="/staff/returns">
            Return requests
          </Link>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setReloadToken((token) => token + 1);
            }}
          >
            Refresh
          </button>
          <button type="button" className={styles.secondaryButton} onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <div className={styles.orderToolbar}>
        <p className={styles.intro}>
          {loading ? "Loading orders…" : `${orders.length} orders`}
        </p>
        <label className={styles.orderSearch}>
          Search orders
          <input
            type="search"
            value={search}
            placeholder="Order number, customer, or email"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {message ? <p className={styles.success} role="status">{message}</p> : null}
      {!loading && filteredOrders.length === 0 && !error ? (
        <section className={styles.card}>
          <p>{orders.length ? "No orders match your search." : "No orders yet."}</p>
        </section>
      ) : null}

      <div className={styles.requestList}>
        {filteredOrders.map((order) => {
          const draft = drafts[order.order_number] ?? toDraft(order);
          const isSaving = busyOrder === order.order_number;

          return (
            <article className={styles.card} key={order.order_number}>
              <div className={styles.requestHeading}>
                <div>
                  <p className={styles.eyebrow}>{order.order_number}</p>
                  <h2>{order.customer_name}</h2>
                  <p className={styles.orderStatus}>{order.customer_email}</p>
                </div>
                <time dateTime={order.created_at}>
                  {new Date(order.created_at).toLocaleString()}
                </time>
              </div>

              <div className={styles.orderDetails}>
                <div>
                  <h3>Shipping address</h3>
                  <p>{order.shipping_address}</p>
                </div>
                <div>
                  <h3>Items</h3>
                  <ul className={styles.items}>
                    {order.order_items.map((item, index) => (
                      <li key={`${item.product_name}-${index}`}>
                        {item.product_name} · {item.quantity} × {formatCurrency(item.unit_price)}
                      </li>
                    ))}
                  </ul>
                  <strong>
                    Total: {formatCurrency(Number(order.subtotal) + Number(order.shipping_fee))}
                  </strong>
                </div>
              </div>

              <form
                className={styles.orderForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveOrder(order.order_number);
                }}
              >
                <label className={styles.orderField}>
                  Status
                  <select
                    value={draft.status}
                    onChange={(event) =>
                      updateDraft(order.order_number, { status: event.target.value })
                    }
                  >
                    {!ORDER_STATUSES.includes(draft.status) ? (
                      <option value={draft.status}>{draft.status}</option>
                    ) : null}
                    {ORDER_STATUSES.map((status) => (
                      <option value={status} key={status}>{status}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.orderField}>
                  Tracking number
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.trackingNumber}
                    onChange={(event) =>
                      updateDraft(order.order_number, { trackingNumber: event.target.value })
                    }
                  />
                </label>
                <label className={styles.orderField}>
                  Estimated delivery
                  <input
                    type="date"
                    value={draft.estimatedDelivery}
                    onChange={(event) =>
                      updateDraft(order.order_number, { estimatedDelivery: event.target.value })
                    }
                  />
                </label>
                <button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving…" : "Save changes"}
                </button>
              </form>
            </article>
          );
        })}
      </div>
    </main>
  );
}
