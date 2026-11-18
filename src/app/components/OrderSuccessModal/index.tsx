import { Icon } from "../shared";
import styles from "./order-success-modal.module.scss";

export function OrderSuccessModal({
  onClose,
  order,
}: {
  onClose: () => void;
  order: { orderNumber: string; status: string; total: number } | null;
}) {
  if (!order) return null;

  return (
    <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.successModal} role="dialog" aria-modal="true" aria-labelledby="success-title">
        <button className={`${styles.iconButton} ${styles.successClose}`} onClick={onClose} aria-label="Close order confirmation"><Icon name="close" /></button>
        <div className={styles.successIcon}><Icon name="check" size={28} /></div>
        <span className={styles.eyebrow}>A LITTLE SOMETHING IS ON ITS WAY</span>
        <h2 id="success-title">Order <em>placed.</em></h2>
        <p>Your order <strong>{order.orderNumber}</strong> is {order.status.toLowerCase()}. If you were signed in at checkout, you can find it in your account.</p>
        <div className={styles.successTotal}><span>Order total</span><strong>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(order.total)}</strong></div>
        <button className={styles.checkoutButton} onClick={onClose}>Keep exploring <Icon name="arrow" size={17} /></button>
      </section>
    </div>
  );
}
