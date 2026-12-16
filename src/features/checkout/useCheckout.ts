import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import type { CartLine, SavedOrder } from "@/features/cart";

export function useCheckout(
  cart: CartLine[],
  setCart: Dispatch<SetStateAction<CartLine[]>>,
  setOrders: Dispatch<SetStateAction<SavedOrder[]>>,
) {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState<SavedOrder | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrderError("");
    const form = event.currentTarget;
    const confirmed = new FormData(form).get("confirm-order") === "on";

    if (!confirmed) {
      setOrderError("Please confirm the order details before placing it.");
      return;
    }

    try {
      const response = await fetch("/api/gateway/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmed,
          customerName,
          email: customerEmail,
          shippingAddress,
          items: cart.map(({ productId, quantity }) => ({ productId, quantity })),
        }),
      });

      const result = (await response.json()) as {
        orderNumber?: string;
        subtotal?: number;
        total?: number;
        status?: string;
        error?: string;
      };

      if (!response.ok) throw new Error(result.error ?? "Could not place your order.");
      if (!result.orderNumber || result.subtotal === undefined || !result.status) {
        throw new Error("Order service returned an incomplete confirmation.");
      }

      const savedOrder: SavedOrder = {
        orderNumber: result.orderNumber,
        subtotal: result.subtotal,
        total: result.total ?? result.subtotal + (result.subtotal >= 75 ? 0 : 6),
        status: result.status,
        placedAt: new Date().toISOString(),
      };

      setOrders((current) => [savedOrder, ...current]);
      setCart([]);
      setCheckoutOpen(false);
      setOrderSuccess(savedOrder);
      setCustomerName("");
      setCustomerEmail("");
      setShippingAddress("");
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : "Could not place your order.",
      );
    }
  }

  async function openCheckout() {
    setOrderError("");
    setCheckoutOpen(true);

    try {
      const response = await fetch("/api/gateway/account/profile", { cache: "no-store" });
      if (response.status === 401) return;

      const result = (await response.json()) as {
        email?: string;
        profile?: { customer_name: string; shipping_address: string } | null;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "Could not load your saved details.");

      setCustomerEmail((current) => current.trim() ? current : result.email ?? "");
      const profile = result.profile;
      if (profile) {
        setCustomerName((current) => current.trim() ? current : profile.customer_name);
        setShippingAddress((current) => current.trim() ? current : profile.shipping_address);
      }
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : "Could not load your saved details.",
      );
    }
  }

  return {
    checkoutOpen,
    setCheckoutOpen,
    orderError,
    setOrderError,
    orderSuccess,
    setOrderSuccess,
    customerName,
    setCustomerName,
    customerEmail,
    setCustomerEmail,
    shippingAddress,
    setShippingAddress,
    placeOrder,
    openCheckout,
  };
}
