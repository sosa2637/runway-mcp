"use client";

import { useState } from "react";
import styles from "./prompt-studio.module.scss";

type PromptStyle = "cinematic" | "realistic" | "anime" | "documentary" | "commercial" | "3d";

const styleLabels: Record<PromptStyle, string> = {
  cinematic: "Cinématographique",
  realistic: "Réaliste",
  anime: "Anime",
  documentary: "Documentaire",
  commercial: "Publicité",
  "3d": "Animation 3D"
};

export default function PromptStudio() {
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState<PromptStyle>("cinematic");
  const [ratio, setRatio] = useState("16:9");
  const [duration, setDuration] = useState("5");
  const [language, setLanguage] = useState("fr");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generatePrompt() {
    setError("");
    setCopied(false);
    setLoading(true);
    try {
      const response = await fetch("/api/prompts/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, style, ratio, duration: Number(duration), language })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "La génération a échoué.");
      setPrompt(data.prompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  async function copyPrompt() {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setError("La copie automatique a échoué. Sélectionnez le texte pour le copier.");
    }
  }

  return (
    <section className={styles.studio}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.eyebrow}>PROMPT STUDIO</span>
          <h2>De l’idée au prompt vidéo.</h2>
          <p>Expliquez votre scène avec vos mots. L’assistant la transforme en instructions visuelles détaillées.</p>
        </div>
        <span className={styles.step}>01 / 02</span>
      </div>

      <label className={styles.fieldLabel} htmlFor="video-idea">Votre idée</label>
      <textarea
        id="video-idea"
        value={idea}
        onChange={(event) => setIdea(event.target.value)}
        maxLength={4000}
        placeholder="Ex. : Une jeune femme traverse un marché africain au lever du soleil. La caméra la suit entre les étals colorés, avec une lumière dorée et une ambiance vivante..."
        rows={6}
      />
      <div className={styles.counter}>{idea.length} / 4 000 caractères</div>

      <div className={styles.options}>
        <label>
          <span className={styles.fieldLabel}>Style visuel</span>
          <select value={style} onChange={(event) => setStyle(event.target.value as PromptStyle)}>
            {Object.entries(styleLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <label>
          <span className={styles.fieldLabel}>Format</span>
          <select value={ratio} onChange={(event) => setRatio(event.target.value)}>
            <option value="16:9">Paysage · 16:9</option>
            <option value="9:16">Portrait · 9:16</option>
            <option value="1:1">Carré · 1:1</option>
          </select>
        </label>
        <label>
          <span className={styles.fieldLabel}>Durée cible</span>
          <select value={duration} onChange={(event) => setDuration(event.target.value)}>
            <option value="5">5 secondes</option>
            <option value="10">10 secondes</option>
          </select>
        </label>
        <label>
          <span className={styles.fieldLabel}>Langue du prompt</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="fr">Français</option>
            <option value="en">Anglais</option>
          </select>
        </label>
      </div>

      <button className={styles.generate} type="button" onClick={generatePrompt} disabled={loading || idea.trim().length < 10}>
        {loading ? "Création du prompt..." : "✦ Générer mon prompt"}
      </button>
      {error && <p className={styles.error} role="alert">{error}</p>}

      {prompt && (
        <div className={styles.result}>
          <div className={styles.resultHeader}>
            <div><span className={styles.eyebrow}>RÉSULTAT</span><h3>Votre prompt optimisé</h3></div>
            <button type="button" onClick={copyPrompt}>{copied ? "Copié ✓" : "Copier le prompt"}</button>
          </div>
          <textarea aria-label="Prompt optimisé modifiable" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={10} />
          <p>Vous pouvez modifier ce prompt avant de l’utiliser. La génération vidéo sera reliée aux moteurs disponibles dans une prochaine étape.</p>
        </div>
      )}
      <p className={styles.disclaimer}>La création du prompt utilise le service IA configuré par la plateforme. La génération d’une vidéo n’est pas déclenchée ici et peut dépendre de quotas fournisseurs distincts.</p>
    </section>
  );
}
