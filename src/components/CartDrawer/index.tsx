import { Icon } from "../shared";
import type { CartItem } from "../shared";
import { formatPrice } from "@/lib/store";
import { ProductPhoto } from "../ProductPhoto";
import styles from "./cart-drawer.module.scss";

export function CartDrawer({
  cartCount,
  cartItems,
  onCheckout,
  onClose,
  onUpdateQuantity,
  shipping,
  subtotal,
}: {
  cartCount: number;
  cartItems: CartItem[];
  onCheckout: () => void;
  onClose: () => void;
  onUpdateQuantity: (productId: string, change: number) => void;
  shipping: number;
  subtotal: number;
}) {
  return (
    <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.sideDrawer} role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className={styles.drawerHeading}>
          <div><span className={styles.eyebrow}>THE GOOD STUFF</span><h2 id="cart-title">Your bag <span>({cartCount})</span></h2></div>
          <button className={styles.iconButton} onClick={onClose} aria-label="Close bag"><Icon name="close" /></button>
        </div>
        {cartItems.length ? (
          <>
            <div className={styles.drawerItems}>
              {cartItems.map(({ product, quantity }) => (
                <div className={styles.cartLine} key={product.id}>
                  <div className={`${styles.cartArt} ${styles[`art${product.accent.charAt(0).toUpperCase()}${product.accent.slice(1)}`]}`}>
                    <ProductPhoto product={product} className={styles.cartPhoto} sizes="68px" />
                  </div>
                  <div className={styles.cartLineCopy}><strong>{product.name}</strong><span>{formatPrice(product.price)}</span>
                    <div className={styles.quantityControl}>
                      <button aria-label={`Remove one ${product.name}`} onClick={() => onUpdateQuantity(product.id, -1)}><Icon name="minus" size={14} /></button>
                      <span>{quantity}</span>
                      <button aria-label={`Add one ${product.name}`} onClick={() => onUpdateQuantity(product.id, 1)}><Icon name="plus" size={14} /></button>
                    </div>
                  </div>
                  <strong>{formatPrice(product.price * quantity)}</strong>
                </div>
              ))}
            </div>
            <div className={styles.drawerSummary}>
              <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
              <div><span>Shipping</span><strong>{shipping === 0 ? "On us" : formatPrice(shipping)}</strong></div>
              {shipping > 0 ? <p>You’re {formatPrice(75 - subtotal)} away from free shipping.</p> : <p>A little something extra: shipping’s on us.</p>}
              <button className={styles.checkoutButton} onClick={onCheckout}>Review & checkout <Icon name="arrow" size={17} /></button>
              <span className={styles.checkoutNote}>No payment is taken in this learning demo.</span>
            </div>
          </>
        ) : (
          <div className={styles.emptyCart}><span>🛍️</span><h3>Your bag is taking a breather.</h3><p>When something feels just right, you’ll find it here.</p><button className={styles.checkoutButton} onClick={onClose}>Back to browsing <Icon name="arrow" size={16} /></button></div>
        )}
      </section>
    </div>
  );
}
