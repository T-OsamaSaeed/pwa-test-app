import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { PushSubscriptionJSON } from "@/lib/database.types";

export const runtime = "nodejs";

function isValidSubscription(value: unknown): value is PushSubscriptionJSON {
  const subscription = value as PushSubscriptionJSON;

  return Boolean(
    subscription &&
      typeof subscription.endpoint === "string" &&
      subscription.keys &&
      typeof subscription.keys.p256dh === "string" &&
      typeof subscription.keys.auth === "string",
  );
}

export async function POST(request: NextRequest) {
  let subscription: unknown;

  try {
    subscription = (await request.json()) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!isValidSubscription(subscription)) {
    return NextResponse.json({ error: "Valid push subscription is required." }, { status: 400 });
  }

  try {
    // Upsert by endpoint so tapping Enable Notifications again refreshes the saved keys.
    const { error } = await getSupabaseAdmin().from("push_subscriptions").upsert(
      {
        endpoint: subscription.endpoint,
        subscription,
      },
      { onConflict: "endpoint" },
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save the push subscription." },
      { status: 500 },
    );
  }
}
