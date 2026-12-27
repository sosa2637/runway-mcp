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

export default function PromptStudio({ runwayEnabled = false }: { runwayEnabled?: boolean }) {
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState<PromptStyle>("cinematic");
  const [ratio, setRatio] = useState("16:9");
  const [duration, setDuration] = useState("5");
  const [language, setLanguage] = useState("fr");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [videoModel, setVideoModel] = useState("gen4.5");
  const [generationMode, setGenerationMode] = useState<"simulation" | "runway" | "magic-hour" | "dreamina" | "viggle" | "google-omni">("simulation");
  const [runwayConfirmed, setRunwayConfirmed] = useState(false);
  const [magicHourConfirmed, setMagicHourConfirmed] = useState(false);
  const [dreaminaConfirmed, setDreaminaConfirmed] = useState(false);
  const [viggleConfirmed, setViggleConfirmed] = useState(false);
  const [googleOmniConfirmed, setGoogleOmniConfirmed] = useState(false);
  const [generationProvider, setGenerationProvider] = useState<"runway" | "magic-hour" | "simulation" | "dreamina" | "viggle" | "google-omni">("simulation");
  const [isSimulation, setIsSimulation] = useState(false);
  const [generationId, setGenerationId] = useState("");
  const [generationStatus, setGenerationStatus] = useState("");
  const [generationUrl, setGenerationUrl] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [generationLoading, setGenerationLoading] = useState(false);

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

  async function startVideoGeneration() {
    if (!prompt || prompt.trim().length > 2000) {
      setGenerationError("Le prompt doit contenir au maximum 2 000 caractères.");
      return;
    }
    if (generationMode === "runway" && (!runwayEnabled || !runwayConfirmed)) {
      setGenerationError("Confirmez l’utilisation de crédits Runway avant de lancer la génération.");
      return;
    }

    if (generationMode === "dreamina" && !dreaminaConfirmed) {
      setGenerationError("Confirmez que BytePlus peut facturer cette génération Seedance.");
      return;
    }

    if (generationMode === "viggle" && !viggleConfirmed) {
      setGenerationError("Confirmez la facturation Viggle avant de lancer la génération.");
      return;
    }

    if (generationMode === "google-omni" && !googleOmniConfirmed) {
      setGenerationError("Confirmez que cette génération Google peut être facturée.");
      return;
    }

    if (generationMode === "magic-hour" && !magicHourConfirmed) {
      setGenerationError("Confirmez explicitement le coût estimé avant de lancer Magic Hour.");
      return;
    }

    setGenerationLoading(true);
    setGenerationError("");
    setGenerationUrl("");
    setGenerationStatus("");
    setIsSimulation(generationMode === "simulation");
    try {
      const isMagicHour = generationMode === "magic-hour";
      const isDreamina = generationMode === "dreamina";
      const isViggle = generationMode === "viggle";
      const isGoogleOmni = generationMode === "google-omni";
      const response = await fetch(isMagicHour ? "/api/providers/magic-hour/generate" : isDreamina ? "/api/providers/dreamina/generate" : isViggle ? "/api/providers/viggle/generate" : isGoogleOmni ? "/api/providers/google-omni/generate" : "/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isMagicHour ? { prompt, ratio, confirmCredits: magicHourConfirmed } : isDreamina ? { prompt, ratio, duration: Number(duration), confirmCredits: dreaminaConfirmed } : isViggle ? { prompt, duration: Number(duration), confirmCredits: viggleConfirmed } : isGoogleOmni ? { prompt, duration: 8, ratio, resolution: "720p", confirmCredits: googleOmniConfirmed } : { prompt, model: videoModel, ratio, duration: Number(duration), mode: generationMode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de lancer la génération.");
      setGenerationId(data.generation.id);
      setGenerationProvider(isMagicHour ? "magic-hour" : generationMode);
      setGenerationStatus(data.generation.status);
      setIsSimulation(Boolean(data.generation.simulation));
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setGenerationLoading(false);
    }
  }

  async function refreshGeneration() {
    if (!generationId) return;
    setGenerationError("");
    try {
      const response = await fetch(generationProvider === "magic-hour" ? `/api/providers/magic-hour/projects/${generationId}` : generationProvider === "dreamina" ? `/api/providers/dreamina/projects/${generationId}` : generationProvider === "viggle" ? `/api/providers/viggle/projects/${generationId}` : generationProvider === "google-omni" ? `/api/providers/google-omni/projects/${generationId}` : `/api/generations/${generationId}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Impossible de récupérer le statut.");
      setGenerationStatus(data.generation.status);
      setGenerationUrl(data.generation.outputUrl || "");
      if (data.warning) setGenerationError(data.warning);
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : "Actualisation impossible.");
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
          <p>Vous pouvez modifier ce prompt avant de l’utiliser. La génération réelle est momentanément suspendue ; le mode simulation reste disponible.</p>
          <div className={styles.videoLaunch}>
            <label>
              <span className={styles.fieldLabel}>Mode de génération</span>
              <select value={generationMode} onChange={(event) => { setGenerationMode(event.target.value as "simulation" | "runway" | "magic-hour" | "dreamina" | "viggle" | "google-omni"); setRunwayConfirmed(false); setMagicHourConfirmed(false); setDreaminaConfirmed(false); setViggleConfirmed(false); setGoogleOmniConfirmed(false); setGenerationError(""); }}>
                <option value="simulation">Simulation · gratuit</option>
                <option value="magic-hour">Magic Hour · LTX-2.5 · 5 s · 480p</option>
                <option value="dreamina">Dreamina · Seedance 2.6</option>
                <option value="viggle">Viggle H3 · vidéo avec audio</option>
                <option value="google-omni">Google Omni 1.2 Flash · 8 s · 720p</option>
                <option value="runway" disabled={!runwayEnabled}>Runway · {runwayEnabled ? "crédits requis" : "temporairement indisponible"}</option>
              </select>
            </label>
            {runwayEnabled && <label>
              <span className={styles.fieldLabel}>Moteur vidéo</span>
              <select value={videoModel} onChange={(event) => setVideoModel(event.target.value)}>
                <option value="gen4.5">Runway Gen-4.5</option>
                <option value="veo3.1">Veo 3.1</option>
                <option value="veo3.1_fast">Veo 3.1 Fast</option>
              </select>
            </label>}
            {generationMode === "google-omni" && (
              <label className={styles.runwayConsent}>
                <input type="checkbox" checked={googleOmniConfirmed} onChange={(event) => setGoogleOmniConfirmed(event.target.checked)} />
                <span>Je confirme que Google peut facturer cette génération vidéo (8 secondes, 720p). Aucun rendu ne sera lancé sans cette confirmation.</span>
              </label>
            )}
            {generationMode === "viggle" && (
              <label className={styles.runwayConsent}>
                <input type="checkbox" checked={viggleConfirmed} onChange={(event) => setViggleConfirmed(event.target.checked)} />
                <span>Je confirme la génération Viggle H3. Le tarif dépend de la durée et de la qualité ; l’API utilise des crédits payants.</span>
              </label>
            )}
            {generationMode === "dreamina" && (
              <label className={styles.runwayConsent}>
                <input type="checkbox" checked={dreaminaConfirmed} onChange={(event) => setDreaminaConfirmed(event.target.checked)} />
                <span>Je confirme le lancement d’une génération Dreamina/Seedance. BytePlus peut facturer cette tâche selon le modèle et la durée ; aucun tarif n’est estimé ici.</span>
              </label>
            )}
            {generationMode === "magic-hour" && (
              <label className={styles.runwayConsent}>
                <input type="checkbox" checked={magicHourConfirmed} onChange={(event) => setMagicHourConfirmed(event.target.checked)} />
                <span>Je confirme le lancement d’une génération Magic Hour LTX-2.5 de 5 secondes en 480p. Des crédits seront débités après vérification du solde et du coût estimé.</span>
              </label>
            )}
            {generationMode === "runway" && runwayEnabled && (
              <label className={styles.runwayConsent}>
                <input type="checkbox" checked={runwayConfirmed} onChange={(event) => setRunwayConfirmed(event.target.checked)} />
                <span>Je confirme que cette génération peut consommer des crédits Runway.</span>
              </label>
            )}
            <button className={styles.generate} type="button" onClick={startVideoGeneration} disabled={generationLoading || prompt.trim().length === 0 || prompt.trim().length > 2000 || (generationMode === "runway" && (!runwayEnabled || !runwayConfirmed)) || (generationMode === "magic-hour" && !magicHourConfirmed) || (generationMode === "dreamina" && !dreaminaConfirmed) || (generationMode === "viggle" && !viggleConfirmed) || (generationMode === "google-omni" && !googleOmniConfirmed)}>
              {generationLoading ? "Traitement..." : generationMode === "simulation" ? "Tester sans crédits" : generationMode === "magic-hour" ? "Lancer avec Magic Hour" : generationMode === "dreamina" ? "Lancer avec Dreamina" : generationMode === "viggle" ? "Lancer avec Viggle" : generationMode === "google-omni" ? "Générer avec Google Omni" : "Lancer la génération vidéo"}
            </button>
          </div>
          {prompt.trim().length > 2000 && <p className={styles.error}>Prompt trop long (2 000 caractères maximum).</p>}
          {generationId && (
            <div className={styles.generationStatus}>
              <strong>{isSimulation ? "Simulation terminée" : "Génération " + (generationStatus || "en cours")}</strong>
              <span>Référence : {generationId}</span>
              {isSimulation
                ? <span>Parcours testé avec succès. Aucun appel Runway, aucun crédit consommé et aucune vidéo réelle créée.</span>
                : <button type="button" onClick={refreshGeneration}>Actualiser le statut</button>}
              {generationUrl && <><video className={styles.videoPreview} controls playsInline src={generationUrl} /><a href={generationUrl + "?download=1"}>Télécharger le MP4</a></>}
            </div>
          )}
          {generationError && <p className={styles.error} role="alert">{generationError}</p>}
        </div>
      )}
      <p className={styles.disclaimer}>La création du prompt utilise le service IA configuré par la plateforme. La génération d’une vidéo n’est pas déclenchée ici et peut dépendre de quotas fournisseurs distincts.</p>
    </section>
  );
}
