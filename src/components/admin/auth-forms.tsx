"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { bootstrapAction, confirmEnrolmentAction, loginAction, mfaAction, type AuthState } from "@/app/rstmc/login/actions";

function ErrorBox({ state }: { state: AuthState | null }) {
  if (!state?.error) return null;
  return (
    <div className="form-message" data-tone="error" role="alert">
      {state.error}
    </div>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthState | null, FormData>(loginAction, null);
  return (
    <form action={action} className="admin-form">
      <div className="field">
        <label htmlFor="username">Administrator ID</label>
        <input id="username" name="username" type="text" autoComplete="username" required maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={400} />
      </div>
      <ErrorBox state={state} />
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Checking..." : "Continue"}
      </button>
      <p className="small muted">
        Sign-in requires a password and a separately enrolled authenticator. Errors are deliberately generic and repeated
        failures lock the account temporarily.
      </p>
    </form>
  );
}

export function BootstrapForm({ encryptionReady }: { encryptionReady: boolean }) {
  const [state, action, pending] = useActionState<AuthState | null, FormData>(bootstrapAction, null);
  return (
    <form action={action} className="admin-form">
      <div className="notice" data-tone="neutral">
        <strong>First-run bootstrap.</strong> No administrator exists yet. This form works once and requires the
        out-of-band <span className="mono">ADMIN_BOOTSTRAP_TOKEN</span> configured on the server. It is disabled as soon as
        an owner exists.
      </div>
      {!encryptionReady ? (
        <div className="form-message" data-tone="error">
          APP_ENCRYPTION_KEY is not configured, so authenticator enrolment cannot work. Set it before bootstrapping.
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="token">Bootstrap token</label>
        <input id="token" name="token" type="password" required autoComplete="off" />
      </div>
      <div className="admin-grid">
        <div className="field">
          <label htmlFor="username">Administrator ID</label>
          <input id="username" name="username" type="text" required minLength={4} maxLength={40} autoComplete="username" />
        </div>
        <div className="field">
          <label htmlFor="displayName">Display name</label>
          <input id="displayName" name="displayName" type="text" required maxLength={120} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="email">Email (optional)</label>
        <input id="email" name="email" type="email" maxLength={200} />
      </div>
      <div className="field">
        <label htmlFor="password">Password (minimum 14 characters, mixed case, number, symbol)</label>
        <input id="password" name="password" type="password" required minLength={14} autoComplete="new-password" />
      </div>
      <ErrorBox state={state} />
      <button className="btn" type="submit" disabled={pending || !encryptionReady}>
        {pending ? "Creating owner..." : "Create owner account"}
      </button>
    </form>
  );
}

export function MfaForm({ enrolled }: { enrolled: boolean }) {
  const [state, action, pending] = useActionState<AuthState | null, FormData>(mfaAction, null);
  const [mode, setMode] = useState<"totp" | "recovery">("totp");
  if (!enrolled) {
    return (
      <div className="form-message" data-tone="error">
        No authenticator is enrolled for this account. Use the setup step, or contact the security owner for the
        recovery procedure.
      </div>
    );
  }
  return (
    <form action={action} className="admin-form">
      <input type="hidden" name="mode" value={mode} />
      <div className="field">
        <label htmlFor="code">{mode === "totp" ? "Authenticator code (6 digits)" : "Recovery code"}</label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode={mode === "totp" ? "numeric" : "text"}
          autoComplete="one-time-code"
          required
          maxLength={20}
          autoFocus
        />
      </div>
      <ErrorBox state={state} />
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Verifying..." : "Verify and sign in"}
      </button>
      <button type="button" className="btn btn-secondary" onClick={() => setMode(mode === "totp" ? "recovery" : "totp")}>
        {mode === "totp" ? "Use a recovery code instead" : "Use authenticator code instead"}
      </button>
    </form>
  );
}

export function EnrolForm({ secret, uri }: { secret: string; uri: string }) {
  const [state, action, pending] = useActionState<AuthState | null, FormData>(confirmEnrolmentAction, null);

  if (state?.ok && state.recoveryCodes) {
    return (
      <div className="admin-card">
        <h2>Two-factor authentication is active</h2>
        <p>
          Store these recovery codes now. Each works once, is stored only as a hash, and is shown only on this screen.
          Without them, a lost authenticator requires the documented owner recovery procedure.
        </p>
        <div className="code-block">
          {state.recoveryCodes.map((code) => (
            <div key={code}>{code}</div>
          ))}
        </div>
        <p className="small muted">
          Do not email these codes through an untrusted service. Print them or store them in a password manager.
        </p>
        <Link className="btn" href="/rstmc">
          Continue to the control panel
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="admin-card">
        <h2>Enrol an authenticator</h2>
        <ol className="small" style={{ paddingLeft: "1.1rem" }}>
          <li>Open your authenticator app (TOTP, 6 digits, 30-second period).</li>
          <li>Scan this QR code, or enter the setup key manually.</li>
          <li>Enter the current code below to confirm enrolment.</li>
        </ol>
        <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start", flexWrap: "wrap", marginTop: "0.75rem" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/qr?data=${encodeURIComponent(uri)}`}
            alt="Authenticator enrolment QR code"
            width={180}
            height={180}
            style={{ border: "1px solid var(--line)", borderRadius: 8, background: "#fff" }}
          />
          <div>
            <p className="small muted" style={{ marginTop: 0 }}>Setup key (manual entry)</p>
            <code className="code-block" style={{ display: "inline-block" }}>{secret}</code>
            <p className="small muted" style={{ marginTop: "0.5rem", maxWidth: "34ch" }}>
              The key is encrypted at rest. It is never logged, never displayed again after enrolment, and cannot be
              retrieved by any support process.
            </p>
          </div>
        </div>
      </div>
      <form action={action} className="admin-card admin-form">
        <div className="field">
          <label htmlFor="enrol-code">Current code from the app</label>
          <input id="enrol-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} />
        </div>
        <ErrorBox state={state} />
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Confirming..." : "Confirm enrolment"}
        </button>
      </form>
    </>
  );
}
