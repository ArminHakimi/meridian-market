import { type FormEvent } from "react";
import Link from "next/link";
import { Icon } from "../shared";
import type { CartItem } from "../shared";
import { ProductPhoto } from "../ProductPhoto";
import { formatPrice } from "@/lib/store";
import styles from "./checkout-modal.module.scss";

export function CheckoutModal({
  cartItems,
  customerEmail,
  customerName,
  onClose,
  onEmailChange,
  onNameChange,
  onSubmit,
  onShippingChange,
  orderError,
  shippingAddress,
  shipping,
  orderTotal,
}: {
  cartItems: CartItem[];
  customerEmail: string;
  customerName: string;
  onClose: () => void;
  onEmailChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onShippingChange: (value: string) => void;
  orderError: string;
  shippingAddress: string;
  shipping: number;
  orderTotal: number;
}) {
  return (
    <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.checkoutModal} role="dialog" aria-modal="true" aria-labelledby="checkout-title">
        <div className={styles.drawerHeading}>
          <div><span className={styles.eyebrow}>ONE LAST LOOK</span><h2 id="checkout-title">Review your order</h2></div>
          <button className={styles.iconButton} onClick={onClose} aria-label="Close checkout"><Icon name="close" /></button>
        </div>
        <p className={styles.checkoutIntro}>The assistant can help build your bag, but nothing is ordered until you confirm below.</p>
        <p className={styles.accountPrompt}>
          Want to save this order to your account?{" "}
          <Link href="/account" target="_blank" rel="noopener noreferrer">
            Sign in or create an account
          </Link>{" "}
          in a new tab to keep checkout open.
        </p>
        <div className={styles.reviewItems}>
          {cartItems.map(({ product, quantity }) => (
            <div key={product.id}>
              <span className={styles.reviewProduct}>
                <span className={styles.reviewPhotoFrame}>
                  <ProductPhoto product={product} className={styles.reviewPhoto} sizes="34px" />
                </span>
                <span>{product.name} <i>× {quantity}</i></span>
              </span>
              <strong>{formatPrice(product.price * quantity)}</strong>
            </div>
          ))}
          <div><span>Shipping</span><strong>{shipping ? formatPrice(shipping) : "Free"}</strong></div>
          <div className={styles.reviewTotal}><span>Total</span><strong>{formatPrice(orderTotal)}</strong></div>
        </div>
        <form className={styles.checkoutForm} onSubmit={onSubmit}>
          <label>Your name<input required minLength={2} maxLength={100} value={customerName} onChange={(event) => onNameChange(event.target.value)} placeholder="Alex Morgan" /></label>
          <label>Email for your order<input required type="email" maxLength={254} value={customerEmail} onChange={(event) => onEmailChange(event.target.value)} placeholder="alex@example.com" /></label>
          <label>Delivery address<textarea required minLength={8} maxLength={500} value={shippingAddress} onChange={(event) => onShippingChange(event.target.value)} placeholder="Street address, city, postal code" rows={2} /></label>
          <label className={styles.confirmCheck}><input type="checkbox" name="confirm-order" required /><span>I’ve reviewed the items, delivery details, and total. Place this order.</span></label>
          {orderError ? <p className={styles.inlineError} role="alert">{orderError}</p> : null}
          <button className={styles.checkoutButton} type="submit">Confirm & place order <Icon name="arrow" size={17} /></button>
          <span className={styles.checkoutNote}>Demo checkout only—no payment is collected. Orders are linked to your account when you use its email.</span>
        </form>
      </section>
    </div>
  );
}
