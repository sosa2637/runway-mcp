import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import styles from "./dashboard.module.scss";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  return <main className={styles.page}>
    <header><Link href="/" className={styles.brand}>AI Video Platform</Link><span>{session.user.email}</span></header>
    <section>
      <span className={styles.eyebrow}>ESPACE PERSONNEL</span>
      <h1>Bonjour {session.user.name}.</h1>
      <p>Votre compte est prêt. Le moteur de génération vidéo sera activé après la configuration des fournisseurs et des quotas.</p>
      <div className={styles.status}><span /> Compte connecté · Génération en préparation</div>
    </section>
  </main>;
}
