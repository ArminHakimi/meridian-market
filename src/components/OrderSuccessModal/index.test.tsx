import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OrderSuccessModal } from "./index";

describe("OrderSuccessModal", () => {
  it("renders and closes a successful order", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<OrderSuccessModal onClose={onClose} order={{ orderNumber: "MM-100", status: "Confirmed", total: 72 }} />);
    expect(screen.getByText("MM-100")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Keep exploring/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("returns no dialog without an order", () => {
    const { container } = render(<OrderSuccessModal onClose={vi.fn()} order={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
