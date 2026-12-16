import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StorefrontHeader } from "./index";

describe("StorefrontHeader", () => {
  it("handles storefront actions", async () => {
    const onFocusSearch = vi.fn();
    const onOpenAssistant = vi.fn();
    const onOpenCart = vi.fn();
    const onSelectCategory = vi.fn();
    const user = userEvent.setup();
    render(<StorefrontHeader cartCount={3} onFocusSearch={onFocusSearch} onOpenAssistant={onOpenAssistant} onOpenCart={onOpenCart} onSelectCategory={onSelectCategory} />);

    await user.click(screen.getByRole("button", { name: "Search products" }));
    await user.click(screen.getByRole("link", { name: "Outdoors" }));
    await user.click(screen.getByRole("button", { name: "Ask Meridian" }));
    await user.click(screen.getByRole("button", { name: "Shopping bag, 3 items" }));
    expect(onFocusSearch).toHaveBeenCalledOnce();
    expect(onSelectCategory).toHaveBeenCalledWith("Outdoors");
    expect(onOpenAssistant).toHaveBeenCalledOnce();
    expect(onOpenCart).toHaveBeenCalledOnce();
  });
});
