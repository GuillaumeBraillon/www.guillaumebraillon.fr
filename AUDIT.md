# Audit du projet guillaumebraillon.fr

Audit du 23 décembre 2026, sur le commit `7d857b5`. Aucun fichier d'audit antérieur n'existait : tous les constats sont nouveaux.

Mis à jour le même jour : C1 (faille Vite), I2 (téléchargements) et I3 (descriptions) sont corrigés et retirés. Les numéros des autres constats sont conservés, les numéros de ligne sont ceux du commit audité.

Effort : **S** = petit correctif localisé, **M** = plusieurs fichiers ou contenus à revoir, **L** = chantier.

## 1. Résumé

Le site est en ligne, le build, les types et le lint passent, et aucun secret n'a été trouvé dans le code ni dans l'historique Git.
**Prêt pour la production : oui, avec réserves.** Aucun constat ne bloque le site ni n'expose de données de visiteurs.
Les réserves : 203 liens internes cassés, un formulaire de contact fragile après un refus, et des scripts Google chargés sans gestion du consentement dans le code.

### Résultats des vérifications

| Vérification         | Résultat                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run tsc`        | OK                                                                                                       |
| `npm run check`      | OK : 51 fichiers, 0 erreur, 0 avertissement                                                              |
| `npm run lint`       | OK, mais presque aucune règle n'est active (voir M14)                                                    |
| `npm run build`      | OK en 6 s, 107 pages prérendues                                                                          |
| `prettier . --check` | Échec sur 2 fichiers : `src/components/ContactForm.astro`, `src/content/articles/le-daltonisme/index.md` |
| `npm audit`          | 11 vulnérabilités : 6 élevées, 5 modérées (voir M25)                                                     |
| Tests                | Aucun test automatisé dans le projet                                                                     |

## 2. État des fonctionnalités

**Terminé**

- Collections articles, domotique, voyages et projets (106 contenus, aucun brouillon).
- Images sur Cloudinary : 1 377 images au manifeste, toutes au statut `uploaded`.
- Parcours, CV et export PDF, avec une version privée générée en local.
- Bibliothèque de tablatures avec recherche et visionneuse.
- Formulaire de contact (Formspree et reCAPTCHA).
- Carte du voyage en Australie : 52 étapes, toutes les ancres existent.

**En cours**

- World Jam Project : la page est en ligne, mais le premier morceau est annoncé « en préparation » (`src/pages/world-jam-project/index.astro:406`) et rien n'est téléchargeable.
- Parcours : un résultat chiffré reste à compléter (`src/data/parcours.ts:284`).

**Abandonné ou laissé de côté**

- Reprise des contenus WordPress : liens, tableaux HTML et fichiers joints n'ont pas tous été convertis (I1, M1).
- Fichiers de `public/partages` : 68 Mo déployés, dont 7 fichiers seulement sont liés depuis le site.

## 3. Points forts

- **Source unique du parcours** : `src/data/parcours.ts` alimente `/parcours`, `/cv`, le PDF et l'export texte. `src/data/cv.ts` ne fait que dériver.
- **Secrets bien séparés** : `.env` n'a jamais été commité, les coordonnées du CV restent hors du code public (`src/scripts/export-cv-pdf.ts:27-29`), et le script d'envoi masque les identifiants dans ses erreurs (`src/scripts/upload-cloudinary.mjs:154`).
- **Scripts Cloudinary prudents** : simulation par défaut, contrôle des collisions, manifeste écrit de façon atomique.
- **HTML distant assaini** : le README GitHub passe par DOMPurify avant insertion (`src/pages/projects/[id].astro:121`), et le Markdown local sert de repli.
- **Carrousel du parcours** : navigation par hash, annonces pour lecteurs d'écran et respect de `prefers-reduced-motion`.
- **TypeScript strict** sans `any` ni `@ts-ignore`.

## 4. Constats

### Important

#### I1. 203 liens internes mènent à une 404

- **Emplacement** : 57 pages générées sont touchées, vers 63 cibles. Exemples : `src/content/articles/aspirateur-robot-xiaomi-mi-robot-le-test/index.md:16`, `:114`, `:123`, `src/content/domotiques/controler-le-freebox-player/index.md:16`.
- **Problème** :
  - 161 liens pointent vers `/articles/<id>` alors que le contenu est sous `/domotique/<id>`. `vercel.json` ne redirige que les anciennes URLs à la racine, aucune sous `/articles/`.
  - 42 liens visent d'anciennes URLs WordPress sans redirection, ou des fichiers absents : `/presentation-xiaomi-mi-aspirateur-robot`, `/videoprojecteur-xgimi-h2`, `/xiaomi-les-interrupteurs-muraux-aqara-wall-switch`, etc.
- **Conséquence** : les tutoriels en plusieurs parties ne s'enchaînent plus, et les moteurs de recherche rencontrent des erreurs 404.
- **Correction** : remplacer `/articles/<id>` par `/domotique/<id>` pour chaque identifiant présent dans `src/content/domotiques/`. Traiter les autres à la main : bonne cible, redirection ou suppression du lien. Si les URLs `/articles/<id>` ont été publiques, ajouter les redirections.
- **Effort** : M

#### I4. AdSense et reCAPTCHA chargés partout, sans consentement ni mentions légales dans le code

- **Emplacement** : `src/layouts/Layout.astro:39-49`. Aucune page de mentions légales ou de confidentialité dans `src/pages/`.
- **Problème** : les scripts Google se chargent sur toutes les pages, y compris `/cv`, avant toute action du visiteur. Le code ne contient ni bandeau de consentement ni information sur les données envoyées à Formspree et Google.
- **Conséquence** : risque de non-conformité au RGPD et aux règles sur les cookies, et JavaScript tiers inutile sur chaque page.
- **Correction** : décider d'abord si AdSense est encore utile. Si non, supprimer le script et `public/ads.txt`. Si oui, configurer le consentement (voir V1). Charger reCAPTCHA à l'ouverture de la modale de contact seulement. Créer une page « Mentions légales et confidentialité » liée au pied de page.
- **Effort** : M

#### I5. Sur mobile, les tablatures PDF de l'accueil risquent de ne pas s'ouvrir

- **Emplacement** : `src/scripts/tablatures.ts:236-237`, `src/pages/index.astro:12-30` et `:227`.
- **Problème** : les 17 tablatures mises en avant sont toutes des PDF, ouvertes par `/tablatures?path=...`. Sur mobile, le script appelle `window.open` au chargement, sans geste de l'utilisateur. Les navigateurs mobiles bloquent en général ce type d'ouverture.
- **Conséquence** : le visiteur arrive sur la liste des 919 tablatures, sans le document ni message. Un lien partagé vers un PDF a le même défaut.
- **Correction** : au chargement, utiliser `window.location.replace(encodePath(tabPath))` pour ce cas, ou ouvrir la modale avec son bouton « Ouvrir ».
- **Effort** : S

#### I6. Un envoi refusé bloque le formulaire de contact

- **Emplacement** : `src/components/ContactForm.astro:215-219`.
- **Problème** : après un refus, le widget reCAPTCHA n'est pas réinitialisé, alors qu'un jeton ne sert qu'une fois. De plus, le message affiché parle de « la configuration de la clé personnalisée dans Formspree », une consigne destinée au propriétaire du site.
- **Conséquence** : un recruteur dont le premier envoi est refusé peut échouer à chaque nouvelle tentative, avec un message incompréhensible.
- **Correction** : appeler `grecaptcha.enterprise.reset()` sur le widget concerné après chaque échec, et afficher un message destiné au visiteur : « L'envoi a échoué. Cochez de nouveau la case anti-spam, puis réessayez. » La page `/cv` contient deux widgets : réinitialiser le bon.
- **Effort** : S

### Mineur

#### Contenus et interface

| #   | Emplacement                                                                                                                                                                                                               | Problème et conséquence                                                                                                                                        | Correction                                                                                                        | Effort |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------ |
| M1  | `src/content/domotiques/materiel-compatible-jeedom/index.md:41`, `src/content/articles/routeur-asus-rt-ac88u-livebox-4/index.md:292`, `src/content/articles/xiaomi-mijia-action-cam-4k-en-francais/index.md:69` et `:398` | 14 images écrites en HTML brut visent des fichiers locaux absents : images cassées.                                                                            | Retrouver les images et les envoyer sur Cloudinary, ou retirer ces tableaux de bons plans.                        | M      |
| M2  | `src/content/domotiques/lampe-de-bureau-xiaomi-mijia/index.md:117`, `src/content/domotiques/installation-et-configuration-du-detecteur-de-mouvement-xiaomi/index.md:52`                                                   | Un PSD et une vidéo proposés en lien n'existent pas dans le dépôt.                                                                                             | Ajouter les fichiers ou retirer les liens.                                                                        | S      |
| M3  | `src/data/tablatures.json`                                                                                                                                                                                                | L'index n'est pas à jour : `Eagles (The) - Hotel California - C♯m - Grille.pdf` est sur le disque mais absent de la page.                                      | `npm run generate-tablatures`.                                                                                    | S      |
| M4  | `src/scripts/tablatures.ts:70-75`, `src/pages/tablatures/index.astro:107`                                                                                                                                                 | 32 noms de fichiers ont des accents Unicode décomposés. Chercher « bénabar » ou « kétanou » au clavier ne les trouve pas, et « benabar » non plus.             | Normaliser le nom et la saisie : `.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()`. Adapter le surlignage. | S      |
| M5  | `src/scripts/tablatures.ts:403-410`                                                                                                                                                                                       | Deux clics rapides sur « Partager » laissent le bouton bloqué sur « Copié ! ✓ ».                                                                               | Mémoriser le libellé d'origine une seule fois, hors du gestionnaire.                                              | S      |
| M6  | `src/scripts/tablatures.ts:307-311`                                                                                                                                                                                       | `res.ok` n'est pas vérifié (une 404 s'affiche comme une tablature), et une réponse lente peut remplacer celle ouverte ensuite.                                 | Vérifier `res.ok`, et ignorer la réponse si `currentTabPath !== path`.                                            | S      |
| M7  | `src/data/site.ts:10`                                                                                                                                                                                                     | Sur l'accueil, « Articles domotiques » mène à `/articles` au lieu de `/domotique`.                                                                             | Corriger le lien.                                                                                                 | S      |
| M8  | `src/pages/404.astro:67-69`, `src/components/ContactForm.astro:217` et `:236`                                                                                                                                             | Tutoiement et vouvoiement mélangés, parfois sur la même page.                                                                                                  | Vouvoyer partout.                                                                                                 | S      |
| M9  | `src/pages/projects/index.astro:38-40`, `src/content/projects/home-assistant.md:6`                                                                                                                                        | Le projet Home Assistant n'a pas de `status` : il s'affiche « Privé » alors qu'il renvoie vers un dépôt GitHub.                                                | Renseigner `status`, et le rendre obligatoire dans `src/content.config.ts:26`.                                    | S      |
| M10 | `src/pages/cv.astro:264`                                                                                                                                                                                                  | Classe invalide `border-[#rgba(...)]` : la bordure prévue n'est pas appliquée.                                                                                 | Reprendre `border-[rgba(191,133,0,0.3)]`, comme dans `src/pages/parcours.astro:449`.                              | S      |
| M11 | `src/data/parcours.ts:436-485`                                                                                                                                                                                            | Les liens entre compétences et étapes divergent dans 9 cas. Exemple : « Pédagogie » est dite réutilisée chez CEGID et Free, mais ces étapes ne la listent pas. | Déduire `reutiliseDans` des `competences` de chaque chapitre, pour n'avoir qu'une source.                         | S      |

#### Accessibilité

| #   | Emplacement                                                                                           | Problème et conséquence                                                                                                                                              | Correction                                                                                                                                             | Effort |
| --- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| M12 | `src/pages/tablatures/index.astro:75-80` et `:129-135`, `src/scripts/tablatures.ts:289-352` et `:327` | Champ de recherche sans libellé, focus ni déplacé ni retenu dans la modale, `iframe` PDF sans titre : visionneuse difficile au clavier ou avec un lecteur d'écran.   | Ajouter `aria-label` et `title`, et utiliser un `<dialog>` avec `showModal()`, comme `ContactDialog.astro`.                                            | M      |
| M13 | `src/content/**` (90 pages), `src/pages/world-jam-project/index.astro:65` et `:404-411`               | 90 pages ont plusieurs `<h1>`, 568 images Markdown sur 1 371 n'ont pas de texte alternatif, 14 `iframe` n'ont pas de titre, et le texte anglais n'a pas `lang="en"`. | Décaler les titres Markdown d'un niveau avec un petit plugin rehype, ajouter `lang="en"`, puis traiter les textes alternatifs des pages les plus lues. | M      |

#### Qualité et maintenance

| #   | Emplacement                                                                                                                                                                | Problème et conséquence                                                                                                                                                                                                 | Correction                                                                                                            | Effort |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------ |
| M14 | `eslint.config.mjs:14-29`                                                                                                                                                  | Une seule règle TypeScript est active (`no-explicit-any`), et aucune règle JavaScript. Un lint vert ne prouve presque rien : les `catch (err)` inutilisés de `src/scripts/tablatures.ts:314` et `:399` passent.         | Activer la configuration recommandée de `@typescript-eslint`, déjà installée.                                         | S      |
| M15 | Aucun dossier `.github/`                                                                                                                                                   | Pas de CI ni de test. Une erreur de type ou un lien mort part en production au premier push sur `main`.                                                                                                                 | Un workflow GitHub Actions avec `tsc`, `check`, `lint`, `build` et un contrôle des liens internes sur le HTML généré. | M      |
| M16 | `package.json:9`, `.gitignore:27`, `README.md` (Démarrage rapide)                                                                                                          | `npm run dev` exige `nvm use`, donc `.nvmrc`, qui est ignoré par Git : la commande échoue après un clone.                                                                                                               | Versionner `.nvmrc`.                                                                                                  | S      |
| M17 | `README.md`, `src/content/projects/site-perso.md:3` et `:19`                                                                                                               | Le README n'indique ni `cv-pdf` ni `CV_EMAIL`/`CV_TELEPHONE`, et affiche un score « AI Readiness 92/100 » que rien ne justifie. La fiche projet décrit un site « 100% statique » alors qu'il est en `output: "server"`. | Compléter le README, retirer le score, corriger la fiche.                                                             | S      |
| M18 | `package.json:31`, `:50`, `:51` et `:54`                                                                                                                                   | `@vercel/analytics`, `eslint-plugin-prettier`, `postcss` et `prettier-plugin-tailwindcss` ne sont utilisés ni dans le code ni dans la configuration.                                                                    | Les retirer, puis vérifier le build. `@vercel/analytics` reste fourni par l'adaptateur Vercel.                        | S      |
| M19 | `src/components/ContentHeader.astro:7`, `src/styles/global.css:27`, `:39` et `:51`, `src/content/projects/site-perso.md:5`, `public/partages/Scenarios_importer/index.php` | Code mort : propriété `current`, trois classes CSS, champ `heroImage`, fichier PHP servi tel quel.                                                                                                                      | Supprimer.                                                                                                            | S      |
| M20 | `vercel.json`                                                                                                                                                              | 126 sources sont déclarées deux fois. La première suffit, la seconde n'est jamais atteinte.                                                                                                                             | Supprimer les doublons.                                                                                               | S      |

#### Performance et sécurité

| #   | Emplacement                                                                                                                                                         | Problème et conséquence                                                                                      | Correction                                                                                                                    | Effort |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| M21 | `src/pages/articles/index.astro`, `domotique/index.astro`, `voyages/index.astro`, `projects/index.astro`, `tablatures/index.astro`, `world-jam-project/index.astro` | Ces pages sont calculées à chaque visite, sans cache, alors que leur contenu ne change qu'au déploiement.    | Ajouter `export const prerender = true`. Garder l'accueil (tirage aléatoire) et `/cv` (statuts datés) à la demande.           | S      |
| M22 | `src/pages/cv.astro:275`, `src/pages/parcours.astro:460`                                                                                                            | jsPDF (425 Ko, 138 Ko compressés) est chargé à l'ouverture de la page, même sans télécharger le CV.          | Charger `buildCvPdf` par `import()` au clic.                                                                                  | S      |
| M23 | `public/og-default.png`, `src/layouts/Layout.astro:59-60`                                                                                                           | Image de partage de 808 Ko, déclarée en 1200 × 630 alors qu'elle fait 1424 × 752.                            | Recadrer et compresser l'image.                                                                                               | S      |
| M24 | `vercel.json`                                                                                                                                                       | Aucun en-tête de sécurité n'est configuré : le site peut être affiché dans une `iframe` tierce.              | Ajouter `X-Content-Type-Options`, `Referrer-Policy` et `Content-Security-Policy: frame-ancestors 'self'`.                     | S      |
| M25 | `package-lock.json`                                                                                                                                                 | Après `npm audit fix`, il reste 11 vulnérabilités (6 élevées, 5 modérées), surtout dans des outils de build. | Suivre les versions, et évaluer `@astrojs/vercel` 12 à part. Ne pas utiliser `--force`, qui propose un retour à la version 8. | M      |
| M26 | `public/partages/`                                                                                                                                                  | 68 Mo déployés, presque entièrement sans lien depuis le site.                                                | Trier : lier ce qui est utile, retirer le reste.                                                                              | M      |

## 5. À vérifier

- **V1. Consentement AdSense** (`src/layouts/Layout.astro:45-49`) : Google peut afficher un message de consentement configuré dans le compte AdSense, invisible dans le code. À contrôler dans la console AdSense et en navigation privée.
- **V2. Domaine principal** (`astro.config.mjs:12`, `src/data/site.ts:3`) : le canonique et le sitemap utilisent `guillaumebraillon.fr`, le CV et le pied de page `www.guillaumebraillon.fr`. Si Vercel redirige le premier vers le second, les canoniques visent une redirection. À contrôler avec `curl -I https://guillaumebraillon.fr`.
- **V3. Barre oblique finale** (`src/layouts/Layout.astro:19-22`) : les canoniques des pages prérendues finissent par `/`, les liens internes non. Vérifier dans la Search Console si des doublons apparaissent, puis fixer `trailingSlash`.
- **V4. README des projets** (`src/pages/projects/[id].astro:114-117`) : seuls les chemins `public/` sont corrigés. Vérifier que les cinq dépôts sont publics, ont une branche `main` et n'utilisent pas d'autres chemins relatifs.
- **V5. Droits sur les tablatures** (`public/tablatures/`, `astro.config.mjs:13`) : 919 fichiers reprennent des chansons connues et sont soumis aux moteurs de recherche par le sitemap. Leur statut juridique ne peut pas être établi par le code.
- **V6. Liens d'affiliation** : plus de 200 liens `amzn.to` n'ont pas l'attribut `rel="sponsored"`, et une seule mention explicite a été trouvée (`src/content/domotiques/materiel-compatible-jeedom/index.md:28`). Vérifier les obligations du programme Partenaires, et si le compte est encore actif.
- **V7. Protection Formspree** (`src/components/ContactForm.astro:49`) : vérifier que le CAPTCHA personnalisé et la restriction de domaine sont activés dans Formspree. Le code seul ne protège pas l'adresse d'envoi, qui est publique.

## 6. Plan d'action

1. **Fiabiliser le formulaire de contact** (I6, M8), S.
2. **Réparer l'ouverture des PDF sur mobile** (I5), S.
3. **Corriger les 161 liens `/articles` vers `/domotique`**, puis les 42 autres (I1), M.
4. **Trancher sur AdSense**, différer reCAPTCHA et publier les mentions légales (I4, V1), M.
5. **Mettre à jour l'index des tablatures et la recherche avec accents** (M3, M4), S.
6. **Prérendre les listes et charger jsPDF au clic** (M21, M22), S.
7. **Ajouter une CI avec contrôle des liens et de vraies règles ESLint** (M14, M15), M.
