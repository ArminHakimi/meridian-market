export type CartLine = { productId: string; quantity: number };

export type SavedOrder = {
  orderNumber: string;
  subtotal: number;
  total: number;
  status: string;
  placedAt: string;
};
