"use client";
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { Field, Problem, useAction } from "./ui";

// A button that lets the admin set a new password for a staff member or doctor
export default function ResetPassword({ userId, name, email, onDone }) {
  const dialog = useRef(null);
  const [password, setPassword] = useState("");
  const { busy, error, run, setError } = useAction();
  const open = () => { setPassword(""); setError(null); dialog.current.showModal(); };
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/admin/users/${userId}/password`, { password });
      dialog.current.close();
      onDone(name);
    });
  };
  return (
    <>
      <button className="btn plain" onClick={open}>Reset password</button>
      <dialog ref={dialog} onClose={() => setPassword("")} aria-label={`Reset password for ${name}`} style={{ margin: "auto", padding: "1.5rem", width: "min(440px, 92vw)", border: "1px solid var(--line)", borderRadius: 6 }}>
        <form onSubmit={save}>
          <h2>Reset password</h2>
          <p style={{ margin: ".5rem 0 1rem" }}>For <strong>{name}</strong>, {email}. They are logged out at once. Ask them to change this password after they log in.</p>
          <Problem error={error} />
          <Field label="New password (at least 8 characters)"><input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <div className="row" style={{ marginTop: "1.25rem" }}><button className="btn" disabled={busy}>Save new password</button><button type="button" className="btn plain" onClick={() => dialog.current.close()}>Cancel</button></div>
        </form>
      </dialog>
    </>
  );
}
