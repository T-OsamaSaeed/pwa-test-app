import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requiredEnv } from "@/lib/env";
import type { Database } from "@/lib/database.types";

let supabaseAdmin: SupabaseClient<Database> | null = null;

export function getSupabaseAdmin() {
  // Create the Supabase client lazily so `next build` can compile without live env vars.
  if (!supabaseAdmin) {
    supabaseAdmin = createClient<Database>(
      requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
      requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }

  return supabaseAdmin;
}
