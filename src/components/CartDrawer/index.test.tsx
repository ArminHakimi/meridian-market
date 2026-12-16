import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CartDrawer } from "./index";
import { product } from "../test-fixtures";

describe("CartDrawer", () => {
  it("renders items and handles quantity and checkout actions", async () => {
    const onCheckout = vi.fn();
    const onUpdateQuantity = vi.fn();
    const user = userEvent.setup();
    render(
      <CartDrawer
        cartCount={2}
        cartItems={[{ product, quantity: 2 }]}
        onCheckout={onCheckout}
        onClose={vi.fn()}
        onUpdateQuantity={onUpdateQuantity}
        shipping={0}
        subtotal={48}
      />,
    );

    expect(screen.getByRole("dialog", { name: /Your bag/i })).toBeInTheDocument();
    expect(screen.getByText("Slow Morning Mug")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove one Slow Morning Mug" }));
    await user.click(screen.getByRole("button", { name: "Add one Slow Morning Mug" }));
    await user.click(screen.getByRole("button", { name: /Review & checkout/i }));
    expect(onUpdateQuantity).toHaveBeenNthCalledWith(1, product.id, -1);
    expect(onUpdateQuantity).toHaveBeenNthCalledWith(2, product.id, 1);
    expect(onCheckout).toHaveBeenCalledOnce();
  });

  it("renders the empty cart and closes it", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<CartDrawer cartCount={0} cartItems={[]} onCheckout={vi.fn()} onClose={onClose} onUpdateQuantity={vi.fn()} shipping={8} subtotal={0} />);
    await user.click(screen.getByRole("button", { name: /Back to browsing/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
