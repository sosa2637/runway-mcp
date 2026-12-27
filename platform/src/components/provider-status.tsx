"use client";

import { useEffect, useState } from "react";
import styles from "./provider-status.module.scss";

type Provider = { id: string; name: string; category: string; configured: boolean; integration: string; enabled: boolean };

export default function ProviderStatus() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/providers/registry", { cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error("Impossible de charger les fournisseurs."); return r.json(); })
      .then(data => setProviders(data.providers || []))
      .catch(e => setError(e instanceof Error ? e.message : "Erreur réseau."));
  }, []);
  return <section className={styles.panel}>
    <div className={styles.heading}><span>ÉCOSYSTÈME IA</span><h2>Fournisseurs connectés</h2><p>Les clés restent côté serveur. Un fournisseur non configuré n'est jamais appelé.</p></div>
    {error && <p role="alert">{error}</p>}
    <div className={styles.grid}>
      {providers.map(p => <article key={p.id} className={styles.card}>
        <div className={styles.top}><strong>{p.name}</strong><span className={p.configured ? styles.ready : styles.missing}>{p.configured ? "Clé configurée" : "À configurer"}</span></div>
        <small>{p.category} · {p.integration}</small>
        <span>{p.enabled ? "Disponible" : p.configured ? "Connecté, activation en attente" : "En attente de clé API"}</span>
      </article>)}
    </div>
  </section>;
}
