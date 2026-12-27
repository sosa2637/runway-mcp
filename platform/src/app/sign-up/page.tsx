import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import styles from "../auth.module.scss";

export default function SignUpPage() {
  return <main className={styles.wrap}><section className={styles.panel}>
    <Link href="/" className={styles.brand}>AI Video Platform</Link>
    <h1>Créer votre compte</h1>
    <p>Inscrivez-vous pour accéder à votre espace de génération vidéo.</p>
    <AuthForm mode="sign-up" />
    <small>Vous avez déjà un compte ? <Link href="/sign-in">Se connecter</Link></small>
  </section></main>;
}
