"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient, safeNext } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";
import { Choice, Field, Input } from "@/components/ui/Field";

export function AuthForm({ mode, googleEnabled }: { mode: "sign-in" | "sign-up"; googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<"homeowner" | "installer">("homeowner");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const res =
      mode === "sign-up"
        ? await authClient.signUp.email({ email, password, name: String(f.get("name") ?? "").trim(), role })
        : await authClient.signIn.email({ email, password });
    if (res.error) {
      setBusy(false);
      setError(
        res.error.status === 401 || res.error.code === "INVALID_EMAIL_OR_PASSWORD"
          ? "That email and password do not match."
          : res.error.code === "USER_ALREADY_EXISTS" || res.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
            ? "An account with this email already exists. Sign in instead."
            : (res.error.message ?? "Could not sign in. Try again."),
      );
      return;
    }
    const userRole = (res.data?.user as { role?: string } | undefined)?.role;
    router.push(safeNext(params.get("next"), userRole === "installer" ? "/installer" : "/dashboard"));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">{mode === "sign-up" ? "Create your account" : "Sign in"}</h1>
        <p className="text-muted">
          {mode === "sign-up" ? "Your plans are saved so you can come back and change them." : "Welcome back."}
        </p>
      </div>

      {googleEnabled ? (
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: safeNext(params.get("next"), "/dashboard") })}
          >
            Continue with Google
          </Button>
          <p className="text-center text-sm text-faint">or with email</p>
        </>
      ) : null}

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {mode === "sign-up" ? (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">I want to</legend>
              <Choice name="role" checked={role === "homeowner"} onChange={() => setRole("homeowner")} title="Plan a garden for my space" />
              <Choice
                name="role"
                checked={role === "installer"}
                onChange={() => setRole("installer")}
                title="Quote on garden installs"
                detail="For nurseries and landscapers"
              />
            </fieldset>
            <Field label={role === "installer" ? "Business name" : "Your name"} htmlFor="name">
              <Input id="name" name="name" autoComplete={role === "installer" ? "organization" : "name"} required maxLength={80} />
            </Field>
          </>
        ) : null}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint={mode === "sign-up" ? "At least 8 characters." : undefined}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            minLength={8}
            required
          />
        </Field>
        {error ? (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="mt-2 h-11">
          {busy ? (mode === "sign-up" ? "Creating account…" : "Signing in…") : mode === "sign-up" ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="text-sm text-muted">
        {mode === "sign-up" ? (
          <>
            Already have an account?{" "}
            <Link href={`/sign-in${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`} className="text-cool hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/sign-up" className="text-cool hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
