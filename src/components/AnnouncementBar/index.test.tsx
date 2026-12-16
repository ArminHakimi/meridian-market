import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnnouncementBar } from "./index";

describe("AnnouncementBar", () => {
  it("renders the shipping announcement", () => {
    render(<AnnouncementBar />);
    expect(screen.getByText(/Small joys, thoughtfully chosen/)).toBeInTheDocument();
  });
});
