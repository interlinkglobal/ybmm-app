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
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: !admin,
          emailRedirectTo: window.location.origin + window.location.pathname,
        },
      });
      if (error) throw error;
      setCodeSent(true);
      setResult("Check your email for a sign-in link or verification code.");
    } catch {
      setResult(
        "Could not send a sign-in email. Check the address and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token =
      new FormData(event.currentTarget).get("code")?.toString().trim() ?? "";
    setBusy(true);
    setResult("");
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });
      if (error) throw error;
    } catch {
      setResult("Could not verify that code. Check it or request a new email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={card + " max-w-md space-y-3"}>
      <form className="space-y-3" onSubmit={send}>
        <Field label={admin ? "Admin email" : "Student email"}>
          <input
            className={input}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setCodeSent(false);
              setResult("");
            }}
          />
        </Field>
        <button className={button} disabled={busy}>
          {codeSent ? "Resend sign-in email" : "Send sign-in email"}
        </button>
      </form>
      {codeSent && (
        <form className="space-y-3" onSubmit={verify}>
          <Field label="Verification code">
            <input
              name="code"
              className={input}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </Field>
          <button className={secondary} disabled={busy}>
            Verify email
          </button>
        </form>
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
