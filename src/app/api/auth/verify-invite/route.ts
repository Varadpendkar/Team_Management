// src/app/api/auth/verify-invite/route.ts
import { createServerComponentClient } from "@/lib/supabase/server";
import { verifyAndActivateUserAccess } from "@/lib/auth/verifyInvite";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const supabase = await createServerComponentClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ allowed: false }, { status: 401 });
    }

    const { allowed } = await verifyAndActivateUserAccess(user);
    if (!allowed) {
      await supabase.auth.signOut();
      return NextResponse.json({ allowed: false }, { status: 403 });
    }

    return NextResponse.json({ allowed: true });
  } catch (err) {
    console.error("verify-invite error:", err);
    return NextResponse.json({ allowed: false }, { status: 500 });
  }
}
