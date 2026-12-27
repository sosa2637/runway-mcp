import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import PromptStudio from "@/components/prompt-studio";
import GenerationHistory from "@/components/generation-history";\nimport ProviderStatus from "@/components/provider-status";
import styles from "./dashboard.module.scss";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  return <main className={styles.page}>
    <header><Link href="/" className={styles.brand}>AI Video Platform</Link><span>{session.user.email}</span></header>
    <section className={styles.workspace}>
      <span className={styles.eyebrow}>ESPACE PERSONNEL</span>
      <h1>Votre espace de création.</h1>
      <p>Donnez forme à vos idées. Composez un prompt, explorez une direction visuelle et préparez votre prochaine création vidéo.</p>
      <div className={styles.status}><span /> STUDIO DISPONIBLE · SESSION SÉCURISÉE</div>
      <PromptStudio runwayEnabled={process.env.RUNWAY_GENERATION_ENABLED === "true"} />
      <GenerationHistory />\n      <ProviderStatus />
    </section>
  </main>;
}
