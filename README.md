# Site web de SparksLyse

Site de SparksLyse, une IA française open source : le chat, le suivi de l'entraînement en direct, l'équipe, le blog et les pages légales. Le site est statique, construit avec [SvelteKit](https://svelte.dev/docs/kit) et l'interface [Kotbo UI](https://kotbo.fr) ([`@kotbo/ui`](https://github.com/Kotbo-Bot/kotbo-ui)), puis publié sur GitHub Pages.

## Prérequis

- Node.js 22.12 ou plus récent
- pnpm 10

## Démarrer

```bash
pnpm install
pnpm dev        # http://localhost:5173/fr/
```

## Scripts

```bash
pnpm dev        # serveur de développement
pnpm check      # vérification des types et des composants Svelte
pnpm test       # tests du chat (calculatrice, rendu du texte) et des données d'entraînement
pnpm build      # site statique dans dist/, puis images Open Graph
pnpm preview    # sert dist/ en local
```

Chaque push sur `main` lance `.github/workflows/deploy.yml` : installation, tests, build, puis publication de `dist/` sur GitHub Pages.

## Pages

Toutes les pages existent en français (`/fr/…`) et en anglais (`/en/…`). La racine `/` redirige vers `/fr/`.

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/fr/` | `src/routes/[lang=lang]/+page.svelte` | Accueil : chat, courbe d'entraînement, démos, projet, équipe, soutien |
| `/fr/chat/` | `src/routes/[lang=lang]/chat/` | Chat seul (accepte `?q=` pour envoyer une question) |
| `/fr/train/` | `src/routes/[lang=lang]/train/` | Tableau de bord de l'entraînement |
| `/fr/blog/` | `src/routes/[lang=lang]/blog/` | Articles, écrits en Markdown dans `src/blog/<langue>/` |
| `/fr/equipe/`, `/fr/contributors/`, `/fr/partenaires/` | `src/routes/[lang=lang]/…` | Équipe, contributeurs GitHub, partenaires |
| Pages légales | `src/routes/[lang=lang]/{mentions-legales,cgu,politique-*}/` | Mentions, CGU, confidentialité, cookies |

## Où modifier quoi

- **Textes** : `src/lib/translations/fr.json` et `en.json` (mêmes clés dans les deux fichiers).
- **Équipe** : `src/lib/team.ts`.
- **Chat** : appel à l'API et streaming dans `src/lib/chat/api.ts`, outils exécutés dans le navigateur dans `src/lib/chat/tools.ts` (leurs noms doivent rester ceux vus pendant le SFT).
- **Entraînement** : lecture de `status.json` dans `src/lib/training.ts`.
- **Couleurs** : jetons Kotbo UI surchargés dans `src/app.css` (ambiance jour par défaut, `.night` pour les sections sombres).

## Avant de proposer une modification

1. `pnpm check` et `pnpm test` passent.
2. `pnpm build` termine sans erreur (le prérendu échoue si un lien interne mène à une page absente).
3. La page modifiée est vérifiée sur mobile et sur grand écran.
