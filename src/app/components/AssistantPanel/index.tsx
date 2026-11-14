import { type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { formatAnswer, Icon } from "../shared";
import type { Product } from "@/lib/store";
import { ProductPhoto } from "../ProductPhoto";
import styles from "./assistant-panel.module.scss";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  products?: Product[];
  citations?: { title: string; source: string }[];
  steps?: string[];
};

export function AssistantPanel({
  assistantMode,
  chatEndRef,
  chatError,
  chatInput,
  chatInputRef,
  chatLoading,
  chatMessages,
  chatInputOnChange,
  onAddToCart,
  onClose,
  onKeyDown,
  onPrompt,
  onSubmit,
  storeStatus,
  suggestions,
}: {
  assistantMode: "demo" | "openrouter";
  chatEndRef: RefObject<HTMLDivElement | null>;
  chatError: string;
  chatInput: string;
  chatInputRef: RefObject<HTMLTextAreaElement | null>;
  chatLoading: boolean;
  chatMessages: ChatMessage[];
  chatInputOnChange: (value: string) => void;
  onAddToCart: (product: Product) => void;
  onClose: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onPrompt: (prompt: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  storeStatus: "demo" | "supabase";
  suggestions: string[];
}) {
  const modeClass = assistantMode === "openrouter" ? "modeOpenrouter" : storeStatus === "supabase" ? "modeSupabase" : "modeDemo";

  return (
    <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`${styles.sideDrawer} ${styles.assistantDrawer}`} role="dialog" aria-modal="true" aria-labelledby="assistant-title" id="assistant-chat">
        <div className={styles.assistantPanel}>
          <div className={styles.assistantHeader}>
            <div className={styles.assistantAvatar}><Icon name="sparkle" size={19} /></div>
            <div className={styles.assistantTitle}>
              <strong id="assistant-title">Meridian helper</strong>
              <span><i /> Here for the little things</span>
            </div>
            <span className={`${styles.modeBadge} ${styles[modeClass]}`}>
              {assistantMode === "openrouter" ? "OPENROUTER" : "DEMO ASSISTANT"}
            </span>
            <button className={`${styles.iconButton} ${styles.assistantClose}`} type="button" onClick={onClose} aria-label="Close assistant"><Icon name="close" /></button>
          </div>
          <div className={styles.assistantMessages} aria-live="polite">
            {chatMessages.map((message, index) => (
              <div className={message.role === "user" ? styles.chatRowUser : styles.chatRow} key={`${message.role}-${index}`}>
                {message.role === "assistant" ? <div className={styles.chatAvatar}><Icon name="sparkle" size={15} /></div> : null}
                <div className={styles.chatBody}>
                  <div className={styles.chatBubble}>{formatAnswer(message.content)}</div>
                  {message.products?.length ? (
                    <div className={styles.chatProductList}>
                      {message.products.map((product) => (
                        <div className={styles.chatProduct} key={product.id}>
                          <div className={`${styles.chatProductArt} ${styles[`art${product.accent.charAt(0).toUpperCase()}${product.accent.slice(1)}`]}`}>
                            <ProductPhoto product={product} className={styles.chatProductPhoto} sizes="34px" />
                          </div>
                          <div className={styles.chatProductInfo}>
                            <strong>{product.name}</strong>
                            <span>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(product.price)} · {product.category}</span>
                          </div>
                          <button aria-label={`Add ${product.name} to bag`} onClick={() => onAddToCart(product)}><Icon name="plus" size={16} /></button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {message.citations?.length ? (
                    <div className={styles.citationList}>
                      <span>FROM THE MERIDIAN GUIDE</span>
                      {message.citations.map((citation) => (
                        <span className={styles.citation} key={`${citation.source}-${citation.title}`}>↳ {citation.title} · {citation.source}</span>
                      ))}
                    </div>
                  ) : null}
                  {message.steps?.length ? (
                    <details className={styles.runDetails}>
                      <summary><Icon name="check" size={13} /> What I checked</summary>
                      <ol>{message.steps.map((step, stepIndex) => <li key={`${step}-${stepIndex}`}>{step}</li>)}</ol>
                    </details>
                  ) : null}
                </div>
              </div>
            ))}
            {chatLoading ? (
              <div className={styles.chatRow}>
                <div className={styles.chatAvatar}><Icon name="sparkle" size={15} /></div>
                <div className={`${styles.chatBubble} ${styles.typing}`}><i /><i /><i /></div>
              </div>
            ) : null}
            <div ref={chatEndRef} />
          </div>
          {chatMessages.length === 1 ? (
            <div className={styles.promptSuggestions}>
              {suggestions.map((suggestion) => (
                <button key={suggestion} onClick={() => onPrompt(suggestion)}>{suggestion}<Icon name="arrow" size={14} /></button>
              ))}
            </div>
          ) : null}
          {chatError ? <p className={styles.inlineError} role="alert">{chatError}</p> : null}
          <form className={styles.chatComposer} onSubmit={onSubmit}>
            <textarea
              ref={chatInputRef}
              aria-label="Message Meridian"
              placeholder="Ask us anything..."
              value={chatInput}
              rows={1}
              onChange={(event) => chatInputOnChange(event.target.value)}
              onKeyDown={onKeyDown}
              disabled={chatLoading}
            />
            <button type="submit" className={styles.sendButton} aria-label="Send message" disabled={chatLoading || !chatInput.trim()}>
              <Icon name="send" size={17} />
            </button>
          </form>
          <p className={styles.assistantFootnote}><Icon name="sparkle" size={12} /> A little AI, a lot of care. Always double-check before you buy.</p>
        </div>
      </section>
    </div>
  );
}
