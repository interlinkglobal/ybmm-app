import { CustomSelect } from "@/components/custom-select";
import { InstallApp } from "@/components/install-app";
import { LanguageSelect, useTranslation } from "@/components/language";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

const inputClass = "w-full rounded-md border border-input bg-background px-3 py-2";
const buttonClass = "rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50";

export function AuthWall({ children }: { children: ReactNode }) {
  const admin = useRouterState({ select: (state) => state.location.pathname === "/admin" });
  return admin ? children : <StudentAuth>{children}</StudentAuth>;
}

function StudentAuth({ children }: { children: ReactNode }) {
  const t = useTranslation();
  const queryClient = useQueryClient();
  const [access, setAccess] = useState<"checking" | "guest" | "verified">("checking");
  const [signUp, setSignUp] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  const creatingAccount = useRef(false);

  useEffect(() => {
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      clearTimeout(timer);
      const current = ++generation;
      if (!session) {
        queryClient.clear();
        setAccess("guest");
        return;
      }
      if (creatingAccount.current) return;

      // Supabase holds its auth lock while notifying listeners.
      timer = setTimeout(async () => {
        try {
          const { data, error } = await supabase.auth.getUser(session.access_token);
          if (current !== generation) return;
          const verified = !error && Boolean(data.user?.email && data.user.email_confirmed_at);
          if (!verified) queryClient.clear();
          setAccess(verified ? "verified" : "guest");
        } catch {
          if (current !== generation) return;
          queryClient.clear();
          setAccess("guest");
        }
      }, 0);
    });

    return () => {
      ++generation;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [queryClient]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setPending(true);
    setFeedback(undefined);

    try {
      if (signUp) {
        const campus = form.get("campus");
        if (campus !== "alice" && campus !== "london") {
          setFeedback({ text: t("Select your campus"), error: true });
          return;
        }
        creatingAccount.current = true;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: import.meta.env.PROD ? "https://ybmm.co.za/" : new URL("/", window.location.origin).href,
            data: { campus },
          },
        });
        if (error) throw error;
        if (data.session) {
          await supabase.auth.signOut({ scope: "local" });
          setFeedback({ text: "Email verification is unavailable. Contact support before signing in.", error: true });
          return;
        }
        setFeedback({
          text: "Check your inbox for a verification link. If you already have an account, sign in instead.",
          error: false,
        });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.user.email_confirmed_at) {
          await supabase.auth.signOut({ scope: "local" });
          setFeedback({ text: "Verify your email before signing in.", error: true });
        }
      }
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      const text = code === "email_not_confirmed"
        ? "Verify your email before signing in."
        : code === "over_email_send_rate_limit"
          ? "Too many email requests. Wait a few minutes and try again."
          : signUp
            ? "We couldn't complete signup. Check your details and try again."
            : "We couldn't sign you in. Check your email and password and try again.";
      setFeedback({ text, error: true });
    } finally {
      creatingAccount.current = false;
      setPending(false);
    }
  }

  if (access === "checking") {
    return <p role="status" className="p-6 text-center">Checking your session…</p>;
  }

  if (access === "verified") {
    return (
      <>
        <div className="flex justify-end border-b bg-background px-4 py-2">
          <button
            type="button"
            className="text-sm font-medium underline"
            disabled={pending}
            onClick={async () => {
              setPending(true);
              setFeedback(undefined);
              try {
                const { error } = await supabase.auth.signOut({ scope: "local" });
                if (error) throw error;
                setSignUp(false);
              } catch {
                setFeedback({ text: "Sign-out failed. Try again.", error: true });
              } finally {
                setPending(false);
              }
            }}
          >
            {t("Sign out")}
          </button>
          {feedback?.error && <p role="alert" className="ml-3 text-sm text-destructive">{feedback.text}</p>}
        </div>
        {children}
      </>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 text-card-foreground">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-2xl font-semibold">{signUp ? t("Create an account") : t("Sign in")}</h1>
          <div className="flex items-center gap-2"><LanguageSelect /><InstallApp /></div>
        </div>
        <form onSubmit={submit} className="mt-5 grid gap-4">
          <label className="grid gap-1 text-sm font-medium">
            {t("Email address")}
            <input className={inputClass} name="email" type="email" autoComplete="email" required />
          </label>
          {signUp && <label className="grid gap-1 text-sm font-medium">
            {t("Campus")}
            <CustomSelect aria-label={t("Campus")} className={inputClass} name="campus" defaultValue="" required
              placeholder={t("Select your campus")}
              options={[{ value: "alice", label: "Alice" }, { value: "london", label: "London" }]}
            />
          </label>}
          <label className="grid gap-1 text-sm font-medium">
            {t("Password")}
            <input
              className={inputClass}
              name="password"
              type="password"
              minLength={signUp ? 8 : undefined}
              autoComplete={signUp ? "new-password" : "current-password"}
              required
            />
            {signUp && <span className="font-normal text-muted-foreground">Use at least 8 characters.</span>}
          </label>
          {feedback && (
            <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-destructive" : "text-sm"}>
              {feedback.text}
            </p>
          )}
          <button className={buttonClass} type="submit" disabled={pending}>
            {pending ? "Please wait…" : signUp ? t("Create an account") : t("Sign in")}
          </button>
          <button
            className="text-sm font-medium underline"
            type="button"
            disabled={pending}
            onClick={() => { setSignUp(!signUp); setFeedback(undefined); }}
          >
            {signUp ? t("Sign in") : t("Create an account")}
          </button>
        </form>
      </div>
    </main>
  );
}
