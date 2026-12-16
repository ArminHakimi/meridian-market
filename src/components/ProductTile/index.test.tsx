import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductTile } from "./index";
import { product } from "../test-fixtures";

describe("ProductTile", () => {
  it("shows product details and adds the product", async () => {
    const onAdd = vi.fn();
    const user = userEvent.setup();
    render(<ProductTile product={product} onAdd={onAdd} />);
    expect(screen.getByRole("heading", { name: "Slow Morning Mug" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add Slow Morning Mug to bag" }));
    expect(onAdd).toHaveBeenCalledWith(product);
  });

  it("supports compact mode", () => {
    render(<ProductTile product={product} onAdd={vi.fn()} compact />);
    expect(screen.queryByText("A mug for unhurried mornings.")).not.toBeInTheDocument();
  });
});
