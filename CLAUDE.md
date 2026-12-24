# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Site personnel de Guillaume Braillon (https://guillaumebraillon.fr) : portfolio, articles, domotique, voyages, parcours/CV et bibliothèque de tablatures. Tout le contenu, l'interface et les messages de commit sont en français.

## Commandes

```bash
npm run dev                 # serveur de dev local (nvm use puis astro dev), port 4321
npm run dev:host            # idem, exposé au réseau pour tester sur mobile (réseau de confiance uniquement)
npm run build               # build Vercel (.vercel/output)
npm run check               # astro check (types des .astro et du contenu)
npm run tsc                 # tsc --noEmit
npm run lint                # ESLint (lint:fix pour corriger)
npm run format              # Prettier --write
npm run check-links         # liens internes et redirections, après npm run build
npm run fix                 # format + lint:fix + tsc + check : à lancer avant de commiter

npm run generate-tablatures # régénère src/data/tablatures.json depuis public/tablatures
npm run export-parcours     # écrit parcours-notebooklm.md (gitignoré) pour NotebookLM
npm run cv-pdf              # CV PDF avec e-mail et téléphone (.env), gitignoré, à envoyer aux recruteurs
npm run cloudinary:upload   # dry-run ; ajouter -- --upload pour envoyer réellement
npm run cloudinary:rewrite  # dry-run ; ajouter -- --write pour réécrire le Markdown
```

Il n'y a aucun test automatisé : la vérification passe par `npm run fix`, `npm run build`, `npm run check-links` et le contrôle visuel dans le navigateur.

La CI (`.github/workflows/ci.yml`) lance `check`, `tsc`, `lint`, `build` et `check-links` à chaque push sur `main`. Elle ne bloque pas le déploiement Vercel, qui part en parallèle.

- Node ≥ 22.12 (`.nvmrc` : 22). Node 22 retire nativement les types TypeScript : les scripts `.ts` de `src/scripts/` se lancent avec `node` et leurs imports locaux doivent garder l'extension `.ts`.
- `npm run preview` ne fonctionne pas avec l'adaptateur Vercel (le serveur s'arrête au démarrage).
- L'utilisateur lance lui-même son serveur de dev. Astro 7 n'accepte qu'un seul serveur de dev par projet et le détache en démon hors terminal interactif : utiliser `npx astro dev status|logs|stop` au lieu d'en lancer un second.
- Après une modification de schéma ou de frontmatter non prise en compte, redémarrer le serveur : le cache de contenu de `.astro/` est partagé avec `check` et `build`.

## Stack

- Astro 7, `output: "server"` avec `@astrojs/vercel` (Web Analytics + Speed Insights dans `Layout.astro`).
- Tailwind CSS 4 via `@tailwindcss/vite` et `@tailwindcss/typography` ; pas de `tailwind.config`, tout est dans `src/styles/global.css`.
- TypeScript strict (`astro/tsconfigs/strict`), ESLint (typescript-eslint, eslint-plugin-astro), Prettier (`printWidth` 100, prettier-plugin-astro).
- Scripts clients en TypeScript vanilla (pas de framework UI). Bibliothèques : Leaflet (carte des voyages), medium-zoom (images Markdown), jsPDF (CV), marked + DOMPurify (README GitHub des projets).
- Ne pas installer `astro-cloudinary` : sa peer dependency s'arrête à Astro 5. Ne jamais contourner avec `--force` ou `--legacy-peer-deps`.

## Architecture

### Rendu

Le site est en mode serveur, mais presque toutes les pages sont prérendues (`export const prerender = true`) : les pages de contenu `[id]`, les listes (`articles`, `domotique`, `voyages`, `projects`), `tablatures`, `world-jam-project` et `parcours`. Restent rendus à la demande l'accueil (tirage aléatoire), `cv` (statuts selon la date du jour) et `404`. Une page prérendue a une adresse canonique finissant par `/` : ne pas rediriger cette forme dans `vercel.json`.

### Collections de contenu (`src/content.config.ts`, loader `glob`)

| Collection   | Fichiers                               | Route         |
| ------------ | -------------------------------------- | ------------- |
| `projects`   | `src/content/projects/<id>.md`         | `/projects/`  |
| `articles`   | `src/content/articles/<id>/index.md`   | `/articles/`  |
| `domotiques` | `src/content/domotiques/<id>/index.md` | `/domotique/` |
| `voyages`    | `src/content/voyages/<id>/index.md`    | `/voyages/`   |

- `articles` et `domotiques` ont un champ `draft` ; toujours passer par `getPublishedCollection` (`src/lib/content.ts`) pour exclure les brouillons. Les couleurs des tags sont aussi définies dans `content.ts`.
- `voyages` peut déclarer `itinerary: "australia"` : la page affiche alors une carte Leaflet (`TravelMap.astro`, données dans `src/data/australiaItinerary.ts`, registre dans `itineraries.ts`).
- `projects` : `githubUrl` est facultatif (dépôt privé) et `siteUrl` ajoute un bouton « Voir l’application ».
- La page `projects/[id]` récupère côté client le README du dépôt GitHub (raw.githubusercontent.com, rendu par marked + DOMPurify) et retombe sur le Markdown local en cas d'échec.
- Galeries photo dans le Markdown (le CSS `.gallery` est dans `global.css`) :

  ```markdown
  ### Photos

  <div class="gallery">

  ![](https://res.cloudinary.com/...)

  ![](https://res.cloudinary.com/...)

  </div>
  ```

  Lignes vides obligatoires autour des images, et `</div>` seul sur sa ligne (jamais `## </div>`).

### Images : Cloudinary (cloud `v52fqn2j`)

Aucune image de contenu n'est dans Git : `src/content/**/*.{jpg,jpeg,png,webp,gif}` est gitignoré et l'historique a été purgé. Toutes les images sont servies par Cloudinary.

- `src/data/cloudinary-manifest.json` associe chaque chemin local d'origine (`src/content/...`) à son Public ID, ses dimensions et son URL. Il est généré par `cloudinary:upload` : ne pas le modifier à la main.
- Public ID = `<dossier>/<entrée>/<slug>` avec les dossiers `articles`, `domotique`, `projets`, `voyages`. Le slug est sans accents, en minuscules, sans extension, et le segment `images/` est retiré (réservé par Cloudinary). Le compte est en mode « dynamic folders » (`asset_folder` + `public_id`).
- **Miniatures** (`src/lib/images.ts`, `getThumbnail`) : le champ `thumbnail` du frontmatter reste la clé de recherche dans le manifeste, même si le fichier n'existe plus localement ; pour `projects`, la convention est `<id>.png`. Ordre de résolution : `cloudinaryThumbnail` explicite → manifeste → fichier local → `default-thumbnail.png` de la collection (manifeste puis local). Le rendu passe par `ThumbnailImage.astro` (`<img>` Cloudinary avec srcset 1x/2x, ou `<Image>` Astro pour un fichier local).
- **Markdown** : URLs Cloudinary directes `https://res.cloudinary.com/v52fqn2j/image/upload/f_auto,q_auto,c_limit,w_1600/<publicId>`. Le plugin `src/lib/rehype-cloudinary-images.mjs` ajoute `loading="lazy"`, `decoding="async"` et `width`/`height` d'après le manifeste. Il ne voit pas les balises `<img>` écrites en HTML brut : y ajouter `loading="lazy"` à la main.
- Ne pas ajouter `res.cloudinary.com` à `image.domains` : Astro retraiterait les images déjà optimisées par Cloudinary.
- `buildCloudinaryUrl` (`src/lib/cloudinary.ts`) lit `PUBLIC_CLOUDINARY_CLOUD_NAME` ; sans cette variable, seules les résolutions locales fonctionnent.

Ajouter une image :

1. Déposer le fichier localement dans le dossier de l'entrée et le référencer en chemin relatif (Markdown ou `thumbnail`).
2. `npm run cloudinary:upload` (dry-run : vérifier la liste), puis `npm run cloudinary:upload -- --upload`. Options utiles : `--collections=voyages`, `--file=<chemin>`, `--limit`, `--overwrite`.
3. `npm run cloudinary:rewrite`, puis `-- --write` pour remplacer les chemins locaux par les URLs Cloudinary.
4. Commiter le manifeste et le Markdown ; le fichier local peut ensuite être supprimé (il est de toute façon ignoré par Git).

Ne jamais lancer un envoi réel (`--upload`) sans l'accord explicite de l'utilisateur.

### Tablatures

- Les fichiers sont dans `public/tablatures/<Lettre>/` (txt, pdf, md, images). `src/data/tablatures.json` en est l'index : relancer `npm run generate-tablatures` après tout ajout, renommage ou suppression.
- `/tablatures` : recherche côté client et visionneuse modale dans `src/scripts/tablatures.ts` (`initTablatures()`), avec lien profond `?path=`. Les chemins passent par `encodePath` (sinon un `#` dans un nom de fichier tronque l'URL). Les PDF ont un traitement spécifique sur mobile.
- L'accueil affiche des tablatures aléatoires, et le sitemap inclut chaque fichier de tablature (`customPages` dans `astro.config.mjs`).

### Parcours et CV

- `src/data/parcours.ts` est la source unique : `chapitres`, `competences`, `formations`, `recit`, `estEnCours`.
- `src/data/cv.ts` en dérive le CV ; les chapitres marqués `classique: false` en sont exclus.
- `/parcours` est un carrousel piloté par le hash de l'URL (`src/scripts/parcours-carousel.ts`) avec la vidéo de `public/videos/`.
- `skillGroups` (`cv.ts`) fixe l'ordre des compétences pour `/cv`, `/parcours` et le PDF ; `projetsPersonnels` (`parcours.ts`) alimente la rubrique « Projets ».
- Le CV PDF est généré dans le navigateur par jsPDF (`src/scripts/export-cv-pdf.ts`, chargé au clic par `cv-pdf-button.ts` sur `/cv` et `/parcours`), sur deux pages au maximum : `buildCvPdf` réduit l'échelle par paliers si le contenu s'allonge.
- Le PDF public ne contient ni e-mail ni téléphone, seulement un lien vers le formulaire (`/cv#contact-cv`). La version avec coordonnées se génère en local (`npm run cv-pdf`, `src/scripts/generate-cv-pdf.ts`) : ne jamais mettre ces coordonnées dans le code du site.
- `npm run export-parcours` (`src/scripts/export-parcours-texte.ts`) produit un texte brut du parcours pour NotebookLM.

### Autres

- Formulaire de contact : Formspree + reCAPTCHA v2 (`ContactForm.astro`, `ContactDialog.astro`) ; détails de configuration dans le README.
- Navigation et textes de l'accueil : `src/data/site.ts`.

## Variables d'environnement

Publiques, intégrées au build (`.env` en local, variables Vercel en production ; tout changement sur Vercel impose un redéploiement, et la valeur seule doit être saisie, sans `NOM=`) :

- `PUBLIC_FORMSPREE_ENDPOINT`
- `PUBLIC_RECAPTCHA_SITE_KEY`
- `PUBLIC_CLOUDINARY_CLOUD_NAME`

Locales uniquement, pour `cloudinary:upload` : `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Elles ne doivent jamais apparaître dans le code Astro, une variable `PUBLIC_*`, un fichier suivi par Git, les logs ou le manifeste. Ne pas remplacer `CLOUDINARY_CLOUD_NAME` par `PUBLIC_CLOUDINARY_CLOUD_NAME`. Ne jamais afficher le contenu de `.env` ; `.env.example` ne contient que des valeurs fictives.

Locales uniquement, pour `cv-pdf` : `CV_EMAIL`, `CV_TELEPHONE` (mêmes règles de confidentialité).

`PUBLIC_LAST_COMMIT_DATE` est injectée par `vite.define` dans `astro.config.mjs` (date du commit `VERCEL_GIT_COMMIT_SHA`).

## Déploiement (Vercel)

- Tout push sur `main` déploie la production : demander l'accord avant chaque `git push`.
- `vercel.json` contient les redirections permanentes des anciennes URLs WordPress ; en ajouter une si une URL publique change. La première règle qui correspond s'applique : celles de l'ancien sous-domaine `domotique.guillaumebraillon.fr` sont en tête, les cas particuliers avant la règle générale `/(.*)`. Il définit aussi les en-têtes de sécurité : `frame-ancestors 'self'` empêche l'affichage du site dans une `iframe` tierce.

## Git

- Développeur unique : commits directement sur `main`, sans branche ni PR.
- Messages de commit en français, à l'infinitif (« Ajouter … », « Corriger … », « Supprimer … »).
- `public/` contient encore des fichiers lourds hors Cloudinary (tablatures, vidéos, `partages/`).
