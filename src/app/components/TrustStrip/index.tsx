import { Icon } from "../shared";
import styles from "./trust-strip.module.scss";

export function TrustStrip() {
  return (
    <div className={styles.trustStrip}>
      <span><Icon name="check" size={16} /> Thoughtful by design</span>
      <span><Icon name="truck" size={17} /> Free shipping over $75</span>
      <span><Icon name="sparkle" size={16} /> Easy 30-day returns</span>
      <span className={styles.trustNote}>A LITTLE LESS, A LOT MORE MEANING</span>
    </div>
  );
}
