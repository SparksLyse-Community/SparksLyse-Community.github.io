# Proxy Cloudflare Worker du chat

Ce Worker relaie les appels du chat (`/chat`, modèle SparksLyse-336M) vers le Space Hugging Face `https://electrolynx-sparkslyse-320m.hf.space`, en ajoutant le token Hugging Face côté serveur. Le site reste statique, et le token n'arrive jamais dans le navigateur.

## Déployer

```sh
cd worker
pnpm install
npx wrangler secret put HF_TOKEN
npx wrangler deploy
```

Une fois le Worker déployé (par exemple `https://sparkslyse-api.<compte>.workers.dev`), ajoutez la variable de dépôt GitHub dans **Settings > Secrets and variables > Actions > Variables** :

- `PUBLIC_CHAT_API_URL` = l'URL du Worker.

Le workflow de déploiement la transmet au build. Sans elle, le chat appelle directement le Space.

## Routes

- `POST /gradio_api/call/generate` avec `{"data": ["<prompt>", 128, 0.5, 0.9, 1.15]}` renvoie `{"event_id": "..."}`.
- `GET /gradio_api/call/generate/{event_id}` relaie le flux SSE jusqu'à `event: complete` ou `event: error`.
- `GET /health` indique si le token est configuré.

Les origines autorisées (CORS) sont dans `wrangler.toml` (`ALLOWED_ORIGINS`).

## En local

Copiez `.dev.vars.example` vers `.dev.vars`, mettez-y le token, puis lancez `pnpm dev` (port 8787).

Pour le site lui-même, pas besoin du Worker en local : `pnpm dev` relaie `/api` vers le Space et lit `HF_TOKEN` dans `.env` (voir `.env.example`).
