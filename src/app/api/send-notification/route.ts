import { NextRequest, NextResponse } from "next/server";
import { isValidAdminPassword } from "@/lib/admin";
import type { PushSubscriptionJSON } from "@/lib/database.types";
import { getConfiguredWebPush } from "@/lib/push";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

type SendBody = {
  password?: unknown;
  title?: unknown;
  body?: unknown;
};

type WebPushError = Error & {
  statusCode?: number;
};

export async function POST(request: NextRequest) {
  let body: SendBody;

  try {
    body = (await request.json()) as SendBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    if (!isValidAdminPassword(body.password)) {
      return NextResponse.json({ error: "Invalid admin password." }, { status: 401 });
    }

    const title =
      typeof body.title === "string" && body.title.trim() ? body.title.trim() : "PWA Test App";
    const notificationBody =
      typeof body.body === "string" && body.body.trim() ? body.body.trim() : "Test notification";

    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from("push_subscriptions")
      .select("id,endpoint,subscription")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const payload = JSON.stringify({
      title,
      body: notificationBody,
      url: "/",
    });

    const webPush = getConfiguredWebPush();
    let sent = 0;
    let failed = 0;
    let removed = 0;

    await Promise.all(
      (rows ?? []).map(async (row) => {
        try {
          // web-push delivers the JSON payload to the service worker push event.
          await webPush.sendNotification(row.subscription as PushSubscriptionJSON, payload);
          sent += 1;
        } catch (error) {
          failed += 1;

          const statusCode = (error as WebPushError).statusCode;

          if (statusCode === 404 || statusCode === 410) {
            // Browser vendors return 404/410 when a subscription expired or was revoked.
            await supabase.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
            removed += 1;
          }
        }
      }),
    );

    return NextResponse.json({
      sent,
      failed,
      removed,
      total: rows?.length ?? 0,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send notification." },
      { status: 500 },
    );
  }
}
