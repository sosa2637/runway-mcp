"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import styles from "./auth-form.module.scss";

type Props = { mode: "sign-in" | "sign-up" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const result = mode === "sign-up"
      ? await authClient.signUp.email({ name, email, password })
      : await authClient.signIn.email({ email, password });

    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Une erreur est survenue. Vérifiez vos informations.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      {mode === "sign-up" && (
        <label>Nom complet<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required minLength={2} /></label>
      )}
      <label>Adresse e-mail<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Mot de passe<input type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} required minLength={10} /></label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? "Veuillez patienter…" : mode === "sign-up" ? "Créer mon compte" : "Me connecter"}</button>
    </form>
  );
}
