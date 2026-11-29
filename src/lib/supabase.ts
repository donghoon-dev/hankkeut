"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// 둘 다 브라우저에 공개되는 값이다. (docs/adr/0008, .env.example)
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** 설정이 없으면(로컬에서 .env.local 없이 실행 등) 로그인 기능을 숨긴다. */
export const authEnabled = Boolean(URL && KEY);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  if (!authEnabled) return null;
  client ??= createClient(URL!, KEY!, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
