import { Icon } from "../shared";
import styles from "./assistant-promo.module.scss";

export function AssistantPromo({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  return (
    <section className={styles.assistantSection} id="assistant">
      <div className={styles.assistantPromo}>
        <div className={styles.assistantPromoIcon}><Icon name="sparkle" size={23} /></div>
        <div>
          <span className={styles.eyebrow}>A HAND WHEN YOU NEED ONE</span>
          <h2>Not sure? <em>Ask Meridian.</em></h2>
          <p>Product picks, honest answers, and order updates—just ask like a person.</p>
        </div>
        <button className={styles.buttonOutline} type="button" onClick={onOpenAssistant}>Say hello <Icon name="arrow" size={17} /></button>
      </div>
    </section>
  );
}
