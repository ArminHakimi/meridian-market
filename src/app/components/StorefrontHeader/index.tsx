import { Icon } from "../shared";
import Link from "next/link";
import styles from "./storefront-header.module.scss";

export function StorefrontHeader({
  cartCount,
  onFocusSearch,
  onOpenAssistant,
  onOpenCart,
  onSelectCategory,
}: {
  cartCount: number;
  onFocusSearch: () => void;
  onOpenAssistant: () => void;
  onOpenCart: () => void;
  onSelectCategory: (category: string) => void;
}) {
  return (
    <header className={styles.siteHeader}>
      <a className={styles.brand} href="#" aria-label="Meridian Market home">
        <span className={styles.brandMark}>m</span>
        <span>meridian<span className={styles.brandLight}>market</span></span>
      </a>
      <nav className={styles.mainNav} aria-label="Main navigation">
        <a className={styles.navActive} href="#shop">Shop</a>
        <a href="#shop" onClick={() => onSelectCategory("Outdoors")}>Outdoors</a>
        <a href="#shop" onClick={() => onSelectCategory("Home")}>Home goods</a>
        <a href="#assistant" onClick={(event) => { event.preventDefault(); onOpenAssistant(); }}>Our little helper</a>
      </nav>
      <div className={styles.headerActions}>
        <button className={styles.iconButton} aria-label="Search products" onClick={onFocusSearch}>
          <Icon name="search" />
        </button>
        <Link className={styles.accountButton} href="/account" aria-label="Customer account">
          <Icon name="account" size={18} />
          <span>Account</span>
        </Link>
        <button className={styles.assistantTrigger} type="button" onClick={onOpenAssistant} aria-label="Ask Meridian">
          <Icon name="sparkle" size={17} />
          <span>Ask Meridian</span>
        </button>
        <button className={styles.bagButton} onClick={onOpenCart} aria-label={`Shopping bag, ${cartCount} items`}>
          <Icon name="bag" size={19} />
          <span>Bag</span>
          <span className={styles.bagCount}>{cartCount}</span>
        </button>
      </div>
    </header>
  );
}
