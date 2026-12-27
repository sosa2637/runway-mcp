import Link from "next/link";
import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <nav className={styles.nav}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandIcon}>✳</span>
          <span>AI VIDEO<span className={styles.brandMuted}>.STUDIO</span></span>
        </Link>
        <div className={styles.navLinks}>
          <a href="#studio">Le studio</a><a href="#workflow">Comment ça marche</a><a href="#engines">Les moteurs IA</a>
        </div>
        <div className={styles.navActions}>
          <Link className={styles.login} href="/sign-in">Connexion</Link>
          <Link className={styles.navCta} href="/sign-up">Commencer <span>↗</span></Link>
        </div>
      </nav>

      <section className={styles.hero} id="studio">
        <div className={styles.heroText}>
          <div className={styles.eyebrow}><span className={styles.pulse} /> LE STUDIO DE CRÉATION VIDÉO IA</div>
          <h1>Vos idées.<br/>Votre vision.<br/><em>En mouvement.</em></h1>
          <p className={styles.lead}>Passez d'une simple idée à une scène cinématographique. Imaginez, composez et générez vos vidéos depuis un seul espace créatif.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primary} href="/sign-up">Créer ma première vidéo <span>↗</span></Link>
            <Link className={styles.secondary} href="/sign-in">J'ai déjà un compte</Link>
          </div>
          <div className={styles.proof}><span>✦</span> Un espace pour explorer plusieurs moteurs IA <i/> <span>✦</span> Vos créations réunies au même endroit</div>
        </div>

        <div className={styles.product} aria-label="Aperçu de l'espace de création vidéo">
          <div className={styles.productBar}>
            <div className={styles.productBrand}><span>✳</span> CREATIVE WORKSPACE</div>
            <div className={styles.windowDots}><i/><i/><i/></div>
            <span className={styles.productStatus}><b/> STUDIO EN LIGNE</span>
          </div>
          <div className={styles.productBody}>
            <aside className={styles.sideNav}>
              <span className={styles.sideActive}>✳ <small>Studio</small></span>
              <span>▧ <small>Mes vidéos</small></span>
              <span>◈ <small>Mes projets</small></span>
              <span>⌘ <small>Historique</small></span>
              <div className={styles.sideBottom}>?</div>
            </aside>
            <div className={styles.workspace}>
              <div className={styles.workspaceHead}><div><small>ESPACE CRÉATIF / 01</small><strong>Que souhaitez-vous créer ?</strong></div><span className={styles.avatar}>L</span></div>
              <div className={styles.promptBox}>
                <span className={styles.promptLabel}>VOTRE PROMPT</span>
                <p>Une voiture futuriste traverse une ville lumineuse sous la pluie, ambiance cinématographique, travelling dynamique...</p>
                <div className={styles.promptFoot}><span>✦ Assistant de prompt IA</span><span>↗</span></div>
              </div>
              <div className={styles.settingsRow}><span>FORMAT <b>16:9 ▾</b></span><span>DURÉE <b>8 secondes ▾</b></span><span>QUALITÉ <b>HD ▾</b></span></div>
              <div className={styles.engineHead}><span>MOTEUR DE GÉNÉRATION</span><small>Choisissez votre modèle</small></div>
              <div className={styles.engines}>
                <span className={styles.engineSelected}><i>✦</i> Google AI <b>✓</b></span>
                <span><i>◉</i> Runway</span><span><i>✳</i> Magic Hour</span>
              </div>
              <div className={styles.generateRow}><span><b/> Prêt à générer</span><span className={styles.generateButton}>Générer la vidéo&nbsp; ↗</span></div>
            </div>
          </div>
          <div className={styles.productCaption}><span>UNE INTERFACE. PLUSIEURS POSSIBILITÉS.</span><span>APERÇU DU STUDIO <b>01 / 03</b></span></div>
          <div className={styles.floatingTag}><span>✦</span><div><small>POWERED BY AI</small><b>Votre imagination, amplifiée.</b></div></div>
        </div>
      </section>

      <section className={styles.stats}>
        <div><strong>01</strong><span>Un seul espace de création</span></div><i/>
        <div><strong>∞</strong><span>Des idées à explorer</span></div><i/>
        <div><strong>IA</strong><span>Des moteurs spécialisés</span></div><i/>
        <div><strong>HD</strong><span>Des vidéos à donner vie</span></div>
      </section>

      <section className={styles.workflow} id="workflow">
        <div className={styles.sectionHeading}><div><span className={styles.sectionLabel}>VOTRE PROCESSUS CRÉATIF</span><h2>De l'idée à l'écran.<br/><em>Sans détour.</em></h2></div><p>Tout ce qu'il faut pour transformer une intention en création visuelle, dans une expérience simple et fluide.</p></div>
        <div className={styles.steps}>
          <article><span className={styles.stepNo}>01 / IMAGINER</span><div className={styles.stepIcon}>✧</div><h3>Décrivez votre idée</h3><p>Écrivez librement. L'assistant vous aide à construire un prompt clair et cinématographique.</p><span className={styles.stepArrow}>↗</span></article>
          <article><span className={styles.stepNo}>02 / COMPOSER</span><div className={styles.stepIcon}>◈</div><h3>Choisissez votre moteur</h3><p>Sélectionnez le modèle adapté à votre intention, au format et au rendu souhaités.</p><span className={styles.stepArrow}>↗</span></article>
          <article><span className={styles.stepNo}>03 / CRÉER</span><div className={styles.stepIcon}>▶</div><h3>Donnez vie à la scène</h3><p>Lancez votre génération, suivez son évolution et retrouvez vos créations dans votre espace.</p><span className={styles.stepArrow}>↗</span></article>
        </div>
      </section>

      <section className={styles.enginesSection} id="engines">
        <div><span className={styles.sectionLabel}>UN ÉCOSYSTÈME EN ÉVOLUTION</span><h2>Plusieurs moteurs.<br/><em>Une seule destination.</em></h2></div>
        <p>Retrouvez vos outils de création dans un studio unifié. Les modèles disponibles évoluent au fil des intégrations.</p>
        <div className={styles.enginePills}><span>✦ Google AI</span><span>◉ Runway</span><span>✳ Magic Hour</span><span>◈ Dreamina</span><span>✧ Viggle</span></div>
      </section>

      <section className={styles.cta}>
        <span className={styles.sectionLabel}>VOTRE HISTOIRE COMMENCE ICI</span>
        <h2>La prochaine scène<br/><em>n'attend que vous.</em></h2>
        <Link className={styles.primary} href="/sign-up">Entrer dans le studio <span>↗</span></Link>
      </section>
      <footer className={styles.footer}><Link className={styles.brand} href="/"><span className={styles.brandIcon}>✳</span><span>AI VIDEO<span className={styles.brandMuted}>.STUDIO</span></span></Link><span>IMAGINE. COMPOSE. CRÉE.</span><span>© 2026 AI VIDEO STUDIO</span></footer>
    </main>
  );
}
