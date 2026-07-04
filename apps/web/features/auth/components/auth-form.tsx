"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authService } from "../../../services/auth-service";
import { authStorage } from "../../../lib/auth-storage";

type AuthFormProps = {
  mode: "login" | "signup";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    try {
      const payload =
        mode === "login"
          ? await authService.login({
              email: String(formData.get("email") ?? ""),
              password: String(formData.get("password") ?? ""),
            })
          : await authService.signup({
              name: String(formData.get("name") ?? ""),
              email: String(formData.get("email") ?? ""),
              password: String(formData.get("password") ?? ""),
            });

      authStorage.setSession(payload);
      router.push("/dashboard");
      router.refresh();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <section
        style={{
          width: "min(460px, 100%)",
          display: "grid",
          gap: 18,
          background: "rgba(255, 250, 244, 0.94)",
          border: "1px solid #ddd5c7",
          borderRadius: 10,
          padding: 28,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>{mode === "login" ? "Login" : "Create account"}</h1>
          <p style={{ color: "#68736f" }}>
            {mode === "login"
              ? "Authenticate against the NestJS backend and store tokens client-side."
              : "Create a user and default workspace through the API."}
          </p>
        </div>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          {mode === "signup" ? (
            <label style={{ display: "grid", gap: 6 }}>
              <span>Name</span>
              <input
                name="name"
                placeholder="Han Lee"
                style={{ padding: 12, borderRadius: 8, border: "1px solid #ddd5c7" }}
              />
            </label>
          ) : null}
          <label style={{ display: "grid", gap: 6 }}>
            <span>Email</span>
            <input
              type="email"
              name="email"
              placeholder="han@example.com"
              style={{ padding: 12, borderRadius: 8, border: "1px solid #ddd5c7" }}
            />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span>Password</span>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              style={{ padding: 12, borderRadius: 8, border: "1px solid #ddd5c7" }}
            />
          </label>

          {error ? <p style={{ margin: 0, color: "#b23a48" }}>{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            style={{
              border: 0,
              borderRadius: 8,
              padding: "12px 16px",
              background: "#d85c38",
              color: "#fff",
              fontWeight: 700,
            }}
          >
            {loading ? "Submitting..." : mode === "login" ? "Login" : "Create account"}
          </button>
        </form>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a href="/" style={{ color: "#68736f" }}>
            Back home
          </a>
          <a href={mode === "login" ? "/signup" : "/login"} style={{ color: "#68736f" }}>
            {mode === "login" ? "Need an account?" : "Already have an account?"}
          </a>
        </div>
      </section>
    </main>
  );
}
