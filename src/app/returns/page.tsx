"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./return-portal.module.scss";

export default function ReturnsPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/gateway/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: formData.get("orderNumber"),
          email: formData.get("email"),
          reason: formData.get("reason"),
        }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not submit the request.");
      setMessage(result.message ?? "Your request was submitted for review.");
      form.reset();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit the request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link className={styles.backLink} href="/">← Meridian Market</Link>
      <section className={styles.card}>
        <p className={styles.eyebrow}>RETURNS &amp; EXCHANGES</p>
        <h1>How can we help?</h1>
        <p className={styles.intro}>
          Share your order details and our team will review your request. Sending
          a request does not start a return or issue a refund.
        </p>
        <form className={styles.form} onSubmit={submitRequest}>
          <label>
            Order number
            <input
              name="orderNumber"
              autoComplete="off"
              required
              minLength={4}
              maxLength={32}
              pattern="[\w-]{4,32}"
              placeholder="MM-1042"
            />
          </label>
          <label>
            Checkout email
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label>
            What would you like to return, and why?
            <textarea name="reason" required minLength={10} maxLength={1000} rows={5} />
          </label>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          {message ? <p className={styles.success} role="status">{message}</p> : null}
          <button type="submit" disabled={loading}>
            {loading ? "Sending request…" : "Send for review"}
          </button>
        </form>
        <p className={styles.policy}>
          Our policy allows unused items in original condition to be returned
          within 30 days of delivery. Staff will verify eligibility and follow
          up with next steps.
        </p>
      </section>
    </main>
  );
}
