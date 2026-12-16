import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AssistantPromo } from "./index";

describe("AssistantPromo", () => {
  it("renders and opens the assistant", async () => {
    const onOpenAssistant = vi.fn();
    const user = userEvent.setup();
    render(<AssistantPromo onOpenAssistant={onOpenAssistant} />);
    expect(screen.getByRole("heading", { name: /Ask Meridian/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Say hello/i }));
    expect(onOpenAssistant).toHaveBeenCalledOnce();
  });
});
