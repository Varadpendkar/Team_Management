// src/lib/auth/verifyInvite.ts
import { createAdminClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

export async function verifyAndActivateUserAccess(user: User): Promise<{ allowed: boolean }> {
  const admin = createAdminClient();
  const email = (user.email || "").toLowerCase().trim();
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    email.split("@")[0];
  const avatarUrl =
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    null;

  if (!email) {
    return { allowed: false };
  }

  // 1. Check if this is the one-time bootstrap case (0 rows in teams)
  const { count: teamCount, error: countError } = await admin
    .from("teams")
    .select("*", { count: "exact", head: true });

  if (countError) {
    console.error("Error checking teams count:", countError);
    return { allowed: false };
  }

  if (teamCount === 0) {
    await admin.from("profiles").upsert({
      id: user.id,
      email,
      full_name: fullName,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    });

    const { data: newTeam, error: teamErr } = await admin
      .from("teams")
      .insert({ name: "BrandPulse Core" })
      .select()
      .single();

    if (teamErr || !newTeam) {
      console.error("Bootstrap team creation error:", teamErr);
      return { allowed: false };
    }

    await admin.from("team_members").insert({
      team_id: newTeam.id,
      user_id: user.id,
      email,
      invited_email: email,
      role: "admin",
      status: "active",
    });

    await admin.from("projects").insert({
      team_id: newTeam.id,
      name: "Brand Strategy & Identity",
      status: "active",
      client_name: "BrandPulse",
    });

    return { allowed: true };
  }

  // 2. Check if user is already an active member
  const { data: activeMember } = await admin
    .from("team_members")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (activeMember) {
    await admin.from("profiles").upsert({
      id: user.id,
      email,
      full_name: fullName,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    });
    return { allowed: true };
  }

  // 3. Look up pending invite matching invited_email (or email) and status = 'pending'
  const { data: pendingInvites } = await admin
    .from("team_members")
    .select("id")
    .eq("status", "pending")
    .or(`invited_email.ilike.${email},email.ilike.${email}`);

  if (pendingInvites && pendingInvites.length > 0) {
    await admin.from("profiles").upsert({
      id: user.id,
      email,
      full_name: fullName,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    });

    const inviteIds = pendingInvites.map((inv) => inv.id);
    await admin
      .from("team_members")
      .update({
        user_id: user.id,
        status: "active",
        updated_at: new Date().toISOString(),
      })
      .in("id", inviteIds);

    return { allowed: true };
  }

  // 4. Not invited — deny access without creating team or profile
  return { allowed: false };
}
