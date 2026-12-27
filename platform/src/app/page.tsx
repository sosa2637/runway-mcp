import Link from "next/link";
import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <main className={styles.page}>
      <div className={styles.ambient} aria-hidden="true" />
      <nav className={styles.nav}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark}>✳</span>
          <span>AI VIDEO <span className={styles.brandLight}>STUDIO</span></span>
        </Link>
        <div className={styles.navCenter}><span className={styles.liveDot} /> STUDIO CRÉATIF IA</div>
        <div className={styles.navActions}>
          <Link href="/sign-in">Connexion</Link>
          <Link className={styles.navButton} href="/sign-up">Créer un compte <span>↗</span></Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.kicker}><span>01</span> L'IMAGINATION, SANS FRONTIÈRES</div>
          <h1>Donnez forme<br />à l'<em>impossible.</em></h1>
          <p className={styles.lead}>Une idée suffit. Transformez vos mots en scènes cinématographiques, puis donnez vie à vos créations avec les meilleurs moteurs vidéo IA.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/sign-up">Entrer dans le studio <span>↗</span></Link>
            <Link className={styles.secondary} href="/sign-in">J'ai déjà un compte</Link>
          </div>
          <div className={styles.trust}><span className={styles.trustIcon}>✳</span><span>Accès gratuit au studio de prompts</span><i /> <span>Aucun abonnement requis</span></div>
        </div>

        <div className={styles.artwork} aria-label="Composition abstraite évoquant une scène vidéo cinématographique">
          <div className={styles.artTop}><span>VISUAL ENGINE / 001</span><span>16:9&nbsp; — &nbsp;4K LOOK</span></div>
          <div className={styles.artScene}>
            <div className={styles.sun} />
            <div className={styles.horizon} />
            <div className={`${styles.arch} ${styles.archOne}`} />
            <div className={`${styles.arch} ${styles.archTwo}`} />
            <div className={`${styles.orbit} ${styles.orbitOne}`} />
            <div className={`${styles.orbit} ${styles.orbitTwo}`} />
            <div className={styles.sceneGrain} />
            <div className={styles.playMark}>↗</div>
          </div>
          <div className={styles.artBottom}><div><span className={styles.artLabel}>UNE IDÉE. MILLE VISIONS.</span><strong>Imagine · Compose · Crée</strong></div><span className={styles.artIndex}>01 / 03</span></div>
          <div className={styles.artFloat}><span>✦</span><div><small>POWERED BY AI</small><strong>Creative intelligence</strong></div></div>
        </div>
      </section>

      <section className={styles.marquee} aria-label="Fonctionnalités">
        <span>DU TEXTE À L'IMAGE EN MOUVEMENT</span><i>✳</i><span>UNE INTERFACE</span><i>✳</i><span>PLUSIEURS MOTEURS IA</span><i>✳</i><span>VOTRE VISION</span>
      </section>

      <section className={styles.features}>
        <div className={styles.sectionIntro}><span className={styles.kicker}><span>02</span> LE STUDIO</span><h2>La création vidéo,<br /><em>réinventée.</em></h2></div>
        <div className={styles.featureGrid}>
          <article className={styles.featureCard}><span className={styles.cardNo}>01 / PROMPT</span><div className={styles.featureGlyph}>✳</div><h3>De l'idée au scénario</h3><p>Votre intention devient un prompt précis, structuré et prêt pour la création vidéo.</p><span className={styles.cardArrow}>↗</span></article>
          <article className={styles.featureCard}><span className={styles.cardNo}>02 / MOTEURS</span><div className={styles.featureGlyph}>◉</div><h3>Plusieurs moteurs, un studio</h3><p>Une expérience unifiée pour orchestrer différents modèles de génération vidéo.</p><span className={styles.cardArrow}>↗</span></article>
          <article className={styles.featureCard}><span className={styles.cardNo}>03 / CONTRÔLE</span><div className={styles.featureGlyph}>⌁</div><h3>Gardez la maîtrise</h3><p>Suivez vos tâches, retrouvez vos créations et visualisez clairement les quotas disponibles.</p><span className={styles.cardArrow}>↗</span></article>
        </div>
      </section>

      <section className={styles.finalCta}><span className={styles.kicker}>VOTRE PROCHAINE SCÈNE COMMENCE ICI</span><h2>Et si votre prochaine idée<br /><em>devenait inoubliable ?</em></h2><Link className={styles.primary} href="/sign-up">Créer mon espace <span>↗</span></Link></section>
      <footer className={styles.footer}><Link className={styles.brand} href="/"><span className={styles.brandMark}>✳</span><span>AI VIDEO <span className={styles.brandLight}>STUDIO</span></span></Link><span>UNE NOUVELLE FAÇON DE CRÉER.</span><span>© 2026 AI VIDEO PLATFORM</span></footer>
    </main>
  );
}
