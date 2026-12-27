"use client";

import { useEffect, useState } from "react";
import styles from "./generation-history.module.scss";

type Generation = {
  id: string;
  prompt: string;
  status: string;
  requestedModel: string | null;
  providerKey: string | null;
  outputUrl: string | null;
  createdAt: string;
  errorMessage: string | null;
};

export default function GenerationHistory() {
  const [items, setItems] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/generations/history", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Historique indisponible.");
        return response.json();
      })
      .then(data => { if (active) setItems(data.generations ?? []); })
      .catch(() => { if (active) setItems([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className={styles.history}>
    <div className={styles.heading}>
      <div><span>VOTRE BIBLIOTHÈQUE</span><h2>Historique des créations</h2></div>
      <button type="button" onClick={() => {
        setLoading(true);
        fetch("/api/generations/history", { cache: "no-store" })
          .then(response => response.json())
          .then(data => setItems(data.generations ?? []))
          .finally(() => setLoading(false));
      }}>Actualiser</button>
    </div>
    {loading ? <p>Chargement de votre historique…</p> : items.length === 0 ? <p>Vos vidéos générées apparaîtront ici.</p> : (
      <div className={styles.list}>
        {items.map(item => <article className={styles.item} key={item.id}>
          <div className={styles.meta}>
            <strong>{item.requestedModel || item.providerKey || "Création vidéo"}</strong>
            <span>{new Date(item.createdAt).toLocaleString("fr-FR")} · {item.status}</span>
          </div>
          <p>{item.prompt}</p>
          {item.outputUrl && <div className={styles.media}>
            <video controls playsInline preload="metadata" src={item.outputUrl} />
            <a href={item.outputUrl + "?download=1"}>Télécharger le MP4</a>
          </div>}
          {item.errorMessage && <small>{item.errorMessage}</small>}
        </article>)}
      </div>
    )}
  </section>;
}
