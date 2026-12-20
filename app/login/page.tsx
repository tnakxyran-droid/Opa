"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    setStatus(error ? error.message : "Check your inbox for a secure sign-in link.");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-lockup"><span className="brand-mark">o</span><strong>opa</strong></div>
        <p className="auth-kicker">TEACHING WORKSPACE</p>
        <h1>Welcome back.</h1>
        <p className="auth-copy">Sign in with a secure link to open your curriculum vaults and documents.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@school.edu" />
          <button className="primary-button" type="submit" disabled={busy}>{busy ? "Sending..." : "Continue with email"}<span>→</span></button>
        </form>
        {status && <p className="auth-status" role="status">{status}</p>}
      </section>
    </main>
  );
}
