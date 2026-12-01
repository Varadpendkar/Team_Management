// src/lib/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";

function cleanSupabaseUrl(url?: string): string {
  if (!url) return "";
  // Strip trailing /rest/v1 or /rest/v1/ and trailing slashes if accidentally included
  return url.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
}

export function createClient() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseUrl = cleanSupabaseUrl(rawUrl);
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY) are not set.");
  }

  return createBrowserClient(
    supabaseUrl || "https://placeholder-url.supabase.co",
    supabaseAnonKey || "placeholder-anon-key",
    {
      auth: {
        lock: async (_name: string, _acquireTimeout: number, fn: () => Promise<any>) => fn(),
      },
    }
  );
}

export const supabase = createClient();
