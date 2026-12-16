import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatAnswer, Icon } from "./shared";

describe("shared component helpers", () => {
  it("renders icons and formatted answer text", () => {
    const { container, rerender } = render(<Icon name="bag" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    rerender(<>{formatAnswer("A **bold** answer")}</>);
    expect(screen.getByText("bold").tagName).toBe("STRONG");
  });
});
