"use client";

import { useActionState } from "react";

export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
  permanentId?: string;
}

/**
 * Small wrapper that gives every admin form consistent result feedback and a
 * pending state without duplicating client code. The action itself is a server
 * action: authorisation and validation happen there, never here.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  secondaryLabel,
  className = "admin-form",
  danger = false,
  confirmText,
}: {
  action: (prev: ActionState | null, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel: string;
  secondaryLabel?: string;
  className?: string;
  danger?: boolean;
  confirmText?: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState | null, FormData>(action, null);

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
    >
      {children}
      {state?.error ? (
        <div className="form-message" data-tone="error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state?.ok ? (
        <div className="form-message" data-tone="success" role="status">
          {state.message ?? "Saved."}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button className={danger ? "btn" : "btn"} type="submit" disabled={pending} style={danger ? { background: "var(--danger)", borderColor: "var(--danger)" } : undefined}>
          {pending ? "Working…" : submitLabel}
        </button>
        {secondaryLabel ? <span className="small muted" style={{ alignSelf: "center" }}>{secondaryLabel}</span> : null}
      </div>
    </form>
  );
}
