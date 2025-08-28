import React, { useEffect, useRef, useState } from "react";
import { sendChat, resetSession } from "./api";
import type { Message } from "./types";

function newSessionId() {
  return Math.random().toString(36).slice(2, 10);
}

function readLocal(sessionId: string): Message[] {
  const key = `chat:${sessionId}`;
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function writeLocal(sessionId: string, messages: Message[]) {
  const key = `chat:${sessionId}`;
  localStorage.setItem(key, JSON.stringify(messages));
}

export default function App() {
  const [sessionId, setSessionId] = useState<string>(() => newSessionId());
  const [messages, setMessages] = useState<Message[]>(() =>
    readLocal(sessionId)
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // generation params
  const [temperature, setTemperature] = useState(0.7);
  const [maxNewTokens, setMaxNewTokens] = useState(256);
  const [topP, setTopP] = useState(0.9);

  const chatRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    writeLocal(sessionId, messages);
  }, [sessionId, messages]);

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  function handleNewChat() {
    setSessionId(newSessionId());
    setMessages([]);
    setInput("");
  }

  async function handleReset() {
    await resetSession(sessionId);
    setMessages([]);
  }

  async function handleSend() {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await sendChat(sessionId, userMsg.content, {
        temperature,
        max_new_tokens: maxNewTokens,
        top_p: topP,
      });
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "⚠️ Fout: " + (e?.message || e) },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleExport() {
    const data = JSON.stringify(messages, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chat-${sessionId}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function handleImport() {
    fileInputRef.current?.click();
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok =
        Array.isArray(parsed) &&
        parsed.every(
          (p: any) =>
            p && typeof p.role === "string" && typeof p.content === "string"
        );
      if (!ok) throw new Error("Ongeldig formaat");

      const imported = parsed as Message[];
      setMessages(imported);
      writeLocal(sessionId, imported);
    } catch (err: any) {
      alert("Ongeldig JSON exportbestand: " + (err?.message || err));
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="title">Ertuğrul GPT</div>
        <div className="actions">
          <div className="kv">
            <label>Temp</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="1.5"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
            />
          </div>
          <div className="kv">
            <label>MaxTok</label>
            <input
              type="number"
              min="16"
              max="1024"
              value={maxNewTokens}
              onChange={(e) =>
                setMaxNewTokens(parseInt(e.target.value || "0", 10))
              }
            />
          </div>
          <div className="kv">
            <label>TopP</label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              value={topP}
              onChange={(e) => setTopP(parseFloat(e.target.value))}
            />
          </div>
          <button onClick={handleNewChat}>Nieuwe chat</button>
          <button onClick={handleReset}>Reset sessie</button>

          {/* Export / Import */}
          <button onClick={handleExport}>Export Chat</button>
          <button onClick={handleImport}>Import Chat</button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={onImportFile}
          />
        </div>
      </header>

      <main className="chat" ref={chatRef}>
        {messages.length === 0 && (
          <div className="msg assistant">
            <div className="bubble">
              👋 Welkom! Stel een vraag en ik antwoord vanaf een lokaal model.
            </div>
          </div>
        )}
        {messages.map((m, idx) => (
          <div key={idx} className={`msg ${m.role}`}>
            <div className="bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="msg assistant">
            <div className="bubble typing" aria-label="Assistent typt">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="input">
          <input
            placeholder="Typ je bericht en druk op Enter…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
        </div>
        <button onClick={handleSend}>Verstuur</button>
      </footer>
    </div>
  );
}
