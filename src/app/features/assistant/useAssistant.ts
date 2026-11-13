import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { Product } from "@/lib/store";
import type { AssistantMode, ChatMessage } from "./types";
import { greeting, suggestions } from "./constants";

export function useAssistant() {
  const [assistantMode, setAssistantMode] = useState<AssistantMode>("demo");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([greeting]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chatMessages, chatLoading]);

  useEffect(() => {
    if (!assistantOpen) return;
    chatInputRef.current?.focus();

    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setAssistantOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [assistantOpen]);

  async function submitChat(event?: FormEvent<HTMLFormElement>, prompt?: string) {
    event?.preventDefault();
    const content = (prompt ?? chatInput).trim();
    if (!content || chatLoading) return;

    const nextMessages: ChatMessage[] = [...chatMessages, { role: "user", content }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatError("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        }),
      });

      const result = (await response.json()) as {
        reply: string;
        products?: Product[];
        citations?: { title: string; source: string }[];
        steps?: string[];
        mode?: AssistantMode;
        error?: string;
      };

      if (!response.ok) throw new Error(result.error ?? "The assistant could not respond.");
      if (result.mode) setAssistantMode(result.mode);

      setChatMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: result.reply,
          products: result.products,
          citations: result.citations,
          steps: result.steps,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "The assistant could not respond.";
      setChatError(message);
      setChatMessages([
        ...nextMessages,
        { role: "assistant", content: "I hit a snag while looking that up. Please try again in a moment." },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function handleChatKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitChat(undefined);
    }
  }

  return {
    assistantMode,
    setAssistantMode,
    chatMessages,
    setChatMessages,
    chatInput,
    setChatInput,
    chatLoading,
    setChatLoading,
    chatError,
    setChatError,
    assistantOpen,
    setAssistantOpen,
    chatEndRef,
    chatInputRef,
    suggestions,
    greeting,
    submitChat,
    handleChatKeyDown,
  };
}
