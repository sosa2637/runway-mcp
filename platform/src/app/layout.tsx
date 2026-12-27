import type { Metadata } from "next";
import "./styles/globals.scss";

export const metadata: Metadata = {
  title: "AI Video Platform",
  description: "Générez des vidéos avec plusieurs moteurs d'intelligence artificielle."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
