import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutModal } from "./index";
import { product } from "../test-fixtures";

describe("CheckoutModal", () => {
  it("renders order details and forwards form changes and submit", () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    const onNameChange = vi.fn();
    const onEmailChange = vi.fn();
    const onShippingChange = vi.fn();
    render(
      <CheckoutModal
        cartItems={[{ product, quantity: 2 }]}
        customerEmail=""
        customerName=""
        onClose={vi.fn()}
        onEmailChange={onEmailChange}
        onNameChange={onNameChange}
        onSubmit={onSubmit}
        onShippingChange={onShippingChange}
        orderError=""
        shippingAddress=""
        shipping={8}
        orderTotal={56}
      />,
    );

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Alex Morgan" } });
    fireEvent.change(screen.getByLabelText("Email for your order"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Delivery address"), { target: { value: "123 Main Street" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(screen.getByRole("button", { name: /Confirm & place order/i }).closest("form")!);
    expect(onNameChange).toHaveBeenCalledWith("Alex Morgan");
    expect(onEmailChange).toHaveBeenCalledWith("alex@example.com");
    expect(onShippingChange).toHaveBeenCalledWith("123 Main Street");
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
