# Runway MCP

Serveur MCP hébergé sur Vercel pour soumettre des tâches de génération vidéo Runway et consulter leur état.

## Configuration Vercel

Définir ces variables d'environnement dans Production, Preview et Development :

- `RUNWAY_API_KEY` : clé API Runway.
- `MCP_AUTH_TOKEN` : jeton Bearer privé utilisé pour protéger l'accès MCP.

Ne jamais ajouter les valeurs de ces secrets au dépôt Git.

## Outils MCP

- `runway_generate_video` : soumet une génération vidéo (consomme les crédits Runway).
- `runway_get_task` : consulte l'état d'une tâche et ses résultats éventuels (ne lance aucune génération).

## Endpoint

`POST /mcp`

Le serveur prend en charge JSON-RPC 2.0, `initialize`, `ping`, `tools/list` et `tools/call`.
