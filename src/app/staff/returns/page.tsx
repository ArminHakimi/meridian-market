"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "../../returns/return-portal.module.scss";

type ReturnRequest = {
  id: string;
  order_number: string;
  customer_email: string;
  reason: string;
  order_status: string;
  items: { productName: string; quantity: number; unitPrice: number }[];
  created_at: string;
};

export default function StaffReturnsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<ReturnRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/staff/returns", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as {
          requests?: ReturnRequest[];
          error?: string;
        };
        if (!response.ok) {
          if (response.status === 401) {
            router.replace("/staff/login");
            return null;
          }
          throw new Error(result.error ?? "Could not load requests.");
        }
        return result.requests ?? [];
      })
      .then((loadedRequests) => {
        if (active && loadedRequests) setRequests(loadedRequests);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load requests.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadToken, router]);

  async function resolveRequest(id: string, decision: "approved" | "rejected") {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`/api/staff/returns/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: notes[id] ?? "" }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not resolve this request.");
      setRequests((current) => current.filter((item) => item.id !== id));
    } catch (resolveError) {
      setError(
        resolveError instanceof Error
          ? resolveError.message
          : "Could not resolve this request.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.replace("/staff/login");
  }

  return (
    <main className={`${styles.page} ${styles.queuePage}`}>
      <header className={styles.queueHeader}>
        <div>
          <p className={styles.eyebrow}>STAFF PORTAL</p>
          <h1>Return requests</h1>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.secondaryButton} href="/staff/orders">
            Orders
          </Link>
          <button
            type="button"
            className={styles.secondaryButton}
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

      {error ? (
        <p className={styles.error} role="alert">
          {error}{" "}
          <Link href="/staff/login">Staff sign-in</Link>
        </p>
      ) : null}
      {loading ? <p className={styles.intro}>Loading requests…</p> : null}
      {!loading && requests.length === 0 && !error ? (
        <section className={styles.card}><p>No pending return requests.</p></section>
      ) : null}

      <div className={styles.requestList}>
        {requests.map((request) => (
          <article className={styles.card} key={request.id}>
            <div className={styles.requestHeading}>
              <div>
                <p className={styles.eyebrow}>{request.order_number}</p>
                <h2>{request.customer_email}</h2>
              </div>
              <time dateTime={request.created_at}>
                {new Date(request.created_at).toLocaleString()}
              </time>
            </div>
            <p className={styles.orderStatus}>Order status: {request.order_status}</p>
            <ul className={styles.items}>
              {request.items.map((item, index) => (
                <li key={`${item.productName}-${index}`}>
                  {item.productName} · {item.quantity} ×{" "}
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                  }).format(item.unitPrice)}
                </li>
              ))}
            </ul>
            <h3>Customer’s reason</h3>
            <p>{request.reason}</p>
            <label className={styles.noteLabel}>
              Staff note (optional)
              <textarea
                rows={3}
                maxLength={1000}
                value={notes[request.id] ?? ""}
                onChange={(event) =>
                  setNotes((current) => ({ ...current, [request.id]: event.target.value }))
                }
              />
            </label>
            <div className={styles.headerActions}>
              <button
                type="button"
                disabled={busyId === request.id}
                onClick={() => void resolveRequest(request.id, "approved")}
              >
                {busyId === request.id ? "Saving…" : "Approve request"}
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={busyId === request.id}
                onClick={() => void resolveRequest(request.id, "rejected")}
              >
                Reject request
              </button>
            </div>
          </article>
        ))}
      </div>
      <p className={styles.policy}>
        Decisions are recorded for the support team. This demo does not initiate
        a return shipment or issue a refund.
      </p>
    </main>
  );
}
