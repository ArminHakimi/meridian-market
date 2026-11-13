import styles from "./site-footer.module.scss";

export function SiteFooter() {
  return (
    <footer className={styles.siteFooter}>
      <a className={styles.brandFooter} href="#"><span className={styles.brandMark}>m</span><span>meridian<span className={styles.brandLight}>market</span></span></a>
      <p>Everyday things, chosen with care.</p>
      <span>© 2026 Meridian Market · A learning demo, made for curious people.</span>
    </footer>
  );
}
