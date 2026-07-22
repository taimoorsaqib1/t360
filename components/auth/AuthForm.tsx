"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { firebaseEnabled } from "@/lib/firebase";
import { Button } from "@/components/core/Button";
import { Input } from "@/components/forms/Input";
import { LOGO_SRC } from "@/lib/site-data";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const isLogin = mode === "login";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!firebaseEnabled) {
      setError("Firebase isn't configured yet. Add your project keys to .env.local and restart.");
      return;
    }
    setBusy(true);
    try {
      if (isLogin) await signIn(email, password);
      else await signUp(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? friendly(err.message) : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--wash-gradient)",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#fff",
          border: "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-xl)",
          boxShadow: "var(--shadow-lg)",
          padding: "40px 36px",
        }}
      >
        <Link href="/" style={{ display: "inline-flex", marginBottom: 20 }} aria-label="T360nBeyond home">
          <Image src={LOGO_SRC} alt="T360nBeyond" width={56} height={56} />
        </Link>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 28,
            color: "var(--t360-blue)",
            margin: "0 0 6px",
          }}
        >
          {isLogin ? "Log in" : "Create your account"}
        </h1>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 15, color: "var(--text-muted)", margin: "0 0 26px" }}>
          {isLogin ? "Access the T360nBeyond dashboard." : "Set up access to the T360nBeyond dashboard."}
        </p>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 18 }}>
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />

          {error && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--error)", margin: 0 }}>
              {error}
            </p>
          )}

          <Button variant="primary" size="lg" type="submit" fullWidth disabled={busy}>
            {busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}
          </Button>
        </form>

        <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-body)", margin: "22px 0 0", textAlign: "center" }}>
          {isLogin ? "Need an account? " : "Already have an account? "}
          <Link href={isLogin ? "/signup" : "/login"} style={{ color: "var(--t360-orange)", fontWeight: 600 }}>
            {isLogin ? "Sign up" : "Log in"}
          </Link>
        </p>
      </div>
    </div>
  );
}

function friendly(message: string): string {
  if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password"))
    return "Incorrect email or password.";
  if (message.includes("auth/email-already-in-use")) return "That email is already registered.";
  if (message.includes("auth/weak-password")) return "Password should be at least 6 characters.";
  if (message.includes("auth/invalid-email")) return "Please enter a valid email address.";
  return message.replace("Firebase:", "").trim();
}
