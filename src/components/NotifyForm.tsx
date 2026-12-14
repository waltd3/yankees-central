import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { Button, ErrorNote, Input } from "@/components/ui";

/** "Email me when the games are up." Goes to the Email list in the admin. */
export function NotifyForm({ id = "notify" }: { id?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<unknown>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    setError(null);
    try {
      await api("/subscribe", { method: "POST", json: Object.fromEntries(new FormData(form)) });
      setState("sent");
    } catch (err) {
      setError(err);
      setState("idle");
    }
  }

  if (state === "sent")
    return (
      <p className="border-l-4 border-ok bg-ok/10 px-4 py-3 text-ok" role="status">
        You're on the list. We'll email you as soon as the games are up.
      </p>
    );

  return (
    <form onSubmit={submit} className="space-y-2">
      <label htmlFor={`${id}-email`} className="block font-semibold text-navy">
        Email me when the games are up
      </label>
      <div className="flex flex-wrap gap-2">
        <Input id={`${id}-email`} name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" className="min-w-0 flex-1 basis-56" />
        <Button type="submit" disabled={state === "sending"}>{state === "sending" ? "Adding…" : "Email me"}</Button>
      </div>
      {/* Hidden from people; bots fill it in. */}
      <div className="hidden" aria-hidden>
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p className="text-sm text-muted-foreground">One email when the season's games are listed. Nothing else, and we never share it.</p>
      {error ? <ErrorNote error={error} /> : null}
    </form>
  );
}
