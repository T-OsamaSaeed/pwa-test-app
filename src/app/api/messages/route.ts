import { NextRequest, NextResponse } from "next/server";
import { isValidAdminPassword, readAdminPassword } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: { text?: unknown };

  try {
    body = (await request.json()) as { text?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";

  if (!text) {
    return NextResponse.json({ error: "Message text is required." }, { status: 400 });
  }

  try {
    // Store the public form submission in Supabase through the server-side service role key.
    const { data, error } = await getSupabaseAdmin()
      .from("messages")
      .insert({ text })
      .select("id,text,created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ message: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save the message." },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // The admin password is checked on the server and never exposed to client JavaScript.
    if (!isValidAdminPassword(readAdminPassword(request))) {
      return NextResponse.json({ error: "Invalid admin password." }, { status: 401 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Admin password is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await getSupabaseAdmin()
    .from("messages")
    .select("id,text,created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ messages: data ?? [] });
}
