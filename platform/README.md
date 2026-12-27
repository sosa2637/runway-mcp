# AI Video Platform

Socle technique initial de la plateforme publique de génération vidéo IA.

## Décisions initiales

- Public international.
- Compte obligatoire avant toute génération.
- Accès gratuit pour les utilisateurs, dans la limite des quotas réellement disponibles.
- Interfaces prévues : Web, ChatGPT et Claude.
- Next.js, TypeScript, SCSS, Prisma et PostgreSQL.
- Le connecteur Runway existant reste isolé dans le dépôt parent.

## Démarrage local

1. Installer Node.js 22 ou 24.
2. Copier `.env.example` vers `.env.local`.
3. Renseigner `DATABASE_URL`, `BETTER_AUTH_SECRET` et `NEXT_PUBLIC_APP_URL`.
4. Installer les dépendances : `npm install`.
5. Générer le client Prisma : `npm run db:generate`.
6. Appliquer le schéma : `npm run db:push`.
7. Démarrer : `npm run dev`.

## Routes initiales

- `/` : page d'accueil.
- `/api/health` : contrôle de santé.
- `/api/auth/*` : endpoints Better Auth.

Les écrans d'inscription/connexion, les protections d'accès aux générations, le moteur de tâches et les adaptateurs fournisseurs seront ajoutés dans les prochaines étapes. Aucun fournisseur n'est activé par défaut et aucune génération payante n'est déclenchée par ce socle.

## Sécurité

Ne jamais committer `.env.local`, les clés fournisseurs, les secrets d'authentification ou les identifiants de base de données.
