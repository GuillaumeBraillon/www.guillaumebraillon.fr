# 🌐 Portfolio Personnel & Laboratoire Technique

> Portfolio professionnel haute performance développé avec Astro et déployé sur Vercel, conçu pour l'accessibilité, l'indexation par les LLM et l'optimisation mobile avancée.

---

## 📑 Table des matières

- [Présentation](#-présentation)
- [Fonctionnalités](#-fonctionnalités)
- [AI Readiness Score](#-ai-readiness-score--92100)
- [Stack technique & Choix d'ingénierie](#-stack-technique--choix-dingénierie)
- [Architecture du projet](#-architecture-du-projet)
- [Images (Cloudinary)](#-images-cloudinary)
- [Historique de conception & Évolutions](#-historique-de-conception--évolutions)
- [Démarrage rapide](#-démarrage-rapide)
- [Contribution & Workflow de développement](#-contribution--workflow-de-développement)
- [Documentation connexe](#-documentation-connexe)

---

## 🎯 Présentation

**[guillaumebraillon.fr](https://guillaumebraillon.fr)** est un portfolio d'ingénierie Fullstack conçu comme un laboratoire de performance et d'ergonomie Web. L'application évite l'overhead des architectures Single Page Applications (SPA) lourdes : Astro génère du HTML côté serveur (pages de contenu prérendues au build, pages dynamiques rendues à la demande sur Vercel), complété par du JavaScript Vanilla hautement optimisé pour l'interaction avec le DOM.

Le site regroupe des projets, des articles, des guides domotique, des récits de voyage, un parcours professionnel interactif avec CV téléchargeable, et une bibliothèque de tablatures. Il met en œuvre des fonctionnalités d'indexation, de recherche et de rendu de documents multi-formats (`.txt`, `.md`, `.pdf`, images), adaptées aux contraintes physiques des terminaux mobiles (écrans horizontaux).

---

## ✨ Fonctionnalités

### 🔍 Moteur de recherche & Filtrage réactif (Module Tablatures)

- **Double stratégie d'affichage client :**
  - Mode Masquage (`hide`) : altère dynamiquement l'arbre DOM pour ne conserver que les lignes pertinentes.
  - Mode Mise en évidence (`highlight`) : conserve la structure globale mais altère l'opacité (`opacity: 0.25`) des éléments non concordants et gère un focus séquentiel autonome.
- **Algorithme de Tokenisation & Highlighting :** Échappement des caractères spéciaux via expression régulière (`escapeRegExp`) et injection de balises sémantiques `<mark>` sans provoquer de fuite de mémoire ou de réécriture destructive du DOM.
- **Optimisation du thread principal :** Déboulonnage (_Debouncing_) calibré à 120 ms sur l'écouteur d'événements `input` afin de prévenir le _layout thrashing_ lors de saisies rapides.
- **Indexation alphabétique adaptative :** Barre d'index _sticky_ calculant dynamiquement les décalages de défilement (`scroll-margin-top: 120px`) pour compenser la présence des barres de navigation globales.

### 📱 Visionneuse de documents native & "Landscape-First UX"

- **Routage par état d'URL :** Analyse du paramètre `?path=` au chargement (`DOMContentLoaded`) pour ouvrir automatiquement un document spécifique ; les chemins sont encodés pour supporter les caractères spéciaux (`#`).
- **Gestion multi-format unifiée :** Détermination du pipeline de rendu au runtime client via un ensemble typé (`Set`) distinguant de manière étanche les flux textuels, graphiques et vectoriels (PDF).
- **Adaptation dynamique à l'orientation (Media Queries physiques) :**
  - Utilisation exclusive des variantes `landscape:` de Tailwind CSS pour transformer la fenêtre modale en application plein écran sans bordures dès que le terminal pivote à 90°.
  - Compression drastique des hauteurs d'en-tête (`landscape:py-1.5`) pour allouer 100 % de la zone utile à la lecture des blocs monolithiques en police à chasse fixe (`font-mono`).
- **Composant d'alerte contextuel :** Affichage d'un avertissement vectoriel (SVG dynamique) incitant à la bascule en mode paysage, masqué automatiquement via le moteur CSS dès que les critères de largeur utile sont validés.

### 🔗 Partage & Interopérabilité Système

- **Hybridation de l'API Share :** Consommation de l'interface asynchrone native `navigator.share` sur les environnements mobiles.
- **Mécanisme de repli (Fallback UX) :** Copie silencieuse dans le presse-papiers (`navigator.clipboard.writeText`) sur les navigateurs de bureau avec mutation de l'état graphique du composant (transition de couleur vers le vert et retour à l'état initial après un timeout de 2000 ms).

### 📝 Contenus éditoriaux

- **Collections Astro typées** (`src/content.config.ts`) : projets, articles, domotique et voyages, avec gestion des brouillons (`draft`) et tags colorés.
- **Projets :** la page d'un projet récupère le README de son dépôt GitHub côté client (rendu par `marked` et assaini par `DOMPurify`), avec repli sur le Markdown local.
- **Voyages :** galeries photo et carte d'itinéraire interactive (Leaflet) pour le road trip en Australie.
- **Images Markdown :** chargement différé, dimensions explicites et zoom au clic (`medium-zoom`).

### 🧭 Parcours & CV

- **Source unique de données** (`src/data/parcours.ts`) alimentant la page `/parcours`, le CV `/cv` et l'export texte.
- **Carrousel du parcours** piloté par le fragment d'URL, accompagné d'une vidéo de présentation.
- **CV PDF généré dans le navigateur** avec jsPDF, sans service tiers.
- **Export NotebookLM :** `npm run export-parcours` produit un texte brut du parcours (`parcours-notebooklm.md`) à importer comme source.

### ✉️ Contact

- Formulaire modal (général et contextuel au CV) envoyé à Formspree en AJAX, protégé par reCAPTCHA v2 et un champ piège (voir [Formulaire de contact](#formulaire-de-contact)).

---

## 📈 AI Readiness Score : 92/100

Ce dépôt applique des standards stricts facilitant son analyse, sa maintenance et son évolution par des agents d'intelligence artificielle ou des LLM (Large Language Models). Le fichier [`CLAUDE.md`](CLAUDE.md) documente l'architecture et les conventions à destination des agents de code.

```
[Structure Sémantique] ██████████████████████████ 25/25
[Encapsulation & Scope] ████████████████████████  23/25
[Contrats de Typage]   ████████████████████████  22/25
[State Management]     ████████████████████████  22/25
```

### Critères d'évaluation :

1. **Sémantique HTML5 & Accessibilité (25/25) :** Structure de document hautement prévisible. L'utilisation systématique de rôles ARIA explicites (`role="dialog"`, `aria-modal="true"`, `aria-label`) fournit un graphe d'accessibilité limpide pour les parseurs automatiques.
2. **Encapsulation des composants (23/25) :** L'architecture d'Astro isole les scripts clients dans des scopes locaux. L'absence d'états globaux partagés ou cachés permet à une IA de modifier la logique interne d'une page sans risque d'effet de bord sur le reste de l'application.
3. **Contrats de Typage Stricts (22/25) :** Définition explicite des structures de données (`type TabFile`, schémas Zod des collections) garantissant une complétion parfaite et limitant drastiquement le taux d'hallucination lors des refactorings de code.
4. **Gestion d'état unifiée par le DOM (22/25) :** Utilisation des attributs de données natifs (`data-*`) comme source de vérité partagée entre le template HTML compilé sur le serveur et le script d'interaction exécuté sur le client.

---

## 🧱 Stack technique & Choix d'ingénierie

### Frontend & Framework

- **Astro 7 :** Zéro JS envoyé au client par défaut. Le site tourne en mode `server` sur Vercel (`@astrojs/vercel`) : les pages de contenu (articles, domotique, voyages, projets, parcours) sont prérendues au build, les autres sont rendues à la demande.
- **Vercel :** hébergement, Web Analytics et Speed Insights ; redirections permanentes des anciennes URLs WordPress dans `vercel.json`.

### Design & Styles

- **Tailwind CSS 4** (plugin Vite, sans fichier de configuration) et `@tailwindcss/typography` : design system atomique inspiré de l'interface GitHub (`bg-[#f6f8fa]`, `border-[#d0d7de]`). Utilisation intensive des modificateurs d'état responsifs avancés pour gérer les orientations matérielles.

### Langage & Logique

- **TypeScript strict & Vanilla JS :** Typage à la compilation pour sécuriser les manipulations de données. Écriture de scripts Vanilla optimisés (utilisation de `requestAnimationFrame` pour les défilements fluides, mise en cache des sélecteurs DOM dans des tableaux typés pour éviter les requêtes redondantes).
- **Qualité :** ESLint (typescript-eslint, eslint-plugin-astro), Prettier, `astro check`.

### Médias

- **Cloudinary :** hébergement et optimisation de toutes les images de contenu (`f_auto`, `q_auto`), via des URLs directes (voir [Images (Cloudinary)](#-images-cloudinary)).

---

## 📂 Architecture du projet

```text
├── src/
│   ├── components/        # Composants Astro réutilisables (en-têtes, miniatures, carte, contact…)
│   ├── content/           # Collections Markdown : projects, articles, domotiques, voyages
│   ├── content.config.ts  # Schémas Zod des collections
│   ├── data/              # Données typées : site, parcours, CV, itinéraires,
│   │                      # index des tablatures, manifeste Cloudinary
│   ├── layouts/
│   │   └── Layout.astro   # Gabarit global (meta, navigation, analytics)
│   ├── lib/               # Utilitaires : collections, miniatures, URLs et plugin rehype Cloudinary
│   ├── pages/             # Routage par fichier (accueil, listes, [id], cv, parcours, tablatures…)
│   ├── scripts/           # Scripts clients (tablatures, carrousel, CV PDF)
│   │                      # et scripts Node (tablatures, export parcours, Cloudinary)
│   └── styles/
│       └── global.css     # Tailwind, thème et styles Markdown (galeries…)
├── public/                # Fichiers statiques : tablatures, vidéos, partages, favicon
├── astro.config.mjs       # Adaptateur Vercel, sitemap, plugins Markdown
├── vercel.json            # Redirections des anciennes URLs
└── tsconfig.json          # Règles strictes de compilation TypeScript
```

---

## 📷 Images (Cloudinary)

Les images de contenu ne sont pas versionnées dans Git : elles sont hébergées sur Cloudinary et servies avec `f_auto,q_auto`. Le fichier `src/data/cloudinary-manifest.json` associe chaque chemin local d'origine à son identifiant Cloudinary et à ses dimensions ; il sert à résoudre les miniatures et à ajouter `width`/`height` aux images Markdown.

Pour ajouter une image :

```bash
# 1. Déposer l'image dans le dossier de l'article et la référencer en chemin relatif
# 2. Vérifier puis envoyer les images (dry-run par défaut)
npm run cloudinary:upload
npm run cloudinary:upload -- --upload
# 3. Remplacer les chemins locaux du Markdown par les URLs Cloudinary
npm run cloudinary:rewrite
npm run cloudinary:rewrite -- --write
```

Le fichier local peut ensuite être supprimé (les images de `src/content` sont ignorées par Git). L'envoi nécessite les identifiants `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` et `CLOUDINARY_API_SECRET` dans le `.env` local ; ils ne doivent jamais être exposés côté client.

---

## ⏳ Historique de conception & Évolutions

### `V1.0.0` — Initialisation & Fondations

- Configuration de l'environnement Astro et du design system minimaliste.
- Implémentation du moteur de recherche initial basé sur le masquage de nœuds HTML.

### `V1.1.0` — Nettoyage du pipeline de données (Data Refactoring)

- **Décision technique majeure :** Dépréciation et retrait complet des scripts de parsing complexes pour les extensions propriétaires lourdes (`.doc`, `.docx`).
- **Optimisation :** Migration complète vers des formats web-natifs standardisés et performants : `.txt` et `.md` pour le traitement textuel asynchrone direct (`fetch().text()`), images optimisées (`.webp`, `.png`) et documents `.pdf` encapsulés ou délégués.

### `V1.2.0` — Refonte Ergonomique & Mobile Landscape Patch

- Détection des limitations physiques d'affichage des lignes à chasse fixe (`font-mono`) en mode portrait sur smartphone (tronquage harmonique).
- Intégration des requêtes média de direction (`landscape`) modifiant l'intégrité de la structure modale.
- Implémentation du système de contrôle de taille de glyphes (`A+` / `A-`) dynamique modifiant l'état du composant de rendu en temps réel.

---

## 🚀 Démarrage rapide

### Configuration requise

- **Node.js** `>= 22.12.0`
- **npm**

### Installation & Lancement

```bash
# 1. Cloner le dépôt de production
git clone https://github.com/GuillaumeBraillon/www.guillaumebraillon.fr.git

# 2. Accéder au répertoire racine
cd www.guillaumebraillon.fr

# 3. Installer les dépendances
npm install

# 4. Configurer les variables d'environnement (à partir de l'exemple)
cp .env.example .env

# 5. Lancer le serveur local (Hot-Reload activé)
npm run dev
```

Le serveur local s'initialise à l'adresse suivante : `http://localhost:4321/`

### Variables d'environnement

| Variable                                                               | Usage                                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------------- |
| `PUBLIC_FORMSPREE_ENDPOINT`                                            | URL du formulaire Formspree (publique)                    |
| `PUBLIC_RECAPTCHA_SITE_KEY`                                            | Clé de site reCAPTCHA (publique)                          |
| `PUBLIC_CLOUDINARY_CLOUD_NAME`                                         | Nom du cloud Cloudinary pour construire les URLs d'images |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Envoi des images, en local uniquement                     |

Les variables `PUBLIC_*` sont intégrées au build : après une modification dans Vercel, il faut redéployer.

### Formulaire de contact

Le formulaire utilise [Formspree](https://formspree.io/) pour transmettre les messages. Créez un
formulaire dans Formspree, configurez l'adresse de réception, puis définissez
`PUBLIC_FORMSPREE_ENDPOINT` avec l'URL de ce formulaire (par exemple
`https://formspree.io/f/xxxxxxxx`) dans un fichier `.env` en local et dans les variables
d'environnement Vercel pour les environnements de déploiement. Cette URL est publique et ne doit
pas contenir de clé secrète.

Pour ajouter Google reCAPTCHA v2, créez une clé de type case à cocher dans la [console
reCAPTCHA](https://www.google.com/recaptcha/admin), en autorisant `localhost` et le domaine du
site, puis définissez `PUBLIC_RECAPTCHA_SITE_KEY` avec la clé de site (publique) dans `.env` et
dans Vercel. Dans les paramètres du formulaire Formspree, activez CAPTCHA, choisissez
**Custom reCAPTCHA** et ajoutez la clé secrète Google. Ne mettez jamais la clé secrète dans le code,
dans `.env` ou dans une variable `PUBLIC_*`. Pour une clé créée dans Google Cloud, le site charge
le script `enterprise.js` correspondant à ce type de clé.

Sans `PUBLIC_FORMSPREE_ENDPOINT`, les formulaires modaux indiquent que le contact n'est pas encore
configuré. Formspree fournit son propre filtrage anti-spam ; le champ piège du formulaire ajoute une
protection simple. L'envoi utilise AJAX pour afficher la confirmation sans quitter la page : le
widget reCAPTCHA personnalisé transmet le jeton à Formspree au lieu d'utiliser son CAPTCHA
interstitiel. Cela ne filtre pas les e-mails envoyés directement à la boîte de réception. Le menu
ouvre le formulaire général dans une modale ; le CV dispose également de son propre formulaire
contextuel, sans quitter la page.

### Commandes

```bash
npm run build                # Build de production pour Vercel (.vercel/output)
npm run fix                  # Prettier + ESLint --fix + tsc + astro check
npm run generate-tablatures  # Régénère l'index des tablatures après ajout ou suppression de fichiers
npm run export-parcours      # Exporte le parcours en texte brut pour NotebookLM
npm run cloudinary:upload    # Envoi des images vers Cloudinary (dry-run par défaut)
npm run cloudinary:rewrite   # Réécriture des images Markdown vers Cloudinary (dry-run par défaut)
```

### Déploiement

Le site est déployé sur [Vercel](https://vercel.com/) : chaque push sur `main` déclenche un déploiement de production.

---

## 🔧 Contribution & Workflow de développement

### Normes de code

- Aucun type implicite `any` toléré dans les blocs applicatifs de scripts.
- Manipulation du DOM : Validation systématique des retours de sélecteurs via des assertions de type optionnelles (`as HTMLElement | null`) pour sécuriser l'exécution.
- Lancer `npm run fix` avant chaque commit.

### Cycle de commit

Le projet est maintenu par un seul développeur : les commits sont faits directement sur `main`, avec des messages en français à l'infinitif.

```bash
git commit -m "Ajouter la carte d'itinéraire des voyages"
git commit -m "Corriger le délai de debounce sur iOS"
git push origin main   # déploie la production sur Vercel
```

---

## 📚 Documentation connexe

- **[Astro Documentation](https://docs.astro.build/)** : Architecture des composants, collections de contenu et adaptateur Vercel.
- **[Tailwind CSS](https://tailwindcss.com/docs)** : Utilisation des modificateurs d'état et requêtes d'orientation.
- **[Cloudinary — Transformations d'images](https://cloudinary.com/documentation/image_transformations)** : Paramètres d'URL (`f_auto`, `q_auto`, `c_limit`…).
- **[Vercel — Astro](https://vercel.com/docs/frameworks/frontend/astro)** : Déploiement et variables d'environnement.
