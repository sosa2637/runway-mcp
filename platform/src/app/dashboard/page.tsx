import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import PromptStudio from "@/components/prompt-studio";
import styles from "./dashboard.module.scss";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  return <main className={styles.page}>
    <header><Link href="/" className={styles.brand}>AI Video Platform</Link><span>{session.user.email}</span></header>
    <section className={styles.workspace}>
      <span className={styles.eyebrow}>ESPACE PERSONNEL</span>
      <h1>Bonjour {session.user.name}.</h1>
      <p>Décrivez votre idée directement ici. Vous n’avez pas besoin d’ouvrir ChatGPT ou Claude pour préparer votre prompt vidéo.</p>
      <div className={styles.status}><span /> Compte connecté · Studio de prompts disponible</div>
      <PromptStudio />
    </section>
  </main>;
}
