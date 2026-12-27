"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";

type Model = {
  id: string; modelKey: string; displayName: string; enabled: boolean;
  supportsTextToVideo: boolean; supportsImageToVideo: boolean;
};
type Provider = { id: string; key: string; displayName: string; enabled: boolean; models: Model[] };
type Rule = {
  id: string; durationSeconds: number; resolution: string; currency: string;
  estimatedCost: string; creditPrice: number; marginPercent: string; active: boolean;
  providerModel: { modelKey: string; displayName: string; provider: { key: string; displayName: string; enabled: boolean } };
};

export default function AdminPricingPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [providerModelId, setProviderModelId] = useState("");
  const [durationSeconds, setDurationSeconds] = useState("5");
  const [resolution, setResolution] = useState("720P");
  const [currency, setCurrency] = useState("USD");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [creditPrice, setCreditPrice] = useState("10");
  const [marginPercent, setMarginPercent] = useState("30");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);

  async function load() {
    setBusy(true);
    try {
      const [p, r] = await Promise.all([
        fetch("/api/admin/providers", { cache: "no-store" }),
        fetch("/api/admin/pricing-rules", { cache: "no-store" })
      ]);
      const pd = await p.json();
      const rd = await r.json();
      if (!p.ok) throw new Error(pd.error || "Impossible de charger les fournisseurs.");
      if (!r.ok) throw new Error(rd.error || "Impossible de charger les tarifs.");
      setProviders(pd.providers || []);
      setRules(rd.rules || []);
      const first = (pd.providers || []).flatMap((item: Provider) => item.models.filter((model) => model.enabled && item.enabled))[0];
      if (first) setProviderModelId((current) => current || first.id);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur de chargement.");
    } finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/pricing-rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerModelId, durationSeconds: Number(durationSeconds), resolution, currency, estimatedCost: Number(estimatedCost), creditPrice: Number(creditPrice), marginPercent: Number(marginPercent) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible d'enregistrer le tarif.");
      setMessage("Tarif enregistré.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur d'enregistrement.");
      setBusy(false);
    }
  }

  const models = providers.flatMap((provider) => provider.models.filter((model) => provider.enabled && model.enabled).map((model) => ({ ...model, providerName: provider.displayName })));

  return (
    <main style={{ minHeight: "100vh", background: "#0b0d12", color: "#f5f5f5", padding: "40px 6vw", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1050, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#aaa", textDecoration: "none" }}>← Retour au studio</Link>
        <p style={{ color: "#9b8cff", letterSpacing: 3, fontSize: 12, marginTop: 38 }}>ADMINISTRATION</p>
        <h1 style={{ fontSize: "clamp(30px,5vw,48px)", margin: "8px 0" }}>Tarification des générations</h1>
        <p style={{ color: "#a7a9b2", marginBottom: 28 }}>Définissez les crédits nécessaires selon le modèle, la durée et la résolution. Les coûts doivent être vérifiés auprès du fournisseur.</p>

        {message && <p role="status" style={{ padding: 14, border: "1px solid #383d4b", borderRadius: 10 }}>{message}</p>}

        <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, background: "#171a23", border: "1px solid #292d3a", borderRadius: 16, padding: 22 }}>
          <label>Modèle<select required value={providerModelId} onChange={(e) => setProviderModelId(e.target.value)} style={field}>
            <option value="">Sélectionner un modèle</option>
            {models.map((model) => <option key={model.id} value={model.id}>{model.providerName} — {model.displayName}</option>)}
          </select></label>
          <label>Durée (secondes)<input required type="number" min="1" max="600" value={durationSeconds} onChange={(e) => setDurationSeconds(e.target.value)} style={field} /></label>
          <label>Résolution<select value={resolution} onChange={(e) => setResolution(e.target.value)} style={field}><option>480P</option><option>720P</option><option>1080P</option><option>4K</option></select></label>
          <label>Devise du coût<select value={currency} onChange={(e) => setCurrency(e.target.value)} style={field}><option>USD</option><option>EUR</option><option>XAF</option><option>CAD</option></select></label>
          <label>Coût fournisseur estimé<input required type="number" min="0" step="0.000001" value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} placeholder="Coût réel par génération" style={field} /></label>
          <label>Prix en crédits<input required type="number" min="1" step="1" value={creditPrice} onChange={(e) => setCreditPrice(e.target.value)} style={field} /></label>
          <label>Marge (%)<input required type="number" min="0" max="1000" step="0.01" value={marginPercent} onChange={(e) => setMarginPercent(e.target.value)} style={field} /></label>
          <div style={{ display: "flex", alignItems: "end" }}><button disabled={busy || !providerModelId || !estimatedCost} type="submit" style={{ ...button, opacity: busy ? .6 : 1 }}>{busy ? "Chargement…" : "Enregistrer le tarif"}</button></div>
        </form>

        <section style={{ marginTop: 36 }}>
          <h2>Tarifs configurés</h2>
          {rules.length === 0 ? <p style={{ color: "#a7a9b2" }}>Aucun tarif enregistré. La génération reste bloquée tant qu'aucun tarif actif n'est défini.</p> :
            <div style={{ overflowX: "auto", border: "1px solid #292d3a", borderRadius: 12 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
                <thead><tr>{["Fournisseur / modèle", "Durée", "Résolution", "Coût", "Crédits", "Marge", "État"].map((label) => <th key={label} style={cell}>{label}</th>)}</tr></thead>
                <tbody>{rules.map((rule) => <tr key={rule.id}><td style={cell}>{rule.providerModel.provider.displayName} / {rule.providerModel.displayName}</td><td style={cell}>{rule.durationSeconds}s</td><td style={cell}>{rule.resolution}</td><td style={cell}>{rule.estimatedCost} {rule.currency}</td><td style={cell}>{rule.creditPrice}</td><td style={cell}>{rule.marginPercent}%</td><td style={cell}>{rule.active ? "Actif" : "Inactif"}</td></tr>)}</tbody>
              </table>
            </div>}
        </section>
      </div>
    </main>
  );
}

const field: React.CSSProperties = { display: "block", width: "100%", marginTop: 8, padding: "12px 10px", color: "#f5f5f5", background: "#0d1018", border: "1px solid #343949", borderRadius: 8 };
const button: React.CSSProperties = { width: "100%", padding: 13, border: 0, borderRadius: 8, background: "#8b78ff", color: "#fff", fontWeight: 700, cursor: "pointer" };
const cell: React.CSSProperties = { textAlign: "left", padding: 13, borderBottom: "1px solid #292d3a" };
