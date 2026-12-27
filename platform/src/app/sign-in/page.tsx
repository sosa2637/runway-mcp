import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import styles from "../auth.module.scss";

export default function SignInPage() {
  return <main className={styles.wrap}><section className={styles.panel}>
    <Link href="/" className={styles.brand}>AI Video Platform</Link>
    <h1>Bon retour</h1>
    <p>Connectez-vous pour retrouver votre espace.</p>
    <AuthForm mode="sign-in" />
    <small>Pas encore de compte ? <Link href="/sign-up">Créer un compte</Link></small>
  </section></main>;
}
