import webPush from "web-push";
import { requiredEnv } from "@/lib/env";

let isConfigured = false;

export function getConfiguredWebPush() {
  // Configure VAPID once at runtime before the first notification send.
  if (!isConfigured) {
    webPush.setVapidDetails(
      requiredEnv("VAPID_SUBJECT"),
      requiredEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
      requiredEnv("VAPID_PRIVATE_KEY"),
    );

    isConfigured = true;
  }

  return webPush;
}
