import styles from "./site-footer.module.scss";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className={styles.siteFooter}>
      <a className={styles.brandFooter} href="#"><span className={styles.brandMark}>m</span><span>meridian<span className={styles.brandLight}>market</span></span></a>
      <p>Everyday things, chosen with care.</p>
      <nav className={styles.footerLinks} aria-label="Customer and staff links">
        <Link href="/account">Account</Link>
        <Link href="/returns">Returns</Link>
        <Link href="/staff/returns">Staff review</Link>
      </nav>
      <span>© 2026 Meridian Market · A learning demo, made for curious people.</span>
    </footer>
  );
}
