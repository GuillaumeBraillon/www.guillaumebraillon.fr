---
title: "PayStage"
description: "Application de suivi des apprentis en aménagement paysager d’une Maison familiale rurale (MFR). Reprise bénévole du développement d’une application née en vibe coding : remise à plat technique, puis nouvelles fonctionnalités, en binôme avec son créateur côté métier et design."
tech: ["React", "Supabase", "TailwindCSS", "GitHub Actions"]
date: 2026-12-21
siteUrl: "https://paystage.chessy-mfr.org/login"
status: Private
featured: true
---

PayStage réunit dans une même application le centre de formation, les formateurs, les entreprises, les tuteurs et les apprentis. Elle est en ligne et utilisée. Son accès est réservé aux comptes créés par le centre et son code est privé : cette page présente donc le projet sans extrait de code.

## Le point de départ

Sébastien Rivoire, un ami, a lancé l’application en vibe coding, sur une plateforme qui génère le code à partir de demandes en langage naturel. Le résultat était convaincant, mais l’application devenait difficile à faire évoluer.

J’ai rejoint le projet bénévolement en septembre 2026. Depuis, nous le faisons avancer à deux, avec des rôles bien distincts : Sébastien tient celui de product owner, avec la connaissance du métier, les priorités et le design ; j’assure le développement et je l’aide sur la conception et l’organisation du projet.

## La remise à plat

- Retrait des outils de la plateforme d’origine, encore présents dans le code.
- Remplacement des appels à l’ancien serveur par des accès directs à Supabase.
- Migration vers un schéma de données cohérent, avec des compétences gérées en base plutôt qu’écrites dans le code.
- Mise en place d’ESLint, de Prettier et de GitHub Actions : vérification du code à chaque pull request et publication automatique des versions.
- Contrôle des droits côté base de données, et plus seulement dans l’interface.

## Ce que j’ai développé ensuite

- **Comptes et connexion** : invitation par e-mail, activation du compte, réinitialisation du mot de passe et connexion avec Google.
- **Visites d’apprentissage** : création, brouillon, validation et prise de connaissance, avec l’évaluation des compétences.
- **Suivi** : tableau de bord du centre avec les points d’attention, et progression de chaque apprenti.
- **Documents** : export PDF des fiches de visite, par apprenti ou par classe, et export Excel des évaluations.
- **Planning** : import des sessions de l’année depuis un fichier Excel, avec contrôle des données et tests automatisés.
- **Tuteurs** : un rôle dédié et leur gestion par les entreprises.
- **Mobile** : application installable (PWA) et écrans adaptés au téléphone.

## Performance et fiabilité

- **Requêtes optimisées** : index, règles d’accès réécrites et chargements regroupés. Sur un jeu de test de 25 apprentis suivis pendant deux ans, l’export d’une classe est passé d’environ 9 secondes à 0,35 seconde.
- **Environnement de test séparé** : une base dédiée et des migrations versionnées, pour ne pas essayer une modification sur les données réelles.
- **Historique protégé** : un compte, un groupe ou une session qui a un historique s’archive ou se désactive, mais ne se supprime plus.

## L’architecture

- **Interface** : React 19, Tailwind CSS et Radix UI.
- **Données et comptes** : Supabase (PostgreSQL, Row Level Security, Auth et Edge Functions).
- **Qualité et mise en ligne** : GitHub Actions et Vercel.

## Ce que j’en retiens

Le vibe coding permet de donner vie à une idée très vite. Pour la faire durer, il faut ensuite un modèle de données solide, des droits d’accès fiables et des vérifications automatiques. C’est ce passage du prototype à une application maintenable qui m’a intéressé ici.
