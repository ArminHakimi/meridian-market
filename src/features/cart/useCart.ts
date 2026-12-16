import { useMemo } from "react";
import type { Product } from "@/lib/store";
import { useLocalStorage } from "@/app/hooks";
import type { CartLine, SavedOrder } from "./types";

export function useCart(products: Product[]) {
  const [cart, setCart] = useLocalStorage<CartLine[]>("meridian-cart", []);
  const [orders, setOrders] = useLocalStorage<SavedOrder[]>("meridian-orders", []);

  const cartItems = useMemo(
    () =>
      cart.flatMap((line) => {
        const product = products.find((item) => item.id === line.productId);
        return product ? [{ product, quantity: line.quantity }] : [];
      }),
    [cart, products],
  );

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 6;
  const orderTotal = subtotal + shipping;

  function addToCart(product: Product) {
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return [...current, { productId: product.id, quantity: 1 }];
    });
  }

  function updateQuantity(productId: string, change: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.productId === productId
            ? { ...line, quantity: line.quantity + change }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  return {
    cart,
    setCart,
    orders,
    setOrders,
    cartItems,
    cartCount,
    subtotal,
    shipping,
    orderTotal,
    addToCart,
    updateQuantity,
  };
}
