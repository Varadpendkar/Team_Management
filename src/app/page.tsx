// src/app/page.tsx
import { redirect } from "next/navigation";
import { createServerComponentClient } from "@/lib/supabase/server";

export default async function HomePage() {
  try {
    const supabase = await createServerComponentClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      redirect("/dashboard");
    } else {
      redirect("/auth");
    }
  } catch (error) {
    // If not authenticated or error, redirect to auth
    redirect("/auth");
  }
}
