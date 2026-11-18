"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "../../returns/return-portal.module.scss";

export default function StaffLoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fstaff%2Forders`,
        },
      });
      if (signInError) throw signInError;
      setMessage("If this is an authorized staff account, a sign-in link is on its way.");
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Could not send a sign-in link. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <Link className={styles.backLink} href="/">← Meridian Market</Link>
      <section className={styles.card}>
        <p className={styles.eyebrow}>STAFF PORTAL</p>
        <h1>Sign in to manage orders</h1>
        <p className={styles.intro}>
          Staff accounts receive a secure, one-time sign-in link by email.
        </p>
        <form className={styles.form} onSubmit={sendLink}>
          <label>
            Staff email
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          {message ? <p className={styles.success} role="status">{message}</p> : null}
          <button type="submit" disabled={loading}>
            {loading ? "Sending link…" : "Email me a sign-in link"}
          </button>
        </form>
      </section>
    </main>
  );
}
