"use client";

import { FormEvent, useState } from "react";
import type { MessageRow } from "@/lib/database.types";

type Status = {
  kind: "success" | "error";
  text: string;
} | null;

type NotificationResult = {
  sent: number;
  failed: number;
  removed: number;
  total: number;
  error?: string;
};

export function AdminClient() {
  const [password, setPassword] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [title, setTitle] = useState("PWA Test App");
  const [body, setBody] = useState("This is a test notification.");
  const [status, setStatus] = useState<Status>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSendingNotification, setIsSendingNotification] = useState(false);

  async function loadMessages(adminPassword: string) {
    setIsLoadingMessages(true);
    setStatus(null);

    try {
      const response = await fetch("/api/messages", {
        headers: {
          "x-admin-password": adminPassword,
        },
      });

      const result = (await response.json()) as { messages?: MessageRow[]; error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not load messages.");
      }

      setMessages(result.messages ?? []);
      return true;
    } catch (error) {
      setStatus({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not load messages.",
      });
      return false;
    } finally {
      setIsLoadingMessages(false);
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedPassword = password.trim();

    if (!trimmedPassword) {
      setStatus({ kind: "error", text: "Enter the admin password." });
      return;
    }

    // The server validates ADMIN_PASSWORD while loading messages.
    const ok = await loadMessages(trimmedPassword);

    if (ok) {
      setPassword(trimmedPassword);
      setIsAuthorized(true);
      setStatus({ kind: "success", text: "Admin unlocked." });
    }
  }

  async function sendNotification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSendingNotification(true);
    setStatus(null);

    try {
      const response = await fetch("/api/send-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          title,
          body,
        }),
      });

      const result = (await response.json()) as NotificationResult;

      if (!response.ok) {
        throw new Error(result.error ?? "Could not send notification.");
      }

      setStatus({
        kind: "success",
        text: `Notification complete: ${result.sent}/${result.total} sent, ${result.failed} failed, ${result.removed} removed.`,
      });
    } catch (error) {
      setStatus({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not send notification.",
      });
    } finally {
      setIsSendingNotification(false);
    }
  }

  return (
    <main className="page">
      <h1 className="title">Admin</h1>

      {!isAuthorized ? (
        <form className="panel" onSubmit={submitPassword}>
          <label className="stack">
            <span className="section-title">Admin password</span>
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              type="password"
              value={password}
            />
          </label>

          <button disabled={isLoadingMessages} type="submit">
            {isLoadingMessages ? "Checking..." : "Unlock Admin"}
          </button>

          {status ? <p className={`status ${status.kind}`}>{status.text}</p> : null}
        </form>
      ) : (
        <div className="stack">
          {status ? <p className={`status ${status.kind}`}>{status.text}</p> : null}

          <section className="panel" aria-label="Submitted messages">
            <div className="row">
              <h2 className="section-title">Submitted messages</h2>
              <button disabled={isLoadingMessages} onClick={() => loadMessages(password)} type="button">
                {isLoadingMessages ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {messages.length ? (
              <ul className="message-list">
                {messages.map((message) => (
                  <li className="message-item" key={message.id}>
                    <p className="message-text">{message.text}</p>
                    <time className="message-date" dateTime={message.created_at}>
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(message.created_at))}
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="helper">No messages yet.</p>
            )}
          </section>

          <form className="panel" onSubmit={sendNotification}>
            <h2 className="section-title">Send notification</h2>

            <label className="stack">
              <span>Title</span>
              <input
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Notification title"
                value={title}
              />
            </label>

            <label className="stack">
              <span>Body</span>
              <input
                onChange={(event) => setBody(event.target.value)}
                placeholder="Notification body"
                value={body}
              />
            </label>

            <button disabled={isSendingNotification} type="submit">
              {isSendingNotification ? "Sending..." : "Send Notification"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
