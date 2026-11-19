import "server-only";
import type { Product } from "@/lib/store";
import { supabaseRequest } from "./supabase";

export type DatabaseProduct = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  emoji: string;
  accent: string;
  stock: number;
  featured: boolean;
};

export const productSelectQuery =
  "products?select=id,name,category,description,price,compare_at_price,emoji,accent,stock,featured&is_active=eq.true&order=featured.desc,name.asc";

export function toProduct(row: DatabaseProduct): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price
      ? Number(row.compare_at_price)
      : undefined,
    emoji: row.emoji,
    accent: row.accent,
    stock: row.stock,
    featured: row.featured,
  };
}

export async function fetchActiveProducts(): Promise<Product[]> {
  const rows = await supabaseRequest<DatabaseProduct[]>(productSelectQuery);
  return rows.map(toProduct);
}
