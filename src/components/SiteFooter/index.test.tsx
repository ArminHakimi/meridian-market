import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./index";

describe("SiteFooter", () => {
  it("renders account and staff navigation", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("navigation", { name: /Customer and staff links/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Staff review" })).toHaveAttribute("href", "/staff/returns");
  });
});
