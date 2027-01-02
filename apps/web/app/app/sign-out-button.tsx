"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "./confirm-dialog";

export function SignOutButton({ isGuest, compact }: { isGuest: boolean; compact?: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (
      isGuest &&
      !(await confirm({
        title: "Log out of guest access?",
        message: "Guest access is tied to this browser. You'll need the join code to join again.",
        confirmLabel: "Log out",
      }))
    ) {
      return;
    }
    setLoading(true);
    await createClient().auth.signOut();
    router.replace("/app/sign-in");
    router.refresh();
  }

  return (
    <button type="button" className={compact ? "button link compact" : "button link"} onClick={onClick} disabled={loading}>
      {loading ? "Logging out…" : "Log out"}
    </button>
  );
}
