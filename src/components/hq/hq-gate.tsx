"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useId, useState, type FormEvent } from "react";

const ring =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4A63A]";

type Props = {
  client: SupabaseClient | null;
  status: "checking" | "unconfigured" | "signed-out" | "closed" | "kicked" | "locked";
  onSignedIn: () => void;
};

export function HqGate({ client, status, onSignedIn }: Props) {
  return (
    <main
      id="main-content"
      className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#121315] px-5 py-16 text-[#F4F1EA]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        aria-hidden
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(244,166,58,0.16), transparent 32%), radial-gradient(circle at 80% 70%, rgba(43,179,168,0.14), transparent 28%)",
        }}
      />
      <div className="relative w-full max-w-md">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#2BB3A8]">Earthlings HQ</p>
        <h1 className="mt-3 text-4xl text-[#F4A63A]">Closed beta</h1>
        <StatusCopy status={status} />
        {status === "signed-out" && client ? (
          <SignInForm client={client} onSignedIn={onSignedIn} />
        ) : null}
        {status === "checking" ? (
          <p className="mt-6 text-sm text-[#C8C2B8]" role="status">
            Checking the door…
          </p>
        ) : null}
        <p className="mt-8 text-sm">
          <Link href="/" className={`inline-flex min-h-11 items-center text-[#F4A63A] underline-offset-4 hover:underline ${ring}`}>
            Back to Earthlings Music
          </Link>
        </p>
      </div>
    </main>
  );
}

function StatusCopy({ status }: { status: Props["status"] }) {
  if (status === "unconfigured") {
    return (
      <p className="mt-4 text-base leading-relaxed text-[#E4DDD2]">
        The listening room is not configured on this deploy yet. The owner still needs to set the Supabase URL and public key.
      </p>
    );
  }
  if (status === "closed") {
    return (
      <p className="mt-4 text-base leading-relaxed text-[#E4DDD2]">
        You&apos;re signed in, and this room is still a list of 25. Ask the owner to add your account.
      </p>
    );
  }
  if (status === "kicked") {
    return (
      <p className="mt-4 text-base leading-relaxed text-[#E4DDD2]">
        You&apos;re away from the room for now. An admin can let you back in.
      </p>
    );
  }
  if (status === "locked") {
    return (
      <p className="mt-4 text-base leading-relaxed text-[#E4DDD2]">
        The room is locked. People already inside can stay. Try the door again when it opens.
      </p>
    );
  }
  if (status === "signed-out") {
    return (
      <p className="mt-4 text-base leading-relaxed text-[#E4DDD2]">
        Earthlings HQ is a late-night listening room, open to a small list of accounts. If you sign in on spacebar.music with email, use that here.
      </p>
    );
  }
  return null;
}

function SignInForm({
  client,
  onSignedIn,
}: {
  client: SupabaseClient;
  onSignedIn: () => void;
}) {
  const errorId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    setPending(true);
    setError(null);
    const { error: signError } = await client.auth.signInWithPassword({ email, password });
    setPending(false);
    if (signError) {
      setError("That email and password didn't match.");
      const field = form.querySelector<HTMLInputElement>("input[name='email']");
      field?.focus();
      return;
    }
    onSignedIn();
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
      <div>
        <label htmlFor="hq-email" className="block text-sm font-semibold">
          Email
        </label>
        <input
          id="hq-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          spellCheck={false}
          required
          className={`mt-1 w-full min-h-11 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-3 text-base ${ring}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      <div>
        <label htmlFor="hq-password" className="block text-sm font-semibold">
          Password
        </label>
        <input
          id="hq-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={`mt-1 w-full min-h-11 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-3 text-base ${ring}`}
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-[#F4A63A]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex min-h-11 items-center gap-2 rounded-md bg-[#F4A63A] px-4 font-semibold text-[#121315] disabled:opacity-70 ${ring}`}
      >
        {pending ? (
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#121315] border-r-transparent motion-reduce:animate-none"
            aria-hidden
          />
        ) : null}
        Sign in
      </button>
    </form>
  );
}
