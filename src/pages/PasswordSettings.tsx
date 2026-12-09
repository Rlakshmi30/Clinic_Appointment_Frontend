import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../hooks/useAuth";

function PasswordField({ name, label, hint, newPassword }: {
  name: string;
  label: string;
  hint?: string;
  newPassword?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return <div>
    <label htmlFor={name}>{label}</label>
    <div className="clinic-password">
      <input id={name} name={name} type={visible ? "text" : "password"} required
        minLength={newPassword ? 8 : undefined} maxLength={newPassword ? 72 : undefined}
        autoComplete={newPassword ? "new-password" : "current-password"} aria-describedby={hint ? name + "-hint" : undefined} />
      <button type="button" aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
    {hint && <small id={name + "-hint"}>{hint}</small>}
  </div>;
}

export default function PasswordSettings({ setup = false }: { setup?: boolean }) {
  const { changePassword } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const current = String(values.get("currentPassword") || "");
    const replacement = String(values.get("newPassword") || "");
    setError("");
    setMessage("");
    if (replacement !== values.get("confirmation")) return setError("New passwords must match.");
    if (replacement === current) return setError("Choose a password different from your current one.");
    if (new TextEncoder().encode(replacement).length > 72) return setError("Password must be at most 72 bytes.");
    setBusy(true);
    try {
      await changePassword(current, replacement);
      form.reset();
      if (setup) navigate("/dashboard", { replace: true });
      else setMessage("Password updated successfully.");
    } catch (err) {
      setError(axios.isAxiosError(err) ? err.response?.data?.error?.message || "Unable to update your password." : "Unable to update your password.");
    } finally {
      setBusy(false);
    }
  }

  return <main className={"clinic-password-page" + (setup ? " clinic-password-setup" : "")}>
    <div className="clinic-password-layout">
      <header className="clinic-heading">
        {setup && <span className="clinic-avatar mb-4"><LockKeyhole size={20} /></span>}
        <h1>{setup ? "Set your own password" : "Change password"}</h1>
        <p>{setup ? "Your clinic admin created a temporary password. Choose a new one to open your dashboard." : "Enter your current password, then choose a new one."}</p>
      </header>
      <form onSubmit={submit} className="clinic-password-form">
        <PasswordField name="currentPassword" label={setup ? "Temporary password" : "Current password"} />
        <PasswordField name="newPassword" label="New password" hint="At least 8 characters. Choose a password different from your current one." newPassword />
        <PasswordField name="confirmation" label="Confirm new password" newPassword />
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {message && <p role="status" className="text-green-800">{message}</p>}
        <div className="clinic-password-actions">
          {!setup && <Link className="clinic-secondary" to="/dashboard">Cancel</Link>}
          <button className="clinic-primary" disabled={busy}>{busy ? "Saving…" : setup ? "Set password and continue" : "Update password"}</button>
        </div>
      </form>
    </div>
  </main>;
}
