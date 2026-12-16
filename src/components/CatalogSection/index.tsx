import { ProductTile } from "../ProductTile";
import { Icon } from "../shared";
import type { Product } from "@/lib/store";
import styles from "./catalog-section.module.scss";

export function CatalogSection({
  activeCategory,
  catalogNotice,
  categories,
  filteredProducts,
  onAddToCart,
  onResetFilters,
  onSearchChange,
  onSelectCategory,
  products,
  search,
}: {
  activeCategory: string;
  catalogNotice: string;
  categories: string[];
  filteredProducts: Product[];
  onAddToCart: (product: Product) => void;
  onResetFilters: () => void;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: string) => void;
  products: Product[];
  search: string;
}) {
  return (
    <section className={styles.shopSection} id="shop">
      <div className={styles.shopHeading}>
        <div>
          <span className={styles.eyebrow}>A FEW GOOD THINGS</span>
          <h2>Find your <em>everyday.</em></h2>
        </div>
        <div className={styles.catalogTools}>
          <label className={styles.searchField} htmlFor="store-search">
            <Icon name="search" size={18} />
            <input
              id="store-search"
              placeholder="Search the little things..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>
          <span className={styles.productCount}>{filteredProducts.length} finds</span>
        </div>
      </div>
      {catalogNotice ? <p className={styles.catalogNotice} role="alert">{catalogNotice}</p> : null}

      <div className={styles.shopLayout}>
        <aside className={styles.categoryNav} aria-label="Product categories">
          <span className={styles.categoryTitle}>THE COLLECTION</span>
          {categories.map((category) => (
            <button
              key={category}
              className={category === activeCategory ? styles.categoryLinkActive : styles.categoryLink}
              onClick={() => onSelectCategory(category)}
            >
              {category}
              {category === "All" ? <span>{products.length}</span> : null}
            </button>
          ))}
          <div className={styles.categoryNote}>
            <span>✳</span>
            <p>Good things don’t need to be complicated. Neither should shopping.</p>
          </div>
        </aside>

        <div className={styles.productGrid}>
          {filteredProducts.map((product) => (
            <ProductTile key={product.id} product={product} onAdd={onAddToCart} />
          ))}
          {filteredProducts.length === 0 ? (
            <div className={styles.emptyProducts}>
              <span>✳</span>
              <h3>Nothing just yet.</h3>
              <p>Try a different search or pick another collection.</p>
              <button className={styles.textButton} onClick={onResetFilters}>See all finds <Icon name="arrow" size={16} /></button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
