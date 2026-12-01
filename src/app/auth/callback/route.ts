// src/app/auth/callback/route.ts
import { createServerComponentClient } from "@/lib/supabase/server";
import { verifyAndActivateUserAccess } from "@/lib/auth/verifyInvite";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createServerComponentClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const { allowed } = await verifyAndActivateUserAccess(data.user);
      if (allowed) {
        return NextResponse.redirect(`${origin}${next}`);
      }

      // Not invited: sign out immediately and redirect to /auth/no-invite
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/auth/no-invite`);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=auth_callback_failed`);
}
