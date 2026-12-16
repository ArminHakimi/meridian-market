import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroSection } from "./index";

describe("HeroSection", () => {
  it("renders the editorial hero and shop link", () => {
    render(<HeroSection />);
    expect(screen.getByRole("heading", { name: /Good things, better days/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Find your something/i })).toHaveAttribute("href", "#shop");
  });
});
