import type { Product } from "@/lib/store";

export const product: Product = {
  id: "slow-morning-mug",
  name: "Slow Morning Mug",
  category: "Home",
  description: "A mug for unhurried mornings.",
  price: 24,
  compareAtPrice: 30,
  emoji: "☕",
  accent: "cream",
  stock: 8,
  featured: true,
};

export const secondProduct: Product = {
  ...product,
  id: "trail-day-pack",
  name: "Trail Day Pack",
  category: "Outdoors",
  price: 68,
  accent: "green",
};
