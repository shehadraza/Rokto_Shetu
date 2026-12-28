
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  X,
  Send,
  MessageCircle,
  HeartPulse,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";
import "./chatbot-widget.css";

type ChatMessage = {
  role: "user" | "model";
  text: string;
};

type ChatResponse = {
  success: boolean;
  reply?: string;
  message?: string;
  disclaimer?: string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const QUICK_QUESTIONS = [
  {
    title: "Donor eligibility",
    question: "Who can donate blood?",
  },
  {
    title: "Before donation",
    question: "How should I prepare before donating blood?",
  },
  {
    title: "Aftercare",
    question: "What should I do after donating blood?",
  },
  {
    title: "Donation process",
    question: "What happens during a blood donation?",
  },
];

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastFailedMessage, setLastFailedMessage] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestLockRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isOpen, scrollToBottom]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);

    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  async function sendMessage(
    event?: FormEvent<HTMLFormElement>,
    question?: string,
    retry = false,
  ) {
    event?.preventDefault();

    const userMessage = (
      retry ? lastFailedMessage : question ?? message
    ).trim();

    if (!userMessage || requestLockRef.current) return;

    const previousMessages = retry
      ? messages.slice(0, -1).slice(-12)
      : messages.slice(-12);

    requestLockRef.current = true;

    if (!retry) {
      setMessages((current) => [
        ...current,
        { role: "user", text: userMessage },
      ]);
    }

    setMessage("");
    setError("");
    setLastFailedMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chatbot`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          history: previousMessages,
        }),
      });

      const result = (await response.json()) as ChatResponse;

      if (!response.ok || !result.success || !result.reply?.trim()) {
        throw new Error(
          result.message || "Unable to get a response. Please try again.",
        );
      }

      setMessages((current) => [
        ...current,
        { role: "model", text: result.reply!.trim() },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setLastFailedMessage(userMessage);
    } finally {
      requestLockRef.current = false;
      setIsLoading(false);
    }
  }

  function clearConversation() {
    if (requestLockRef.current) return;

    setMessages([]);
    setMessage("");
    setError("");
    setLastFailedMessage("");
    inputRef.current?.focus();
  }

  function handleInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (message.trim() && !isLoading) {
        void sendMessage();
      }
    }
  }

  return (
    <div className="rs-chatbot">
      {isOpen && (
        <section
          className="rs-chat-window"
          aria-label="ROKTO-SETU blood donation assistant"
          aria-modal="false"
          role="dialog"
        >
          <header className="rs-chat-header">
            <div className="rs-chat-brand">
              <div className="rs-chat-avatar">
                <HeartPulse size={22} strokeWidth={1.8} />
                <span />
              </div>

              <div className="rs-chat-brand-copy">
                <h2>ROKTO-SETU</h2>
                <p>
                  <Sparkles size={11} />
                  AI Blood Donation Assistant
                </p>
              </div>
            </div>

            <div className="rs-chat-header-actions">
              <button
                type="button"
                className="rs-chat-icon-button"
                onClick={clearConversation}
                disabled={isLoading}
                aria-label="Start a new conversation"
                title="New conversation"
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                className="rs-chat-icon-button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chatbot"
                title="Close assistant"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div
            className="rs-chat-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Conversation"
          >
            {messages.length === 0 && (
              <div className="rs-chat-welcome">
                <div className="rs-chat-welcome-eyebrow">
                  <span />
                  HERE TO HELP
                </div>

                <div className="rs-chat-welcome-icon">
                  <HeartPulse size={27} strokeWidth={1.6} />
                </div>

                <h3>
                  Every question
                  <br />
                  can make a difference.
                </h3>

                <p>
                  Get clear, helpful information about blood donation.
                  Ask in English or Bangla.
                </p>

                <div className="rs-chat-trust-note">
                  <ShieldCheck size={15} />
                  <span>Educational guidance, with your safety in mind.</span>
                </div>

                <div className="rs-chat-quick-heading">
                  <span>EXPLORE A TOPIC</span>
                  <span>04 TOPICS</span>
                </div>

                <div className="rs-chat-quick-questions">
                  {QUICK_QUESTIONS.map((item, index) => (
                    <button
                      type="button"
                      key={item.title}
                      disabled={isLoading}
                      onClick={() =>
                        void sendMessage(undefined, item.question)
                      }
                    >
                      <span className="rs-chat-question-index">
                        0{index + 1}
                      </span>

                      <span className="rs-chat-question-copy">
                        <strong>{item.title}</strong>
                        <small>{item.question}</small>
                      </span>

                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                className={`rs-chat-message ${
                  item.role === "user" ? "rs-chat-user" : "rs-chat-bot"
                }`}
                key={`${index}-${item.role}`}
              >
                {item.role === "model" && (
                  <div className="rs-chat-message-avatar">
                    <Bot size={16} />
                  </div>
                )}

                <div className="rs-chat-message-content">
                  {item.role === "model" ? (
                    <ReactMarkdown
                      components={{
                        a: ({ children }) => (
                          <span>{children}</span>
                        ),
                      }}
                    >
                      {item.text}
                    </ReactMarkdown>
                  ) : (
                    item.text
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="rs-chat-message rs-chat-bot">
                <div className="rs-chat-message-avatar">
                  <Bot size={16} />
                </div>

                <div className="rs-chat-typing">
                  <span className="rs-chat-typing-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  Preparing your answer...
                </div>
              </div>
            )}

            {error && (
              <div className="rs-chat-error" role="alert">
                <AlertCircle size={17} />

                <div>
                  <p>{error}</p>

                  {lastFailedMessage && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(undefined, undefined, true)}
                    >
                      Try again
                      <RotateCcw size={13} />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            className="rs-chat-form"
            onSubmit={(event) => void sendMessage(event)}
          >
            <div className="rs-chat-input-wrap">
              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask about blood donation..."
                maxLength={2000}
                disabled={isLoading}
                aria-label="Ask a blood donation question"
                autoComplete="off"
              />

              <span className="rs-chat-input-hint">
                {message.length}/2000
              </span>
            </div>

            <button
              type="submit"
              disabled={!message.trim() || isLoading}
              aria-label="Send message"
              title="Send message"
            >
              {isLoading ? (
                <LoaderCircle size={19} />
              ) : (
                <Send size={18} />
              )}
            </button>
          </form>

          <footer className="rs-chat-disclaimer">
            <ShieldCheck size={13} />
            <span>
              For personal medical advice, please consult a qualified
              healthcare professional.
            </span>
          </footer>
        </section>
      )}

      <button
        type="button"
        className={`rs-chat-launcher ${
          isOpen ? "rs-chat-launcher-active" : ""
        }`}
        onClick={() => setIsOpen((current) => !current)}
        aria-label={
          isOpen ? "Close chatbot" : "Open blood donation assistant"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <>
            <MessageCircle size={22} />
            <span>Ask ROKTO-SETU</span>
          </>
        )}
      </button>
    </div>
  );
}
