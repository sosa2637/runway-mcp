import Link from "next/link";
import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <Link className={styles.brand} href="/">AI Video Platform</Link>
        <div className={styles.navActions}>
          <Link href="/sign-in">Connexion</Link>
          <Link className={styles.navButton} href="/sign-up">Créer un compte</Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <span className={styles.eyebrow}>UN SEUL ESPACE · PLUSIEURS MOTEURS IA</span>
        <h1>Vos idées prennent<br /><span>vie en vidéo.</span></h1>
        <p>Décrivez une scène. Notre plateforme vous aidera à trouver un moteur vidéo compatible et disponible.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/sign-up">Commencer gratuitement</Link>
          <Link className={styles.secondary} href="/sign-in">J'ai déjà un compte</Link>
        </div>
        <div className={styles.note}>Compte obligatoire · Aucun paiement utilisateur · Générations selon les quotas disponibles</div>
      </section>

      <section className={styles.features}>
        <article><span>01</span><h2>Un prompt, plusieurs moteurs</h2><p>Une interface commune pour connecter différents fournisseurs vidéo.</p></article>
        <article><span>02</span><h2>Suivi transparent</h2><p>Consultez le statut de vos générations et retrouvez vos résultats.</p></article>
        <article><span>03</span><h2>Vos assistants aussi</h2><p>À terme, lancez et suivez vos générations depuis ChatGPT et Claude.</p></article>
      </section>
      <footer>AI Video Platform · Prototype technique en construction</footer>
    </main>
  );
}
