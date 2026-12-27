"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type WalletData = {
  wallet: { availableCredits: number; reservedCredits: number };
  transactions: { id: string; type: string; availableDelta: number; reservedDelta: number; description: string | null; createdAt: string }[];
};

const labels: Record<string, string> = {
  SIGNUP_BONUS: "Bonus de bienvenue", PURCHASE: "Achat de crédits",
  SUBSCRIPTION_GRANT: "Crédits abonnement", RESERVE: "Réservation",
  CAPTURE: "Génération réalisée", RELEASE: "Crédits restitués",
  REFUND: "Remboursement", ADMIN_ADJUSTMENT: "Ajustement"
};

export default function BillingPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/billing/wallet", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) throw new Error("Connectez-vous pour consulter votre portefeuille.");
        if (!response.ok) throw new Error("Le portefeuille est momentanément indisponible.");
        return response.json();
      })
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message || "Une erreur est survenue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main style={{ minHeight: "100vh", background: "#0b0d12", color: "#f5f5f5", padding: "48px 6vw", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <Link href="/" style={{ color: "#aaa", textDecoration: "none" }}>← Retour au studio</Link>
        <p style={{ color: "#9b8cff", letterSpacing: 3, fontSize: 12, marginTop: 42 }}>ESPACE PERSONNEL</p>
        <h1 style={{ fontSize: "clamp(32px,5vw,52px)", margin: "8px 0" }}>Mon portefeuille</h1>
        <p style={{ color: "#a7a9b2", marginBottom: 32 }}>Suivez vos crédits et l'activité de votre compte.</p>

        {loading && <p>Chargement du portefeuille…</p>}
        {error && <div role="alert" style={{ padding: 18, border: "1px solid #694b45", borderRadius: 12, color: "#ffb9a8" }}>{error}</div>}

        {data && <>
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
            <article style={{ background: "#171a23", border: "1px solid #292d3a", borderRadius: 18, padding: 24 }}>
              <p style={{ color: "#a7a9b2", margin: 0 }}>Crédits disponibles</p>
              <strong style={{ display: "block", fontSize: 48, marginTop: 12 }}>{data.wallet.availableCredits}</strong>
            </article>
            <article style={{ background: "#171a23", border: "1px solid #292d3a", borderRadius: 18, padding: 24 }}>
              <p style={{ color: "#a7a9b2", margin: 0 }}>Crédits réservés</p>
              <strong style={{ display: "block", fontSize: 48, marginTop: 12 }}>{data.wallet.reservedCredits}</strong>
            </article>
          </section>
          <section style={{ marginTop: 38 }}>
            <h2 style={{ fontSize: 22 }}>Activité récente</h2>
            {data.transactions.length === 0 ? <p style={{ color: "#a7a9b2" }}>Aucune transaction pour le moment.</p> :
              <div style={{ border: "1px solid #292d3a", borderRadius: 14, overflow: "hidden" }}>
                {data.transactions.map((item) => (
                  <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: 16, borderBottom: "1px solid #292d3a", flexWrap: "wrap" }}>
                    <div><strong>{labels[item.type] || item.type}</strong><div style={{ color: "#9295a1", fontSize: 13, marginTop: 5 }}>{item.description || new Date(item.createdAt).toLocaleString("fr-FR")}</div></div>
                    <strong style={{ color: item.availableDelta > 0 ? "#8ee0b0" : item.availableDelta < 0 ? "#ffb9a8" : "#eee" }}>{item.availableDelta > 0 ? "+" : ""}{item.availableDelta} crédit(s)</strong>
                  </div>
                ))}
              </div>}
          </section>
        </>}
      </div>
    </main>
  );
}
