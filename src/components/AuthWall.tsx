import { LegalLinks, PublicHomeIntro } from "@/components/legal-links";
import { CustomSelect } from "@/components/custom-select";
import { InstallApp } from "@/components/install-app";
import { LanguageSelect, useTranslation } from "@/components/language";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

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
  const [access, setAccess] = useState<"checking" | "guest" | "campus" | "verified">("checking");
  const [signUp, setSignUp] = useState(false);
  const [campus, setCampus] = useState("");
  const [googlePending, setGooglePending] = useState(false);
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
          if (error || !user?.email || !user.email_confirmed_at) {
            queryClient.clear();
            setAccess("guest");
            return;
          }
          if (user.app_metadata.ybmm_admin === true || validCampus(user.app_metadata.campus)) {
            // RLS consumes JWT claims, so refresh if the protected metadata changed.
            if (validCampus(user.app_metadata.campus) && session.user.app_metadata.campus !== user.app_metadata.campus) {
              const { error: refreshError } = await supabase.auth.refreshSession();
              if (refreshError && current === generation) {
                queryClient.clear();
                setAccess("campus");
                setFeedback({ text: "Couldn't refresh your session. Retry or sign in again.", error: true });
              }
              return;
            }
            setAccess("verified");
            return;
          }
          queryClient.clear();
          if (user.identities?.some(identity => identity.provider === "google") || user.app_metadata.provider === "google") {
            setAccess("campus");
          } else {
            setAccess("guest");
            setFeedback({ text: "Your account has no campus assignment. Contact support.", error: true });
          }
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (params.has("error") || fragment.has("error")) {
      setFeedback({ text: "Google sign-in could not be completed. Please try again.", error: true });
    }
  }, []);

  async function signInWithGoogle() {
    if (pending || googlePending) return;
    setGooglePending(true);
    setFeedback(undefined);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: authRedirect() },
      });
      if (error) throw error;
      // The browser navigates to Google. Keep the form disabled until navigation.
    } catch {
      setGooglePending(false);
      setFeedback({ text: "Couldn't start Google sign-in. Please try again.", error: true });
    }
  }

  async function finishCampus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !validCampus(campus)) return;
    setPending(true);
    setFeedback(undefined);
    try {
      const { error } = await supabase.rpc("complete_google_campus", { selected_campus: campus });
      if (error) throw error;
      queryClient.clear();
      const { data, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !validCampus(data.session?.user.app_metadata.campus)) throw refreshError ?? new Error("Campus claim missing");
      setAccess("verified");
    } catch {
      setFeedback({ text: "Couldn't save your campus. Please try again or sign in again.", error: true });
    } finally {
      setPending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || googlePending) return;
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
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground">
        <div className="w-full max-w-md rounded-lg border bg-card p-6 text-card-foreground">
          <PublicHomeIntro />
          <p role="status" className="text-sm text-muted-foreground">Checking your session…</p>
        </div>
      </main>
    );
  }

  if (access === "campus") {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground">
        <div className="w-full max-w-sm rounded-lg border bg-card p-6 text-card-foreground">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-semibold">{t("Select your campus")}</h1>
            <LanguageSelect />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Complete your account by choosing your campus. This is a one-time selection.</p>
          <form className="mt-5 grid gap-4" onSubmit={finishCampus}>
            <label className="grid gap-1 text-sm font-medium">
              {t("Campus")}
              <CustomSelect aria-label={t("Campus")} className={inputClass} value={campus} onValueChange={setCampus}
                placeholder={t("Select your campus")} options={campusOptions} disabled={pending} required />
            </label>
            {feedback && <p role="alert" className="text-sm text-destructive">{feedback.text}</p>}
            <button className={buttonClass} type="submit" disabled={pending || !validCampus(campus)}>
              {pending ? "Please wait…" : "Continue"}
            </button>
            <button className="text-sm font-medium underline" type="button" disabled={pending} onClick={async () => {
              setPending(true);
              try {
                const { error } = await supabase.auth.signOut({ scope: "local" });
                if (error) throw error;
                setCampus("");
                setFeedback(undefined);
              } catch {
                setFeedback({ text: "Sign-out failed. Try again.", error: true });
              } finally { setPending(false); }
            }}>{t("Sign out")}</button>
          </form>
          <LegalLinks className="mt-5" />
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
            <input className={inputClass} name="email" type="email" autoComplete="email" required />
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
          <button className={buttonClass} type="submit" disabled={pending || googlePending}>
            {pending ? "Please wait…" : signUp ? t("Create an account") : t("Sign in")}
          </button>
          <button
            className="text-sm font-medium underline"
            type="button"
            disabled={pending || googlePending}
            onClick={() => { setSignUp(!signUp); setFeedback(undefined); }}
          >
            {signUp ? t("Sign in") : t("Create an account")}
          </button>
        </form>
        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
        </div>
        <button type="button" disabled={pending || googlePending} onClick={signInWithGoogle}
          className="flex min-h-10 w-full items-center justify-center gap-3 rounded-md border border-[#747775] bg-white px-3 py-2 text-sm font-medium text-[#1f1f1f] hover:bg-[#f8fafd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50">
          <img src="/google-g.svg" width="18" height="18" alt="" aria-hidden="true" />
          {googlePending ? "Connecting to Google…" : "Continue with Google"}
        </button>
      </div>
    </main>
  );
}
