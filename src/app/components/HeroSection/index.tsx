import { Icon } from "../shared";
import { ProductPhoto } from "../ProductPhoto";
import styles from "./hero-section.module.scss";

export function HeroSection() {
  return (
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <span className={styles.eyebrow}><span className={styles.eyebrowDot} /> THE EVERYDAY EDIT — VOL. 04</span>
        <h1>Good things,<br /><em>better days.</em></h1>
        <p>Considered finds for your everyday. Made to be used, loved, and lived in.</p>
        <a className={styles.buttonDark} href="#shop">Find your something <Icon name="arrow" size={17} /></a>
        <div className={styles.heroNote}>
          <span className={styles.avatarStack}><i>J</i><i>A</i><i>M</i></span>
          <span>Loved by <strong>2,400+</strong> everyday explorers</span>
        </div>
      </div>
      <div className={styles.heroArt} aria-label="Featured Cloud Nine Headphones">
        <span className={styles.heroSun} />
        <div className={styles.heroProductCard}>
          <ProductPhoto
            product={{ id: "cloud-nine-headphones", emoji: "🎧" }}
            className={styles.heroProductPhoto}
            sizes="(max-width: 640px) 78vw, (max-width: 900px) 85vw, 390px"
          />
          <div className={styles.heroProductTag}>
            <span>THE LITTLE UPGRADE</span>
            <strong>Cloud Nine Headphones</strong>
            <span>$129 <del>$159</del></span>
          </div>
        </div>
        <div className={styles.heroSticker}><span>made for<br />slow days</span><span className={styles.stickerStar}>✳</span></div>
        <span className={styles.heroCaption}>01 / SOMETHING TO TUNE INTO</span>
      </div>
    </section>
  );
}
