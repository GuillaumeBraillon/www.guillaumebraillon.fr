# Audit du projet guillaumebraillon.fr

Audit du 23 décembre 2026, sur le commit `7d857b5`. Aucun fichier d'audit antérieur n'existait : tous les constats sont nouveaux.

Mis à jour le même jour : C1 (faille Vite), I1 (liens internes), I2 (téléchargements), I3 (descriptions), I4 (scripts Google), I5 (PDF sur mobile), I6 (formulaire de contact), M3 et M4 (liste et recherche des tablatures) et M8 (tutoiement) sont corrigés et retirés. Les numéros des autres constats sont conservés, les numéros de ligne sont ceux du commit audité.

Effort : **S** = petit correctif localisé, **M** = plusieurs fichiers ou contenus à revoir, **L** = chantier.

## 1. Résumé

Le site est en ligne, le build, les types et le lint passent, et aucun secret n'a été trouvé dans le code ni dans l'historique Git.
**Prêt pour la production : oui.** Aucun constat ne bloque le site ni n'expose de données de visiteurs.
Il ne reste que des constats mineurs.

### Résultats des vérifications

| Vérification          | Résultat                                                            |
| --------------------- | ------------------------------------------------------------------- |
| `npm run tsc`         | OK                                                                  |
| `npm run check`       | OK, 0 erreur, 0 avertissement                                       |
| `npm run lint`        | OK, règles TypeScript recommandées actives                          |
| `npm run build`       | OK, 113 pages prérendues                                            |
| `npm run check-links` | OK, 0 lien cassé, 0 image introuvable                               |
| `prettier . --check`  | Échec sur 1 fichier : `src/content/articles/le-daltonisme/index.md` |
| `npm audit`           | 11 vulnérabilités : 6 élevées, 5 modérées (voir M25)                |
| Tests                 | Aucun test automatisé dans le projet                                |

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

- Fichiers de `public/partages` : 68 Mo déployés, dont 9 fichiers seulement sont liés depuis le site.

## 3. Points forts

- **Source unique du parcours** : `src/data/parcours.ts` alimente `/parcours`, `/cv`, le PDF et l'export texte. `src/data/cv.ts` ne fait que dériver.
- **Secrets bien séparés** : `.env` n'a jamais été commité, les coordonnées du CV restent hors du code public (`src/scripts/export-cv-pdf.ts:27-29`), et le script d'envoi masque les identifiants dans ses erreurs (`src/scripts/upload-cloudinary.mjs:154`).
- **Scripts Cloudinary prudents** : simulation par défaut, contrôle des collisions, manifeste écrit de façon atomique.
- **HTML distant assaini** : le README GitHub passe par DOMPurify avant insertion (`src/pages/projects/[id].astro:121`), et le Markdown local sert de repli.
- **Carrousel du parcours** : navigation par hash, annonces pour lecteurs d'écran et respect de `prefers-reduced-motion`.
- **TypeScript strict** sans `any` ni `@ts-ignore`.

## 4. Constats

### Mineur

#### Accessibilité

| #   | Emplacement                                  | Problème et conséquence                                                                                               | Correction                                                                                                                        | Effort |
| --- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------ |
| M12 | `src/scripts/tablatures.ts` (`openTabModal`) | Le focus n'est ni déplacé ni retenu dans la visionneuse : difficile à utiliser au clavier ou avec un lecteur d'écran. | Utiliser un `<dialog>` avec `showModal()`, comme `ContactDialog.astro`.                                                           | M      |
| M13 | `src/content/**` (90 pages)                  | 90 pages ont plusieurs `<h1>` et 568 images Markdown sur 1 371 n'ont pas de texte alternatif.                         | Décaler les titres Markdown d'un niveau avec un petit plugin rehype, puis traiter les textes alternatifs des pages les plus lues. | M      |

#### Performance et sécurité

| #   | Emplacement         | Problème et conséquence                                                                                      | Correction                                                                                                                    | Effort |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| M25 | `package-lock.json` | Après `npm audit fix`, il reste 11 vulnérabilités (6 élevées, 5 modérées), surtout dans des outils de build. | Suivre les versions, et évaluer `@astrojs/vercel` 12 à part. Ne pas utiliser `--force`, qui propose un retour à la version 8. | M      |
| M26 | `public/partages/`  | 68 Mo déployés, presque entièrement sans lien depuis le site.                                                | Trier : lier ce qui est utile, retirer le reste.                                                                              | M      |

## 5. À vérifier

- **V3. Barre oblique finale** (`src/layouts/Layout.astro:19-22`) : les canoniques des pages prérendues finissent par `/`, les liens internes non. Vérifier dans la Search Console si des doublons apparaissent, puis fixer `trailingSlash`.
- **V4. README des projets** (`src/pages/projects/[id].astro:114-117`) : seuls les chemins `public/` sont corrigés. Vérifier que les cinq dépôts sont publics, ont une branche `main` et n'utilisent pas d'autres chemins relatifs.
- **V7. Protection Formspree** (`src/components/ContactForm.astro:49`) : vérifier que le CAPTCHA personnalisé et la restriction de domaine sont activés dans Formspree. Le code seul ne protège pas l'adresse d'envoi, qui est publique.

## 6. Plan d'action

Toutes les étapes prévues sont faites. Les constats mineurs ci-dessus peuvent être traités au fil de l'eau.
