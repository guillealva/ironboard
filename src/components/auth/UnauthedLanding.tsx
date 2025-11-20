"use client";

import Image from "next/image";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";

export default function UnauthedLanding() {
  const { login, isFirebaseReady } = useAuth();
  const [showForm, setShowForm] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email || !password || !isFirebaseReady) return;
    setSubmitting(true);
    await login(email, password);
    setSubmitting(false);
  };

  return (
    <section className="min-h-screen flex flex-col items-center justify-center text-center px-4">
      <div className="flex flex-col items-center justify-center">
        <Image
          src="/assets/img/tot_logo.png"
          alt="Ironboard Logo"
          width={420}
          height={420}
          priority
          className="w-[260px] md:w-[360px] lg:w-[420px] h-auto"
        />

        <p className="mt-6 max-w-xl text-base md:text-lg text-zinc-200/90">
          Chronicle battles, manage warbands, and forge your legend.
        </p>

        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="mt-6 bg-[rgb(198,76,15)] hover:bg-[rgb(178,66,10)] text-white px-8 py-6 text-lg"
          >
            Begin your chronicle
          </Button>
        )}

        {showForm && (
          <form onSubmit={handleLogin} className="mt-6 w-full max-w-sm space-y-4">
            <div className="text-sm text-zinc-300">Log in to continue</div>
            <div>
              <label htmlFor="landing-email" className="sr-only">Email</label>
              <Input
                id="landing-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-background border-input"
              />
            </div>
            <div>
              <label htmlFor="landing-password" className="sr-only">Password</label>
              <Input
                id="landing-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-background border-input"
              />
            </div>
            <Button
              type="submit"
              disabled={submitting || !isFirebaseReady}
              className="w-full bg-[rgb(198,76,15)] hover:bg-[rgb(178,66,10)] text-white"
            >
              {submitting ? "Signing in..." : "Log in"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowForm(false)}
              className="w-full text-zinc-300"
            >
              Cancel
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

