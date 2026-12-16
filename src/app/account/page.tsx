"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import styles from "../returns/return-portal.module.scss";

type CustomerOrder = {
  order_number: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
  subtotal: number;
  shipping_fee: number;
  created_at: string;
  order_items: { product_name: string; quantity: number }[];
};

type CustomerProfile = {
  customer_name: string;
  shipping_address: string;
};

type AccountState = "loading" | "signed-out" | "signed-in" | "error";

export default function AccountPage() {
  const [state, setState] = useState<AccountState>("loading");
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [profile, setProfile] = useState<CustomerProfile>({
    customer_name: "",
    shipping_address: "",
  });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        let customerEmail: string | undefined;
        if (process.env.NODE_ENV === "development") {
          customerEmail = "armin.hakimi006@gmail.com";
        } else {
          const supabase = createSupabaseBrowserClient();
          const { data, error: userError } = await supabase.auth.getSession();
          if (userError) throw userError;
          customerEmail = data.session?.user.email;
        }

        if (!customerEmail) {
          if (active) setState("signed-out");
          return;
        }

        if (active) {
          setEmail(customerEmail);
          setLoadingOrders(true);
        }
        const [ordersResponse, profileResponse] = await Promise.all([
          fetch("/api/gateway/account/orders", { cache: "no-store" }),
          fetch("/api/gateway/account/profile", { cache: "no-store" }),
        ]);
        const [ordersResult, profileResult] = (await Promise.all([
          ordersResponse.json(),
          profileResponse.json(),
        ])) as [
          { orders?: CustomerOrder[]; error?: string },
          { profile?: CustomerProfile | null; error?: string },
        ];
        if (!ordersResponse.ok) {
          throw new Error(ordersResult.error ?? "Could not load your orders.");
        }
        if (!profileResponse.ok) {
          throw new Error(profileResult.error ?? "Could not load your profile.");
        }
        if (active) {
          setOrders(ordersResult.orders ?? []);
          if (profileResult.profile) setProfile(profileResult.profile);
          setState("signed-in");
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your account.",
          );
          setState("error");
        }
      } finally {
        if (active) setLoadingOrders(false);
      }
    }

    void loadAccount();
    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    setSavingProfile(true);

    try {
      const response = await fetch("/api/gateway/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const result = (await response.json()) as {
        profile?: CustomerProfile;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "Could not save your profile.");
      if (!result.profile) throw new Error("Profile service returned no saved details.");
      setProfile(result.profile);
      setProfileMessage("Your details are saved and ready for checkout.");
    } catch (saveError) {
      setProfileError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your profile. Please try again.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Faccount`,
        },
      });
      if (signInError) throw signInError;
      setMessage("Check your email for a secure sign-in link.");
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Could not send a sign-in link. Please try again.",
      );
    }
  }

  async function signOut() {
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setOrders([]);
      setProfile({ customer_name: "", shipping_address: "" });
      setEmail("");
      setState("signed-out");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out. Please try again.",
      );
    }
  }

  return (
    <main className={`${styles.page} ${styles.accountPage}`}>
      <Link className={styles.backLink} href="/">← Meridian Market</Link>
      <section className={styles.card}>
        <p className={styles.eyebrow}>YOUR MERIDIAN ACCOUNT</p>
        <h1>{state === "signed-in" ? "Your account" : "A little more personal"}</h1>

        {state === "loading" ? <p className={styles.intro}>Checking your account…</p> : null}

        {state === "signed-out" ? (
          <>
            <p className={styles.intro}>
              Sign in or create an account with an email link to see your orders.
              Guest checkout is still available.
            </p>
            <form className={styles.form} onSubmit={sendSignInLink}>
              <label>
                Email address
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
              <button type="submit">Email me a sign-in link</button>
            </form>
          </>
        ) : null}

        {state === "signed-in" ? (
          <>
            <div className={styles.accountActions}>
              <p className={styles.intro}>Signed in as <strong>{email}</strong></p>
              <button type="button" className={styles.secondaryButton} onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
            <section className={styles.profileSection} aria-labelledby="profile-title">
              <h2 id="profile-title">Your details</h2>
              <p className={styles.intro}>
                Save your delivery details once and we’ll fill them in at checkout.
              </p>
              <form className={styles.form} onSubmit={saveProfile}>
                <label>
                  Full name
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    value={profile.customer_name}
                    onChange={(event) => setProfile({ ...profile, customer_name: event.target.value })}
                  />
                </label>
                <label>
                  Account email
                  <input type="email" autoComplete="email" value={email} readOnly />
                </label>
                <label>
                  Delivery address
                  <textarea
                    autoComplete="street-address"
                    required
                    minLength={8}
                    maxLength={500}
                    rows={3}
                    value={profile.shipping_address}
                    onChange={(event) => setProfile({ ...profile, shipping_address: event.target.value })}
                  />
                </label>
                {profileError ? <p className={styles.error} role="alert">{profileError}</p> : null}
                {profileMessage ? <p className={styles.success} role="status">{profileMessage}</p> : null}
                <button type="submit" disabled={savingProfile}>
                  {savingProfile ? "Saving details…" : "Save details"}
                </button>
              </form>
            </section>
            {loadingOrders ? <p className={styles.intro}>Loading orders…</p> : null}
            {!loadingOrders && orders.length === 0 ? (
              <p className={styles.intro}>No orders are linked to this account yet.</p>
            ) : null}
            <div className={styles.customerOrderList}>
              {orders.map((order) => (
                <article className={styles.customerOrder} key={order.order_number}>
                  <div className={styles.requestHeading}>
                    <div>
                      <p className={styles.eyebrow}>{order.order_number}</p>
                      <h2>{order.status}</h2>
                    </div>
                    <time dateTime={order.created_at}>
                      {new Date(order.created_at).toLocaleDateString()}
                    </time>
                  </div>
                  <ul className={styles.items}>
                    {order.order_items.map((item, index) => (
                      <li key={`${item.product_name}-${index}`}>
                        {item.product_name} · {item.quantity}
                      </li>
                    ))}
                  </ul>
                  {order.tracking_number ? (
                    <p className={styles.orderStatus}>Tracking: {order.tracking_number}</p>
                  ) : null}
                  {order.estimated_delivery ? (
                    <p className={styles.orderStatus}>
                      Estimated delivery: {new Date(`${order.estimated_delivery}T00:00:00`).toLocaleDateString()}
                    </p>
                  ) : null}
                  <strong>{formatPrice(Number(order.subtotal) + Number(order.shipping_fee), 2)}</strong>
                </article>
              ))}
            </div>
          </>
        ) : null}

        {error && state !== "signed-out" ? (
          <p className={styles.error} role="alert">{error}</p>
        ) : null}
        {state === "error" ? (
          <button type="button" className={styles.secondaryButton} onClick={() => window.location.reload()}>
            Try again
          </button>
        ) : null}
      </section>
    </main>
  );
}
