"use client";

import { FormEvent, useState } from "react";

type Status = {
  kind: "success" | "error";
  text: string;
} | null;

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }

  return outputArray;
}

export function HomeClient() {
  const [text, setText] = useState("");
  const [messageStatus, setMessageStatus] = useState<Status>(null);
  const [pushStatus, setPushStatus] = useState<Status>(null);
  const [isSending, setIsSending] = useState(false);
  const [isEnablingPush, setIsEnablingPush] = useState(false);

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedText = text.trim();

    if (!trimmedText) {
      setMessageStatus({ kind: "error", text: "Please enter a message first." });
      return;
    }

    setIsSending(true);
    setMessageStatus(null);

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmedText }),
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not save the message.");
      }

      setText("");
      setMessageStatus({ kind: "success", text: "Message saved successfully." });
    } catch (error) {
      setMessageStatus({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not save the message.",
      });
    } finally {
      setIsSending(false);
    }
  }

  async function enableNotifications() {
    setIsEnablingPush(true);
    setPushStatus(null);

    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("NEXT_PUBLIC_VAPID_PUBLIC_KEY is missing.");
      }

      if (!("serviceWorker" in navigator)) {
        throw new Error("This browser does not support service workers.");
      }

      if (!("Notification" in window) || !("PushManager" in window)) {
        throw new Error("This browser does not support Web Push notifications.");
      }

      // 1. Start registering /public/sw.js. It is served from /sw.js in production.
      const registrationPromise = navigator.serviceWorker.register("/sw.js");

      // 2. Ask permission only after the user tapped this button.
      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error("Notification permission was not granted.");
      }

      // 3. Wait for the service worker to be ready before creating the subscription.
      await registrationPromise;
      const registration = await navigator.serviceWorker.ready;

      // 4. Reuse an existing subscription or create a new one with the VAPID public key.
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
        });
      }

      // 5. Save the browser subscription in Supabase through the server route.
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not save the push subscription.");
      }

      setPushStatus({ kind: "success", text: "Notifications enabled on this device." });
    } catch (error) {
      setPushStatus({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not enable notifications.",
      });
    } finally {
      setIsEnablingPush(false);
    }
  }

  return (
    <main className="page">
      <h1 className="title">PWA Test App</h1>

      <section className="panel" aria-label="Send a message">
        <form className="stack" onSubmit={submitMessage}>
          <label className="stack">
            <span className="section-title">Message</span>
            <div className="row">
              <input
                aria-label="Message text"
                autoComplete="off"
                inputMode="text"
                maxLength={500}
                onChange={(event) => setText(event.target.value)}
                placeholder="Type a test message"
                value={text}
              />
              <button disabled={isSending} type="submit">
                {isSending ? "Sending..." : "Send"}
              </button>
            </div>
          </label>

          {messageStatus ? (
            <p className={`status ${messageStatus.kind}`}>{messageStatus.text}</p>
          ) : null}
        </form>

        <div className="stack">
          <button disabled={isEnablingPush} onClick={enableNotifications} type="button">
            {isEnablingPush ? "Enabling..." : "Enable Notifications"}
          </button>

          {pushStatus ? <p className={`status ${pushStatus.kind}`}>{pushStatus.text}</p> : null}

          <p className="helper">
            On iPhone, open this site in Safari, add it to the Home Screen, then launch the
            installed app before enabling notifications.
          </p>
        </div>
      </section>
    </main>
  );
}
