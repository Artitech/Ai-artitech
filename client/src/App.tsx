import { FormEvent, useMemo, useState } from "react";

type Role = "user" | "assistant";

type Message = {
  id: number;
  role: Role;
  content: string;
};

type ChatSummary = {
  id: number;
  title: string;
};

const starterMessage: Message = {
  id: 1,
  role: "assistant",
  content: "Welcome to Artitech. Bring me a problem, a subject, or a goal — we’ll turn it into a clear next step.",
};

function App() {
  const [messages, setMessages] = useState<Message[]>([starterMessage]);
  const [chatSummaries, setChatSummaries] = useState<ChatSummary[]>([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isSending, setSending] = useState(false);
  const [error, setError] = useState("");

  const filteredChats = useMemo(
    () =>
      chatSummaries.filter((chat) =>
        chat.title.toLowerCase().includes(search.toLowerCase()),
      ),
    [chatSummaries, search],
  );

  async function startNewChat() {
    setMessages([]);
    setInput("");
    setError("");
    setChatSummaries([]);
    try {
      await fetch("/chat/reset", { method: "POST" });
    } catch {
      setError("The new chat view is ready, but the server session could not be reset.");
    }
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const message = input.trim();
    if (!message || isSending) return;

    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", content: message },
    ]);
    setInput("");
    setSending(true);
    setError("");

    try {
      const response = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Artitech could not answer right now.");
      }
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: data.reply || "Artitech returned an empty response.",
        },
      ]);
      setChatSummaries((current) =>
        current.length === 0
          ? [{ id: Date.now(), title: message.slice(0, 40) }]
          : current,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to connect to Artitech.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="neural-field" aria-hidden="true">
        <span className="neural-node node-one" />
        <span className="neural-node node-two" />
        <span className="neural-node node-three" />
      </div>

      {isSidebarOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${isSidebarOpen ? "is-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark">A</div>
          <div>
            <strong>ARTITECH</strong>
            <span>INTELLIGENCE WORKSPACE</span>
          </div>
          <button
            className="icon-button sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <button className="new-chat-button" onClick={startNewChat}>
          <span>＋</span>
          New conversation
        </button>

        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
          />
        </label>

        <div className="sidebar-section-label">Recent signals</div>
        <nav className="chat-list" aria-label="Recent conversations">
          {filteredChats.length > 0 ? (
            filteredChats.map((chat) => (
              <button className="chat-list-item" key={chat.id}>
                <span className="chat-pulse" />
                <span>{chat.title}</span>
              </button>
            ))
          ) : (
            <p className="empty-sidebar">Your next conversation will appear here.</p>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="status-dot" />
          <span>Prototype channel online</span>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="mobile-brand">
            <div className="brand-mark">A</div>
            <strong>ARTITECH</strong>
          </div>
          <div className="topbar-context">
            <span className="eyebrow">GENERAL INTELLIGENCE</span>
            <span className="context-title">New conversation</span>
          </div>
          <div className="topbar-status">
            <span className="status-dot" />
            <span>Ready</span>
          </div>
        </header>

        <section className="conversation" aria-live="polite">
          <div className="conversation-inner">
            {messages.length === 0 ? (
              <div className="empty-conversation">
                <div className="empty-orbit">A</div>
                <span className="eyebrow">NEW SIGNAL</span>
                <h1>What are we solving today?</h1>
                <p>Ask clearly. Think deeply. Leave with momentum.</p>
              </div>
            ) : (
              messages.map((message) => (
                <article className={`message-row ${message.role}`} key={message.id}>
                  <div className="message-avatar">
                    {message.role === "assistant" ? "A" : "YOU"}
                  </div>
                  <div className="message-content">
                    <div className="message-meta">
                      <span>{message.role === "assistant" ? "ARTITECH" : "YOU"}</span>
                      {message.role === "assistant" && <span className="message-line" />}
                    </div>
                    <p>{message.content}</p>
                  </div>
                </article>
              ))
            )}
            {isSending && (
              <article className="message-row assistant">
                <div className="message-avatar">A</div>
                <div className="message-content">
                  <div className="message-meta">
                    <span>ARTITECH</span>
                    <span className="message-line" />
                  </div>
                  <div className="thinking-indicator" aria-label="Artitech is thinking">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </article>
            )}
          </div>
        </section>

        <section className="composer-wrap">
          {error && (
            <div className="inline-error" role="alert">
              {error}
            </div>
          )}
          <form className="composer" onSubmit={sendMessage}>
            <div className="composer-glow" aria-hidden="true" />
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Describe what you want to understand, plan, or solve..."
              aria-label="Message Artitech"
              rows={1}
              disabled={isSending}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
            />
            <button
              className="send-button"
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
            >
              <span>↑</span>
            </button>
          </form>
          <p className="composer-hint">
            <span>SHIFT + ENTER</span> for a new line <i /> Artitech can make mistakes — verify important information.
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;