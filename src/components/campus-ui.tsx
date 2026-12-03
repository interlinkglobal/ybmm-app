import { useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export const button =
  "inline-flex min-h-10 items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
export const secondary =
  "inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-400 px-4 py-2 text-sm font-semibold disabled:opacity-50";
export const input =
  "mt-1 block w-full rounded-md border border-neutral-400 bg-white px-3 py-2 text-base";
export const card = "rounded-xl border border-neutral-200 bg-white p-4 sm:p-5";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}

export function QueryState({
  pending,
  error,
  empty,
  retry,
}: {
  pending: boolean;
  error: boolean;
  empty: boolean;
  retry: () => void;
}) {
  if (pending) return <p role="status">Loading…</p>;
  if (error)
    return (
      <div role="alert" className="space-y-3">
        <p>Could not load this information.</p>
        <button className={secondary} onClick={retry}>
          Try again
        </button>
      </div>
    );
  if (empty)
    return <p className="text-neutral-600">Nothing has been posted yet.</p>;
  return null;
}

export function EmailSignIn({ admin = false }: { admin?: boolean }) {
  const [result, setResult] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setResult("");
    try {
      if (creating && !admin) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setCreating(false);
          setResult(
            "Check your email to confirm your new account, then sign in with your password.",
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? error.code
          : undefined;
      if (code === "email_not_confirmed") {
        setResult("Confirm your email before signing in.");
      } else if (
        code === "over_email_send_rate_limit" ||
        code === "over_request_rate_limit"
      ) {
        setResult("Too many requests. Wait before trying again.");
      } else if (code === "weak_password") {
        setResult("Choose a stronger password.");
      } else if (code === "invalid_credentials") {
        setResult("Check your email and password and try again.");
      } else {
        setResult(
          creating
            ? "Could not create the account. Try again later."
            : "Could not sign in. Try again later.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={card + " max-w-md space-y-3"}>
      <form className="space-y-3" onSubmit={submit}>
        <Field label={admin ? "GitHub account email" : "Student email"}>
          <input
            className={input}
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </Field>
        <Field label="Password">
          <input
            key={creating ? "new" : "current"}
            className={input}
            name="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            minLength={creating ? 8 : undefined}
            required
          />
        </Field>
        <button className={button} disabled={busy}>
          {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}
        </button>
      </form>
      {!admin && (
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() => {
            setCreating(!creating);
            setResult("");
          }}
        >
          {creating ? "Back to sign in" : "Create a student account"}
        </button>
      )}
      <p role="status">{result}</p>
    </div>
  );
}

export function SignOut() {
  const [failed, setFailed] = useState(false);
  return (
    <div>
      <button
        className={secondary}
        onClick={async () => {
          const { error } = await supabase.auth.signOut({ scope: "local" });
          setFailed(Boolean(error));
        }}
      >
        Sign out
      </button>
      {failed && <p role="alert">Could not sign out. Try again.</p>}
    </div>
  );
}
