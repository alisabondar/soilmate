"use client";

import { Send } from "lucide-react";
import { Button, Card, Chip, Input } from "@soilmate/ui";
import { useEffect, useRef, useState } from "react";
import { recordProgress } from "./progress/store";
import { Rosie } from "./Rosie";
import { completeQuestion } from "../../lib/chat/complete";
import { moodForMessage } from "../../lib/chat/mood";
import { answerFromPlan } from "../../lib/chat/plan-answers";
import { CHAT_MESSAGE_MAX_LENGTH } from "../../lib/chat/prompt";
import { suggestionState } from "../../lib/chat/suggestions";
import type { ChatMessage, ClimateContext, GardenPlan, SwapSuggestion } from "../../lib/types";
import "./chat.css";

interface GardenChatProps {
  plan: GardenPlan;
  climate: ClimateContext | null;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  onApplySwap: (plantId: string, plantName: string) => void;
}

interface ChatApiResponse {
  reply?: string;
  error?: string;
  unavailable?: boolean;
  rateLimited?: boolean;
  suggestions?: unknown;
}

const EXAMPLE_QUESTIONS = [
  "When should I plant the first crop?",
  "What can I grow here that needs less water?",
  "Which plant would do better in the shadier area?",
];

function newMessageId() {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Follow-up questions about the plan. Plan-specific "when / spacing / how many"
 * questions are answered locally; everything else goes to /api/garden-chat.
 */
export default function GardenChat({ plan, climate, messages, onMessagesChange, onApplySwap }: GardenChatProps) {
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length, pending]);

  async function ask(question: string) {
    const text = question.trim().slice(0, CHAT_MESSAGE_MAX_LENGTH);
    if (!text || pending) {
      return;
    }
    const userMessage: ChatMessage = { id: newMessageId(), role: "user", text };
    // XP only for questions that got a real answer, not for "unavailable" notices.
    const award = () => recordProgress({ kind: "chat-question", key: `chat:${userMessage.id}` });
    const withQuestion = [...messages, userMessage];
    onMessagesChange(withQuestion);
    setDraft("");

    const local = answerFromPlan(text, plan);
    if (local) {
      onMessagesChange([
        ...withQuestion,
        { id: newMessageId(), role: "assistant", text: local.text, source: "plan", suggestions: [] },
      ]);
      award();
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/garden-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          climate,
          messages: withQuestion.map(({ role, text: messageText }) => ({ role, text: messageText })),
        }),
      });
      const data: ChatApiResponse = await response.json().catch(() => ({}));
      const answered = response.ok && Boolean(data.reply) && !data.unavailable && !data.rateLimited;
      onMessagesChange([
        ...withQuestion,
        {
          id: newMessageId(),
          role: "assistant",
          text: data.reply || data.error || "Something went wrong. Please try again.",
          source: answered ? "ai" : "notice",
          // 404: the helper is switched off on this server, so Rosie is asleep rather than sad.
          ...(response.status === 404 ? { mood: "sleepy" as const } : {}),
          suggestions: Array.isArray(data.suggestions) ? (data.suggestions as SwapSuggestion[]) : [],
        },
      ]);
      if (answered) award();
    } catch {
      onMessagesChange([
        ...withQuestion,
        {
          id: newMessageId(),
          role: "assistant",
          text: "The garden helper could not be reached. Please check your connection and try again.",
          source: "notice",
          suggestions: [],
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  function applySuggestion(messageId: string, suggestion: SwapSuggestion) {
    onApplySwap(suggestion.plantId, suggestion.replacement);
    onMessagesChange(
      messages.map((message) =>
        message.id === messageId
          ? {
              ...message,
              suggestions: (message.suggestions || []).map((item) =>
                item.plantId === suggestion.plantId ? { ...item, applied: true } : item,
              ),
            }
          : message,
      ),
    );
  }

  const plantNames = [...new Set(plan.layout.plants.map((plant) => plant.name))];
  // Tab (or → at the end) accepts the grey completion, like a code editor.
  const completion = pending ? null : completeQuestion(draft, plantNames);
  const completionTail = completion ? completion.slice(draft.length).slice(0, CHAT_MESSAGE_MAX_LENGTH - draft.length) : "";

  return (
    <Card variant="sheet" asChild className="garden-chat-section no-print">
      <section aria-labelledby="garden-chat-title">
        <header className="garden-chat-heading">
          <h2 id="garden-chat-title">Ask about my garden</h2>
          <p>Timing, spacing, or quantities, answered from your plan.</p>
        </header>

        {/* Focusable, so the keyboard can scroll it when nothing inside can be pressed. */}
        <div className="garden-chat-log" ref={listRef} tabIndex={messages.length ? 0 : undefined} role="log" aria-live="polite" aria-label="Garden chat messages">
          {messages.length ? (
            messages.map((message) => (
              <div className={`garden-chat-message is-${message.role}`} key={message.id}>
                {message.role === "assistant" ? (
                  <>
                    <Rosie className="garden-chat-avatar" mood={moodForMessage({ source: message.source ?? "notice", mood: message.mood })} />
                    <span className="garden-chat-source">
                      {message.source === "plan" ? "From your plan" : message.source === "ai" ? "Rosie" : "Notice"}
                    </span>
                  </>
                ) : null}
                <p>{message.text}</p>
                {message.suggestions?.length ? (
                  <div className="garden-chat-chips">
                    {message.suggestions.map((suggestion) => {
                      const state = suggestionState(plan, suggestion);
                      return (
                        <Chip
                          key={`${message.id}-${suggestion.plantId}`}
                          disabled={state !== "open"}
                          onClick={() => applySuggestion(message.id, suggestion)}
                          title={suggestion.reason}
                        >
                          {state === "used"
                            ? `Swapped ${suggestion.from} → ${suggestion.replacement}`
                            : `Swap ${suggestion.from} → ${suggestion.replacement}`}
                        </Chip>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ))
          ) : (
            <div className="garden-chat-empty">
              <Rosie mood="hello" size={64} />
              <div>
                <p>Try asking:</p>
                <div className="garden-chat-chips">
                  {EXAMPLE_QUESTIONS.map((example) => (
                    <Chip key={example} onClick={() => ask(example)}>{example}</Chip>
                  ))}
                </div>
              </div>
            </div>
          )}
          {pending ? (
            <p className="garden-chat-pending">
              <Rosie mood="thinking" />
              Thinking…
            </p>
          ) : null}
        </div>

        <form
          className="garden-chat-form"
          onSubmit={(event) => {
            event.preventDefault();
            ask(draft);
          }}
        >
          <label htmlFor="garden-chat-input" className="visually-hidden">
            Ask a question about your garden
          </label>
          <span className="garden-chat-input-wrap">
            <Input
              id="garden-chat-input"
              type="text"
              value={draft}
              maxLength={CHAT_MESSAGE_MAX_LENGTH}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                const atEnd = event.currentTarget.selectionStart === draft.length;
                if (completionTail && (event.key === "Tab" || (event.key === "ArrowRight" && atEnd)) && !event.shiftKey) {
                  event.preventDefault();
                  setDraft(draft + completionTail);
                }
              }}
              placeholder="e.g. How far apart should I plant the basil?"
              aria-describedby={completionTail ? "garden-chat-completion" : undefined}
              autoComplete="off"
              disabled={pending}
            />
            {completionTail ? (
              <span className="garden-chat-ghost" aria-hidden="true">
                <span><span className="garden-chat-ghost-typed">{draft}</span>{completionTail}</span>
                <kbd>Tab</kbd>
              </span>
            ) : null}
            <span id="garden-chat-completion" className="visually-hidden">
              {completionTail ? `Press Tab to complete: ${draft}${completionTail}` : ""}
            </span>
          </span>
          <span className="garden-chat-count" aria-hidden="true">
            {draft.length}/{CHAT_MESSAGE_MAX_LENGTH}
          </span>
          <Button tone="gold" type="submit" disabled={pending || !draft.trim()}>
            <Send size={16} aria-hidden="true" />
            Ask
          </Button>
        </form>
      </section>
    </Card>
  );
}
