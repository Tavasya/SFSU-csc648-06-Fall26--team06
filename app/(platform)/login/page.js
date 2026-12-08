/**
 * Public interfaces supporting R12.1, R12.3, R12.4.
 * @module app/platform/login/page
 */
"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CalendarDays, Eye, EyeOff } from "lucide-react";
import { validatePassword } from "@/lib/password/password-validation";
import { authErrorMessage, PASSWORD_RULES_MESSAGE, safeNextPath, UNVERIFIED_MESSAGE } from "@/lib/auth/auth";
import PasswordStrength from "@/components/password/password-strength";
import Link from "next/link";

// useSearchParams needs a Suspense boundary in Next.js.
/**
 * Render the login/sign-up screen inside the Suspense boundary required by search-parameter access.
 * @function Login
 * @memberof module:app/platform/login/page
 * @static
 * @returns {React.ReactElement} Rendered component tree.
 */
export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  // /login?mode=signup opens on "Create account" (e.g. from the Campus Map).
  const params = useSearchParams();
  const [signup, setSignup] = useState(params.get("mode") === "signup"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);

  async function resendVerification() {
    if (!email.trim()) return setMessage("Enter your email address first.");
    setBusy(true);
    const { error } = await createClient().auth.resend({ type: "signup", email: email.trim() });
    setBusy(false);
    setMessage(error ? error.message : "If your account needs verification, check your inbox for a confirmation email.");
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setNeedsVerification(false);
    const values = new FormData(e.currentTarget),
      db = createClient();
    const credentials = {
      email: String(values.get("email")).trim(),
      password: values.get("password"),
    };

    // Validate password when creating an account
    if (signup) {
      const passwordRequirements = validatePassword(credentials.password);

      if (
        Object.values(passwordRequirements).some(
          (valid) => !valid
        )
      ) {
        setBusy(false);
        return setMessage(PASSWORD_RULES_MESSAGE);
      }
    }

    const { data, error } = signup
      ? await db.auth.signUp({ ...credentials, options: { data: { display_name: String(values.get("name")).trim() } } })
      : await db.auth.signInWithPassword(credentials);
    setBusy(false);
    if (error) {
      const errorMessage = authErrorMessage(error);
      setNeedsVerification(!signup && errorMessage === UNVERIFIED_MESSAGE);
      return setMessage(errorMessage);
    }
    if (data.session) {
      // ?next=/schedule sends students back to the page that asked them to
      // sign in. Only paths on this site are allowed ("/x", not "//other.site").
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(safeNextPath(next));
      router.refresh();
    } else
      setMessage(
        "If an account can be created with this email, you'll receive a confirmation email. If you already have an account, sign in or reset your password.",
      );
  }
  return (
    <div className="ga-auth ga-card">
      <div className="ga-auth-icon">
        <CalendarDays />
      </div>
      <h1>{signup ? "Join your campus community" : "Welcome back"}</h1>
      <p className="ga-muted">
        {signup
          ? "Create your GatorAid account."
          : "Sign in to manage your campus events."}
      </p>
      <form onSubmit={submit}>
        {signup && <label>Name<input name="name" autoComplete="name" maxLength={80} required /></label>}
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => { setEmail(event.target.value); setNeedsVerification(false); }}
            placeholder="you@sfsu.edu"
          />
        </label>
        <label>
          Password

          <div style={{ position: "relative" }}>
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={signup ? 8 : undefined}
              required
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ paddingRight: "45px" }}
            />

            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              title={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                color: "#6B7280",
              }}
            >
              {/* The icon shows the current state: crossed out while the password is hidden. */}
              {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
            </button>
          </div>
        </label>

        {/* Live password strength indicator */}
        {signup && (
          <PasswordStrength password={password} />
        )}

        {message && (
          <p role="status" className="ga-notice">
            {message}
          </p>
        )}
        <button className="ga-button" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>
      <button
        type="button"
        className="ga-text-button"
        onClick={() => {
          setSignup(!signup);
          setMessage("");
          setNeedsVerification(false);
          setPassword("");
          setShowPassword(false);
        }}
      >
        {signup
          ? "Already have an account? Sign in"
          : "New here? Create an account"}
      </button>
      {needsVerification && <div><button type="button" className="ga-text-button" disabled={busy} onClick={resendVerification}>Resend verification email</button></div>}
      {!signup && <div><Link className="ga-text-button" href="/forgot-password">Forgot password?</Link></div>}

      <p className="ga-muted ga-small">
        Anyone with an account can create events and manage the events they own.
      </p>
    </div>
  );
}
