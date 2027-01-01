"use client";

import { useId, useState } from "react";
import { PASSWORD_MAX } from "@repo/shared";

/**
 * A password input with a Show/Hide toggle. autoComplete: "current-password" to log in, "new-password" to set one.
 * The label names only the input; the toggle and hint sit outside it so screen readers don't read them as part of the name.
 */
export function PasswordField({
  label = "Password",
  value,
  onChange,
  autoComplete,
  hint,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();
  const hintId = useId();
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <span className="password-field">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={PASSWORD_MAX}
          aria-describedby={hint ? hintId : undefined}
          required
        />
        {/* One state mechanism: the name itself says what tapping does ("Show password" / "Hide password"). */}
        <button type="button" className="button link toggle" onClick={() => setVisible((v) => !v)}>
          {visible ? "Hide" : "Show"}
          <span className="visually-hidden"> password</span>
        </button>
      </span>
      {hint && (
        <span id={hintId} className="card-meta">
          {hint}
        </span>
      )}
    </div>
  );
}
