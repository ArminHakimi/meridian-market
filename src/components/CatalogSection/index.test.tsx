import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CatalogSection } from "./index";
import { product, secondProduct } from "../test-fixtures";

describe("CatalogSection", () => {
  it("supports search, category selection, and add-to-cart", async () => {
    const onSearchChange = vi.fn();
    const onSelectCategory = vi.fn();
    const onAddToCart = vi.fn();
    const user = userEvent.setup();
    render(
      <CatalogSection
        activeCategory="All"
        catalogNotice=""
        categories={["All", "Home", "Outdoors"]}
        filteredProducts={[product]}
        onAddToCart={onAddToCart}
        onResetFilters={vi.fn()}
        onSearchChange={onSearchChange}
        onSelectCategory={onSelectCategory}
        products={[product, secondProduct]}
        search=""
      />,
    );

    await user.type(screen.getByPlaceholderText(/Search the little things/i), "mug");
    await user.click(screen.getByRole("button", { name: "Outdoors" }));
    await user.click(screen.getByRole("button", { name: "Add Slow Morning Mug to bag" }));
    expect(onSearchChange).toHaveBeenCalled();
    expect(onSelectCategory).toHaveBeenCalledWith("Outdoors");
    expect(onAddToCart).toHaveBeenCalledWith(product);
  });

  it("renders an empty state and reset action", async () => {
    const onResetFilters = vi.fn();
    const user = userEvent.setup();
    render(
      <CatalogSection
        activeCategory="All"
        catalogNotice="No matches"
        categories={["All"]}
        filteredProducts={[]}
        onAddToCart={vi.fn()}
        onResetFilters={onResetFilters}
        onSearchChange={vi.fn()}
        onSelectCategory={vi.fn()}
        products={[product]}
        search="missing"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("No matches");
    await user.click(screen.getByRole("button", { name: /See all finds/i }));
    expect(onResetFilters).toHaveBeenCalledOnce();
  });
});
