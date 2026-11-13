import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/store";
import type { StoreStatus } from "./types";

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [storeStatus, setStoreStatus] = useState<StoreStatus>("demo");
  const [catalogNotice, setCatalogNotice] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/products")
      .then(async (response) => {
        const result = (await response.json()) as {
          products?: Product[];
          source?: StoreStatus;
          error?: string;
        };
        if (!response.ok) throw new Error(result.error ?? "Could not load products.");
        if (result.products) setProducts(result.products);
        if (result.source) setStoreStatus(result.source);
      })
      .catch((error: unknown) => {
        console.error("Could not load the product catalog.", error);
        setCatalogNotice(
          error instanceof Error ? error.message : "The product catalog could not be loaded.",
        );
      });
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesSearch =
        !query ||
        `${product.name} ${product.description} ${product.category}`
          .toLowerCase()
          .includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, products, search]);

  return {
    products,
    setProducts,
    storeStatus,
    catalogNotice,
    setCatalogNotice,
    activeCategory,
    setActiveCategory,
    search,
    setSearch,
    filteredProducts,
  };
}
