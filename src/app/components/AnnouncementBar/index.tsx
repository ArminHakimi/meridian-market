import { Icon } from "../shared";
import styles from "./announcement-bar.module.scss";

export function AnnouncementBar() {
  return (
    <div className={styles.announcement}>
      <Icon name="sparkle" size={15} />
      <span>Small joys, thoughtfully chosen. Free shipping over $75.</span>
    </div>
  );
}
