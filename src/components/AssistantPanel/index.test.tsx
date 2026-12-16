import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "./index";
import { AssistantPanel } from "./index";
import { product } from "../test-fixtures";

describe("AssistantPanel", () => {
  it("renders messages, suggestions, and handles assistant actions", async () => {
    const onAddToCart = vi.fn();
    const onClose = vi.fn();
    const onPrompt = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    const chatMessages: ChatMessage[] = [{
      role: "assistant",
      content: "Try our **favorite mug**.",
      products: [product],
      citations: [{ title: "Care guide", source: "Meridian" }],
      steps: ["Checked inventory"],
    }];
    const user = userEvent.setup();
    render(
      <AssistantPanel
        chatEndRef={createRef<HTMLDivElement>()}
        chatError=""
        chatInput=""
        chatInputRef={createRef<HTMLTextAreaElement>()}
        chatLoading={false}
        chatMessages={chatMessages}
        chatInputOnChange={vi.fn()}
        onAddToCart={onAddToCart}
        onClose={onClose}
        onKeyDown={vi.fn()}
        onPrompt={onPrompt}
        onSubmit={onSubmit}
        suggestions={["What is popular?"]}
      />,
    );

    expect(screen.getByRole("dialog", { name: /Meridian helper/i })).toBeInTheDocument();
    expect(screen.getByText("favorite mug")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "What is popular?" }));
    await user.click(screen.getByRole("button", { name: "Add Slow Morning Mug to bag" }));
    expect(onPrompt).toHaveBeenCalledWith("What is popular?");
    expect(onAddToCart).toHaveBeenCalledWith(product);
  });

  it("shows loading and errors, and closes when the overlay is clicked", () => {
    const onClose = vi.fn();
    const { container } = render(
      <AssistantPanel
        chatEndRef={createRef<HTMLDivElement>()}
        chatError="Could not respond"
        chatInput=""
        chatInputRef={createRef<HTMLTextAreaElement>()}
        chatLoading={true}
        chatMessages={[{ role: "user", content: "Hello" }]}
        chatInputOnChange={vi.fn()}
        onAddToCart={vi.fn()}
        onClose={onClose}
        onKeyDown={vi.fn()}
        onPrompt={vi.fn()}
        onSubmit={vi.fn()}
        suggestions={[]}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Could not respond");
    fireEvent.mouseDown(container.firstElementChild!);
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });
});
