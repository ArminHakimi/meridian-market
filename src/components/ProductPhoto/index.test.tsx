import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductPhoto } from "./index";
import { product } from "../test-fixtures";

describe("ProductPhoto", () => {
  it("renders a photo for a known product", () => {
    const { container } = render(<ProductPhoto product={product} className="photo" sizes="100px" />);
    expect(container.querySelector("[data-next-image-src]")).toBeInTheDocument();
  });

  it("renders emoji fallback for an unknown product", () => {
    render(<ProductPhoto product={{ id: "other", emoji: "✨" }} className="photo" sizes="100px" />);
    expect(screen.getByText("✨")).toBeInTheDocument();
  });
});
