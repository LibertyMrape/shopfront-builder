"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AccountActions({ shopCount }: { shopCount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => null);
    router.replace("/");
    router.refresh();
  }

  async function deleteAccount() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Couldn't delete the account. Please try again.");
        return;
      }
      router.replace("/?deleted=1");
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 border-t border-slate-100 pt-6">
      <button type="button" className="btn-ghost w-full" onClick={signOut} disabled={busy} data-testid="sign-out">
        Sign out
      </button>

      {!confirming ? (
        <button
          type="button"
          className="w-full py-2 text-sm font-semibold text-red-600"
          onClick={() => setConfirming(true)}
          data-testid="delete-account"
        >
          Delete my account
        </button>
      ) : (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">Delete your account for good?</p>
          <p className="mt-1 text-sm text-red-700">
            This removes your sign-in{shopCount > 0 ? `, your ${shopCount} shop${shopCount === 1 ? "" : "s"} and their orders` : ""}.
            It can&apos;t be undone.
          </p>
          <label htmlFor="confirm-delete" className="label mt-3 text-red-800">
            Type DELETE to confirm
          </label>
          <input
            id="confirm-delete"
            className="input"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            autoCapitalize="characters"
            data-testid="delete-confirm-input"
          />
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="btn-ghost flex-1"
              onClick={() => {
                setConfirming(false);
                setConfirmText("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn flex-1 bg-red-600 text-white hover:bg-red-700"
              disabled={busy || confirmText !== "DELETE"}
              onClick={deleteAccount}
              data-testid="delete-confirm"
            >
              {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
