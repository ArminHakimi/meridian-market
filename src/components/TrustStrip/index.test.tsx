import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrustStrip } from "./index";

describe("TrustStrip", () => {
  it("renders its trust messages", () => {
    render(<TrustStrip />);
    expect(screen.getByText(/Thoughtful by design/i)).toBeInTheDocument();
    expect(screen.getByText(/Free shipping over \$75/i)).toBeInTheDocument();
  });
});
