export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  emoji: string;
  accent: string;
  stock: number;
  featured: boolean;
};

export type KnowledgeChunk = {
  title: string;
  source: string;
  content: string;
};

export function formatPrice(price: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits,
  }).format(price);
}
