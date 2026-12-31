"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ isGuest }: { isGuest: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (
      isGuest &&
      !window.confirm(
        "Sign out of guest access?\n\nGuest access is tied to this browser. You'll need the tournament code to join again.",
      )
    ) {
      return;
    }
    setLoading(true);
    await createClient().auth.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <button type="button" className="button link" onClick={onClick} disabled={loading}>
      {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
