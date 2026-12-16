# Site web de SparksLyse

![Gif SparksLyse](./public/sparkslyse-gif.gif)

Le site de [SparksLyse](https://sparkslyse.tech/), une communauté qui entraîne son propre modèle de langage en français, de zéro. Vous y trouvez la présentation du projet, un chat pour essayer le modèle, la courbe d'entraînement et le blog.

Le site est statique, en français et en anglais. GitHub Pages l'héberge.

## Démarrer

Il vous faut Node.js 22.22 ou plus récent et [pnpm](https://pnpm.io/fr/).

```bash
pnpm install
pnpm dev
```

Ouvrez ensuite [http://localhost:4321](http://localhost:4321).

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | Lance le site en local et recharge la page à chaque modification |
| `pnpm build` | Construit le site dans `dist/`, puis dessine les images de partage |
| `pnpm preview` | Sert le contenu de `dist/` pour vérifier le résultat final |

Le projet n'a pas de tests automatisés.

## Technologies

- [Astro](https://astro.build/) pour les pages et les composants
- [Tailwind CSS 4](https://tailwindcss.com/) et des variables CSS pour le style
- [React](https://react.dev/) pour le tableau de bord d'entraînement
- [Satori](https://github.com/vercel/satori) et [resvg](https://github.com/yisibl/resvg-js) pour les images de partage
- [Host Grotesk](https://fontsource.org/fonts/host-grotesk) comme police, servie depuis le site

## Pages

Chaque page existe sous `/fr/` et `/en/`. La racine `/` redirige vers `/fr/`.

| Adresse | Fichier dans `src/pages/` | Contenu |
| --- | --- | --- |
| `/fr/` | `[...lang]/index.astro` | Accueil |
| `/fr/chat` | `[...lang]/chat.astro` | Chat avec le modèle |
| `/fr/train` | `[...lang]/train.astro` | Suivi de l'entraînement |
| `/fr/blog` | `[...lang]/blog/` | Liste des articles et articles |
| `/fr/equipe` | `[...lang]/equipe.astro` | Équipe |
| `/fr/contributors` | `[...lang]/contributors.astro` | Contributeurs GitHub |
| `/fr/partenaires` | `[...lang]/partenaires.astro` | Partenaires |
| `/fr/mentions-legales` | `[...lang]/mentions-legales.astro` | Mentions légales |
| `/fr/politique-confidentialite` | `[...lang]/politique-confidentialite.astro` | Confidentialité |
| `/fr/politique-cookies` | `[...lang]/politique-cookies.astro` | Cookies |
| `/fr/cgu` | `[...lang]/cgu.astro` | Conditions d'utilisation |
| `/404` | `404.astro` | Page introuvable, dans la langue de l'adresse |

Le site publie aussi `/sitemap.xml`, que `robots.txt` indique aux moteurs de recherche. Une nouvelle page ou un nouvel article s'y ajoute au build. L'adresse du site vient de `site` dans `astro.config.mjs` : changez-la si le domaine change.

## Structure

```text
.
├── public/                  Logo et llms.txt
├── scripts/
│   └── generate-og.mjs      Images de partage, une par page
└── src/
    ├── components/          Composants Astro et tableau de bord React
    │   └── art/             Illustrations SVG générées par du code
    ├── content/blog/        Articles en Markdown, un dossier par langue
    ├── data/team.ts         Membres de l'équipe
    ├── i18n/                Textes français et anglais
    ├── layouts/Layout.astro En-tête, pied de page, thème et animations d'apparition
    ├── pages/               Pages du site
    └── styles/              Couleurs, polices, chat et animations des illustrations
```

## Modifier le contenu

**Textes.** Ils se trouvent dans `src/i18n/translations/fr.json` et `en.json`. Ajoutez chaque clé dans les deux fichiers : si une traduction anglaise manque, le site affiche le texte français. Les pages juridiques gardent leur texte dans leur propre fichier.

**Article de blog.** Créez un fichier du même nom dans `src/content/blog/fr/` et `src/content/blog/en/`, avec cet en-tête :

```markdown
---
title: "Titre de l'article"
pubDate: 2026-09-24
description: "Résumé en une phrase."
---
```

**Équipe.** Ajoutez une entrée dans `src/data/team.ts`, avec le rôle et le texte dans les deux langues.

**Couleurs et thème.** Les variables sont au début de `src/styles/global.css`, en clair puis en sombre. Le site s'ouvre en clair et garde le choix du visiteur dans son navigateur.

**Illustrations.** `src/components/art/scenes.ts` dessine toutes les scènes à partir de l'étoile du logo. Pour en afficher une : `<Scene name="team" />`. Les animations sont dans `src/styles/art.css`. Elles tournent quand la scène est à l'écran et s'arrêtent si le visiteur a demandé moins de mouvement.

## Services appelés par le site

| Service | Usage |
| --- | --- |
| `marvideo.fr/lyseai-api/chat.php` | Réponses du chat, envoyées au fil de l'eau (SSE) |
| `marvideo.fr/lyseai-api/status.json` | Relevés de l'entraînement |
| API GitHub | Liste des contributeurs, gardée 6 heures dans le navigateur |
| Open-Meteo | Outil météo du chat |

L'API du chat refuse les appels venant de `localhost`. En local, l'interface s'affiche mais le modèle ne répond pas.

### Outils du chat

Le modèle peut demander une calculatrice, la météo ou la date et l'heure. Le navigateur exécute l'outil, puis renvoie le résultat au modèle. Avant de modifier ces outils dans `chat.astro`, gardez trois règles en tête :

- Le nom et les paramètres de chaque outil doivent correspondre à ceux que le modèle a vus pendant son entraînement (`tool_data.py`).
- Les descriptions doivent rester courtes, car le contexte du modèle est de 512 tokens.
- Le site coupe les résultats à 400 caractères et s'arrête après 3 allers-retours par question.

## Mise en ligne

Un push sur `main` construit et publie le site avec GitHub Actions (`.github/workflows/deploy.yml`). Le déploiement utilise `pnpm-lock.yaml` : commitez ce fichier quand vous changez une dépendance.

## Contribuer

Lisez le [guide de contribution](CONTRIBUTING.md) et le [code de conduite](CODE_OF_CONDUCT.md). Avant d'ouvrir une pull request :

1. Lancez `pnpm build` et vérifiez qu'il se termine sans erreur.
2. Regardez vos pages avec `pnpm preview`, en français et en anglais, en clair et en sombre, sur mobile et sur ordinateur.

Pour discuter du projet, rejoignez le [Discord](https://discord.gg/6EFNjMaxEF). Pour financer les GPU, passez par [Tipeee](https://fr.tipeee.com/sparkslyse-ai/).

## Licence

[Apache 2.0](LICENSE)
