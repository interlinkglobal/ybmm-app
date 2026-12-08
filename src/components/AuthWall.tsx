import { PublicHomeIntro } from "@/components/legal-links";
import { CustomSelect } from "@/components/custom-select";
import { InstallApp } from "@/components/install-app";
import { LanguageSelect, useTranslation } from "@/components/language";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isUfhEmail } from "@/lib/auth-policy";

const inputClass = "w-full rounded-md border border-input bg-background px-3 py-2";
const buttonClass = "rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50";
const campusOptions = [{ value: "alice", label: "Alice" }, { value: "london", label: "London" }];
const validCampus = (value: unknown): value is "alice" | "london" => value === "alice" || value === "london";
const authRedirect = () => import.meta.env.PROD ? "https://ybmm.co.za/" : new URL("/", window.location.origin).href;

export function AuthWall({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname.replace(/\/+$/, "") });
  const publicRoute = pathname === "/privacy" || pathname === "/tos";
  return pathname === "/admin" || publicRoute ? children : <StudentAuth>{children}</StudentAuth>;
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
          const user = data.user;
          const { data: authorized, error: policyError } = await supabase.rpc("ybmm_authorized_session");
          if (current !== generation) return;
          if (error || policyError || !authorized || !user?.email_confirmed_at) {
            queryClient.clear();
            setAccess("guest");
            setFeedback({ text: "Use your verified @ufh.ac.za email and password to sign in.", error: true });
            await supabase.auth.signOut({ scope: "local" });
            return;
          }
          if (user.app_metadata.ybmm_admin === true || validCampus(user.app_metadata.campus)) {
            setAccess("verified");
            return;
          }
          queryClient.clear();
          setAccess("guest");
          setFeedback({ text: "Your account has no campus assignment. Contact support.", error: true });
          await supabase.auth.signOut({ scope: "local" });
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
    if (!isUfhEmail(email)) {
      setFeedback({ text: "Use an email address ending in @ufh.ac.za.", error: true });
      return;
    }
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
            emailRedirectTo: authRedirect(),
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
        const { data: authorized, error: policyError } = await supabase.rpc("ybmm_authorized_session");
        if (!data.user.email_confirmed_at || policyError || !authorized) {
          await supabase.auth.signOut({ scope: "local" });
          setFeedback({ text: "Use your verified @ufh.ac.za email and password to sign in.", error: true });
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
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground">
        <div className="w-full max-w-md rounded-lg border bg-card p-6 text-card-foreground">
          <PublicHomeIntro />
          <p role="status" className="text-sm text-muted-foreground">Checking your session…</p>
        </div>
      </main>
    );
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
      <div className="w-full max-w-md rounded-lg border bg-card p-6 text-card-foreground">
        <PublicHomeIntro />
        <div className="flex items-start justify-between gap-2 border-t border-border pt-5">
          <h2 className="text-2xl font-semibold">{signUp ? t("Create an account") : t("Sign in")}</h2>
          <div className="flex items-center gap-2"><LanguageSelect /><InstallApp /></div>
        </div>
        <form onSubmit={submit} className="mt-5 grid gap-4">
          <label className="grid gap-1 text-sm font-medium">
            {t("Email address")}
            <input className={inputClass} name="email" type="email" autoComplete="email" placeholder="student@ufh.ac.za" required />
          </label>
          {signUp && <label className="grid gap-1 text-sm font-medium">
            {t("Campus")}
            <CustomSelect aria-label={t("Campus")} className={inputClass} name="campus" defaultValue="" required
              placeholder={t("Select your campus")}
              options={campusOptions}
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
