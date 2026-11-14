import { formatPrice, type Product } from "@/lib/store";
import { Icon } from "../shared";
import { ProductPhoto } from "../ProductPhoto";
import styles from "./product-tile.module.scss";

export function ProductTile({
  product,
  onAdd,
  compact = false,
}: {
  product: Product;
  onAdd: (product: Product) => void;
  compact?: boolean;
}) {
  return (
    <article className={styles.productCard}>
      <div className={`${styles.productArt} ${styles[`art${product.accent.charAt(0).toUpperCase()}${product.accent.slice(1)}`]}`}>
        <ProductPhoto product={product} className={styles.productPhoto} sizes="(max-width: 680px) 50vw, 25vw" />
        {product.compareAtPrice && !compact ? (
          <span className={styles.productBadge}>A little less</span>
        ) : null}
        <button
          className={styles.quickAdd}
          type="button"
          aria-label={`Add ${product.name} to bag`}
          onClick={() => onAdd(product)}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
      <div className={styles.productMeta}>
        <div>
          <span className={styles.productCategory}>{product.category}</span>
          <h3>{product.name}</h3>
          {!compact ? <p>{product.description}</p> : null}
        </div>
        <span className={styles.productPrice}>{formatPrice(product.price)}</span>
      </div>
    </article>
  );
}
