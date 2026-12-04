// src/data/parcours.ts
// SOURCE UNIQUE du parcours. Trois rendus en dérivent :
// - la page récit (src/pages/parcours.astro) lit directement `chapitres`, `competences`, `recit` ;
// - le CV classique et le PDF lisent `experiences` et `educations`, calculées dans ./cv.ts à partir
//   de `chapitres` et `formations`. Une date ou un intitulé se corrige donc ici, une seule fois.
//
// Chaque chapitre suit Contexte, Action, Résultat, et se termine par un pont vers le suivant.
// Les compétences sont reliées aux chapitres où elles sont acquises puis réutilisées.
//
// Règles :
// - Les lignes marquées TODO attendent tes vrais chiffres. Ne publie rien d’inventé :
//   si tu n’as pas le chiffre, laisse `chiffre` absent, le texte se suffit.
// - Évite les caractères hors WinAnsi (flèches, ≈, etc.) dans ces textes : le PDF jsPDF
//   utilise la police Helvetica intégrée, qui ne les gère pas.
// - Les `actions` sont écrites à la forme nominale (« Migration de… », « Rédaction de… ») : elles
//   se lisent aussi bien en puces dans le récit qu’en paragraphe dans le CV classique, qui les
//   concatène telles quelles. Le « je » est réservé au contexte, aux ponts et à l’accroche.
// - `classique: false` retire un chapitre du CV classique et du PDF ; `classique: { role, company }`
//   y change seulement l’intitulé ou la structure affichés ; `classique: { bref: true }` le range
//   dans le bloc compact « Expérience antérieure » (une ligne : intitulé, structure, période).
// - Un résultat marqué `classique: true` est aussi affiché dans le CV classique et le PDF. Règle :
//   un seul résultat par expérience, le plus concret, pour un CV homogène et léger. (Les formations,
//   elles, reprennent tous leurs résultats.)
// - `profile` et `skills` restent dans ./cv.ts.

const bts = {
  titre: "BTS Informatique de Gestion (IG) - Option Développeur",
  institution: "Lycée B. de Laffemas, Valence",
  annee: "2003",
  details: "Algorithmique, programmation, option Développeur d’applications / Programmeur.",
};

const certificationsOpenEdge = [
  { court: "PASOE", long: "PASOE (Progress Application Server for OpenEdge)" },
  { court: "Corticon Studio", long: "Corticon Studio" },
  { court: "OpenEdge Developer", long: "OpenEdge 11 Developer" },
];

export type Resultat = { texte: string; chiffre?: string; classique?: true };

export type Chapitre = {
  id: string;
  court: string; // libellé court pour les liens internes
  classique?: false | { role?: string; company?: string; bref?: true };
  type: "experience" | "formation" | "projet";
  periode: string;
  titre: string; // poste ou intitulé de la formation
  structure: string;
  finPrevue?: string; // AAAA-MM-JJ, incluse : badge « En cours » affiché jusqu’à cette date
  contexte: string;
  actions: string[];
  resultats: Resultat[];
  competences: string[]; // ids de `competences` travaillées dans ce chapitre
  pont?: string; // transition vers le chapitre suivant
  liens?: { label: string; href: string }[];
};

export type Competence = {
  id: string;
  nom: string;
  acquiseDans: string; // id de chapitre
  reutiliseDans: string[]; // ids de chapitres
  plusValue: string;
};

export const recit = {
  accroche:
    "Depuis plus de vingt ans, je fais la même chose sous des formes différentes : comprendre pourquoi un système tombe en panne, puis le rendre plus simple et plus fiable, souvent en l’automatisant. Je l’ai fait à la hotline, chez les abonnés d’une box, dans ma maison connectée, et je le fais aujourd’hui en code, en full stack JavaScript, avec l’IA en plus.",
  enBref: {
    cible: "CDI Développeur Full Stack JavaScript",
    pointsCles: [
      "Full stack JS : TypeScript, React, Angular, Node.js, plus Ruby on Rails",
      "IA et automatisation : LLM, RAG, agents, n8n, API",
      "Plus de dix ans de support et de terrain avant le développement",
    ],
  },
};

// Date du jour à Paris, au format AAAA-MM-JJ (comparable comme une chaîne).
export const aujourdhui = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export const estEnCours = (chapitre: Chapitre, jour = aujourdhui()) =>
  chapitre.finPrevue !== undefined && jour <= chapitre.finPrevue;

export const chapitres: Chapitre[] = [
  {
    id: "irlande-hp",
    court: "Hewlett-Packard",
    classique: {
      bref: true,
      role: "Hotlineur puis Active Coach",
      company: "Hewlett-Packard, Dublin",
    },
    type: "experience",
    periode: "2003 – 2005",
    titre: "Hotlineur puis Active Coach",
    structure: "Hewlett-Packard Dublin, pour la hotline de Total (via le cabinet CPL)",
    contexte: `BTS Informatique de Gestion en poche (${bts.annee}), je pars en Irlande pour l’été afin de perfectionner mon anglais. J’y reste un an et demi. Après quelques petits emplois, le cabinet CPL me place chez Hewlett-Packard à Dublin, sur la hotline informatique de Total. La hotline se fait en français ; l’anglais, je le pratique au quotidien, en colocation et entre amis.`,
    actions: [
      "Assistance informatique des collaborateurs de Total.",
      "Création de formations et d’outils de travail pour les autres hotlineurs, en tant qu'« Active Coach ».",
    ],
    resultats: [{ texte: "Passage de hotlineur à Active Coach", chiffre: "en 6 mois" }],
    competences: ["anglais", "pedagogie"],
    pont: "Je rentre par l’Australie, en road trip (2005-2006), puis je reviens vers l’informatique de gestion, côté logiciel, à Lyon.",
    liens: [
      {
        label: "Journal d’Irlande",
        href: "https://guillaumebraillon.fr/voyages/irlande-2003-2005",
      },
      {
        label: "Road trip en Australie",
        href: "https://guillaumebraillon.fr/voyages/road-trip-en-australie-2005-2006",
      },
    ],
  },
  {
    id: "cegid",
    court: "CEGID",
    classique: { bref: true },
    type: "experience",
    periode: "Nov. 2006 – Oct. 2008",
    titre: "Technicien support progiciel",
    structure: "CEGID, Lyon",
    contexte:
      "CEGID édite des logiciels de comptabilité et de paie pour les entreprises. Je rejoins son support technique à mon retour d’Australie.",
    actions: [
      "Accompagnement des clients dans l’utilisation des logiciels et résolution de leurs incidents.",
      "Interventions directes sur les bases de données SQL pour débloquer les situations.",
    ],
    resultats: [
      {
        texte:
          "Deux ans d’incidents résolus sur des logiciels métier critiques (paie, comptabilité)",
      },
    ],
    competences: ["sql", "diagnostic"],
    pont: "Au support, je vois les problèmes de loin, par téléphone. Je veux les résoudre sur place, chez le client.",
  },
  {
    id: "free",
    court: "Free",
    classique: { bref: true, role: "Technicien terrain, expert réseau", company: "Free, Lyon" },
    type: "experience",
    periode: "Oct. 2008 – Mars 2018",
    titre: "Technicien terrain — dépannage et expertise réseau",
    structure: "Free - Protelco, Lyon (presqu’île)",
    contexte:
      "Free recrute aux grandes heures de l’ADSL et je veux faire partie de l’aventure. Après deux semaines de formation à Paris aux bases de la téléphonie, je suis affecté au secteur de la presqu’île de Lyon.",
    actions: [
      "Dépannage des abonnés Freebox à leur domicile.",
      "Expertises de lignes en collaboration avec France Télécom.",
      "Formations internes, dont la fibre optique.",
    ],
    resultats: [
      {
        texte: "Technicien senior au bout d’un an, puis expert trois ans plus tard",
        chiffre: "2 promotions",
      },
      { texte: "Près de dix ans dans le poste", chiffre: "9 ans et demi" },
    ],
    competences: ["diagnostic"],
    pont: "En 2018, Free externalise la fibre et mon métier change. Depuis des années, je bricole la domotique, d’abord sur mon site perso, puis sur La Domo Pratique que je crée en parallèle de Free : je décide de m’y consacrer.",
  },
  {
    id: "domo-pratique",
    court: "La Domo Pratique",
    classique: {
      role: "Rédacteur Technique & Administrateur Web",
      company: "La Domo Pratique, Lyon",
    },
    type: "projet",
    periode: "Avril 2018 – Sept. 2019",
    titre: "Fondateur et rédacteur du site La Domo Pratique",
    structure: "Auto-entrepreneur, Lyon",
    contexte:
      "Je construis depuis longtemps des automatisations pour ma maison et je publie mes premiers articles sur mon site perso, pendant que je travaille chez Free. Je veux en faire une vraie source de revenu : je crée La Domo Pratique, un site spécialisé en domotique, en parallèle de Free, puis je m’y consacre à 100% après mon départ.",
    actions: [
      "Création et administration d’un site spécialisé en domotique.",
      "Rédaction de tutoriels sur Jeedom, MQTT, Raspberry Pi, Linux, NAS Synology et la virtualisation.",
      "Tests de matériel envoyé par des marques (Xiaomi, Dreame, Gearbest…).",
      "Accompagnement de la communauté sur Jeedom, les objets connectés et les intégrations.",
      "Mise en place d’environnements domotiques, d’intégrations matérielles et d’automatisations avancées.",
      "Services d’assistance domotique en ligne.",
    ],
    resultats: [
      {
        texte: "Un site lu chaque jour par une large audience",
        chiffre: "des milliers de visites par jour",
        classique: true,
      },
      {
        texte:
          "Un revenu très variable d’un mois à l’autre, environ 1 500 € lors des meilleurs mois",
        chiffre: "1 500 € / mois",
      },
      {
        texte: "Les tutoriels encore valables sont toujours en ligne",
        chiffre: "près de 100 articles",
      },
    ],
    competences: ["automatisation", "pedagogie", "anglais"],
    pont: "Le site ne devient pas une source de revenu suffisante : je le garde comme loisir, y compris pendant mon poste en ESN. Mais scripts, intégrations et API, c’est déjà du développement, et je veux le faire en professionnel, avec une vraie formation.",
    liens: [{ label: "Tutoriels domotique", href: "https://guillaumebraillon.fr/domotique" }],
  },
  {
    id: "poec",
    court: "POEC Java",
    type: "formation",
    periode: "2019",
    titre: "POEC Développeur Back-end Java J2EE",
    structure: "Human Booster, Lyon",
    contexte:
      "Je développe en autodidacte depuis 2001, d’abord des sites en PHP, puis avec WordPress, et je veux en faire mon métier.",
    actions: [
      "Formation à Java J2EE, Spring Boot et Hibernate.",
      "Modélisation UML et conception de bases de données.",
    ],
    resultats: [{ texte: "Embauché comme développeur full stack à l’issue de la formation" }],
    competences: ["archi-back"],
    pont: "Une ESN lyonnaise m’embauche : je passe du bricolage du soir au développement à plein temps.",
  },
  {
    id: "sistema",
    court: "Sistema-Strategy",
    type: "experience",
    periode: "Janv. 2020 – Mars 2022",
    titre: "Développeur Full Stack",
    structure: "Sistema-Strategy, ESN, Lyon",
    contexte:
      "L’ESN est spécialisée dans Progress OpenEdge. Je suis placé chez différents clients, dont GL Events pour ma dernière mission. Les projets sont confidentiels, je ne peux donc pas les détailler.",
    actions: [
      "Développement d’applications web et mobiles avec React, React Native, Node.js, Express et TypeScript, pour des clients et des projets internes.",
      "Conception d’API REST et manipulation de bases de données MySQL et SQL Server.",
      `Maintenance d’applications Progress OpenEdge et obtention de trois certifications en 2021 (${certificationsOpenEdge.map((c) => c.court).join(", ")}).`,
    ],
    resultats: [
      {
        texte: "Certifications Progress obtenues pour répondre aux besoins de l’ESN",
        chiffre: "3 certifications",
        classique: true,
      },
      { texte: "Des projets mis en place chez plusieurs clients successifs" },
      // TODO : nombre de clients ou de missions, et un résultat de projet (délai, nombre d’utilisateurs)
    ],
    competences: ["fullstack-js", "polyvalence", "sql", "archi-back"],
    pont: "L’ESN m’a donné la polyvalence, mais je mets en place un projet puis je passe chez un autre client. Je veux suivre un produit dans la durée, chez un client final, en JavaScript.",
  },
  {
    id: "umi",
    court: "United Motion Idea",
    type: "experience",
    periode: "Mai 2022 – Févr. 2026",
    titre: "Développeur Full Stack JavaScript, expert automatisations et IA",
    structure: "United Motion Idea, Lyon",
    contexte:
      "J’arrive dans une entreprise d’une trentaine d’employés en pleine croissance. Après une levée de fonds de 5 millions en juillet 2022, elle atteint environ 80 employés. L’application Angular/Node.js est maintenue par l’équipe technique au complet jusqu’en 2025. La direction n’anticipe pas les évolutions des besoins métier, et l’application devient difficile à faire évoluer et à maintenir. Malgré cette croissance, l’entreprise est ensuite fragilisée financièrement et réduit ses effectifs dans les équipes techniques, commerciales et métiers. Les juniors et les responsables techniques sont licenciés. L’équipe technique, qui compte jusqu’à une quinzaine de personnes, passe à deux; ses deux derniers membres, dont moi, partent lors du dépôt de bilan. L’entreprise est placée en redressement judiciaire et l’actif est ensuite racheté par une autre entreprise.",
    actions: [
      "Conception et développement d’applications web Full Stack (Angular, Node.js, NestJS, TypeScript) en méthodologie Agile/Scrum, avec participation aux choix techniques et à l’évolution du système d’information.",
      "Bases de données MongoDB et Redis, conteneurisation Docker, hébergement sur Google Cloud, messagerie Kafka et supervision avec Datadog.",
      "Après le licenciement des juniors et des responsables techniques, prise en charge dans l’urgence de la migration de l’application Angular/Node.js, devenue difficile à maintenir et inadaptée à des besoins métier profondément transformés, vers une solution no-code reposant sur n8n et des outils tiers.",
      "Conception de workflows d’automatisation avec n8n, intégration d’APIs et de solutions d’IA.",
      "Mise en place d’outils internes pour améliorer les processus métiers.",
      "Administration du système d’information, gestion du parc Apple (ordinateurs, iPhone, Apple Business Manager) et support technique de niveau 1 à 3, repris au fil des départs.",
    ],
    resultats: [
      {
        texte:
          "Solution rapidement déployable et adaptée aux besoins métier en forte évolution, capable de monter en charge et maintenable par une équipe réduite à deux personnes, tout en maîtrisant les coûts.",
        chiffre: "des dizaines de workflows n8n",
      },
      {
        texte: "Mon périmètre s’élargit à mesure que l’équipe technique se réduit",
        chiffre: "équipe tech de 15 à 2",
        classique: true,
      },
      {
        texte:
          "Parc Apple géré de bout en bout, jusqu’à la réinitialisation et la revente du matériel en interne ou à des entreprises voisines",
      },
    ],
    competences: ["fullstack-js", "automatisation", "diagnostic", "ia", "sql"],
    pont: "Après le licenciement économique, je transforme la période qui s’ouvre en montée en compétences : l’IA, que j’intégrais déjà dans mes workflows, devient mon sujet principal.",
  },
  {
    id: "le-wagon",
    court: "Le Wagon",
    classique: { company: "Le Wagon, Lyon" },
    type: "formation",
    periode: "2026",
    titre: "AI Software : développement web full-stack et intégration d’IA",
    structure: "Le Wagon, Lyon (dans le cadre du CSP)",
    finPrevue: "2026-12-17", // cours jusqu’au 11/12, épreuves de certification les 16 et 17/12
    contexte:
      "Après le licenciement économique, je mets à profit mon CSP pour passer du développement classique au développement assisté par l’IA et à l’intégration de LLM dans les applications.",
    actions: [
      "Ruby et programmation orientée objet, SQL, PostgreSQL et Active Record.",
      "Applications full-stack avec Ruby on Rails, Hotwire (Stimulus, Turbo) et Vue.js, authentification et autorisations (Devise, Pundit), temps réel avec Action Cable.",
      "Tâches de fond (Active Job, Sidekiq), stockage de médias (Active Storage, Cloudinary) et cartographie (Mapbox, Geocoder).",
      "Intégration de LLM avec ruby_llm, RAG et embeddings avec pgvector, agents IA.",
      "Programmation assistée par l’IA (Claude Code, Cursor, GitHub Copilot), Git/GitHub et déploiement sur Heroku.",
    ],
    resultats: [
      // TODO : après les résultats, remplacer par « Certification RNCP39261 de niveau 6 (équivalent Bac+3/4) ».
      {
        texte:
          "Préparation de la certification RNCP39261 de niveau 6 (équivalent Bac+3/4), épreuves les 16 et 17 décembre 2026",
        chiffre: "niveau 6",
      },
      { texte: "Projet de fin de formation livré en équipe : live_memories" },
    ],
    competences: ["rails", "ia", "automatisation", "polyvalence", "sql"],
    pont: "La formation se conclut par un projet en équipe, où je mets Rails et l’IA au service d’une idée qui me tient à coeur : la musique live.",
  },
  {
    id: "live-memories",
    court: "live_memories",
    classique: {
      role: "Projet de fin de formation, développement full stack Rails et IA",
      company: "live_memories, Le Wagon Lyon",
    },
    type: "projet",
    periode: "Nov. – Déc. 2026", // TODO : vérifier les dates
    titre: "Co-développeur de live_memories",
    structure: "Projet d’équipe de 4 développeurs, Le Wagon Lyon",
    finPrevue: "2026-12-11", // jour de la démo publique
    contexte:
      "Après un concert, les souvenirs sont éparpillés dans les téléphones de centaines de fans. Nous sommes quatre à rejoindre le projet live_memories, porté par l’un d’entre nous : une communauté qui réunit les fans d’un même concert avant, pendant et après l’événement. Fort de mon expérience en entreprise, je m’attache à structurer le travail de l’équipe.",
    actions: [
      "Structuration de la répartition des tâches et diffusion des bonnes pratiques de développement au sein de l’équipe.",
      "Conception et développement en équipe d’une application Ruby on Rails : concerts, salles, artistes, médias et avis.",
      "Recherche de concert, inscription et chat dédié à chaque événement, pour organiser covoiturage et rencontres avant le concert.",
      "Partage de photos et de vidéos pendant le concert, puis exploration des médias des autres fans présents.",
      "Proposition d’événements, de salles et d’artistes par les utilisateurs, validés par un administrateur ou par un LLM.",
      // TODO : ajouter une action sur les fonctionnalités que tu as codées toi-même.
      // TODO : import des concerts via une API externe (Sowprog) si l’accès est validé.
    ],
    resultats: [
      {
        texte: "Application déployée et présentée en démo publique le 11 décembre 2026",
        chiffre: "équipe de 4",
        classique: true,
      },
    ],
    competences: ["rails", "ia"],
    pont: "Début 2027, je poursuis le développement de live_memories et de mes autres projets personnels en cours, tout en cherchant un CDI de développeur full stack JavaScript.",
    liens: [
      // TODO : remplacer par le nom de domaine de la démo après le 11 décembre.
      { label: "Voir l’application", href: "https://live-memories-07be1e8937f6.herokuapp.com/" },
      // TODO : remplacer par ton fork après la formation.
      { label: "Code source (GitHub)", href: "https://github.com/Raphaelsanchez59/live_memories" },
    ],
  },
];

export const competences: Competence[] = [
  {
    id: "fullstack-js",
    nom: "Full stack JavaScript (TypeScript, React, Angular, Node.js)",
    acquiseDans: "sistema",
    reutiliseDans: ["umi"],
    plusValue:
      "Prendre une fonctionnalité de bout en bout, de l’interface à l’API et à la base de données, dans une seule stack.",
  },
  {
    id: "rails",
    nom: "Ruby on Rails",
    acquiseDans: "le-wagon",
    reutiliseDans: ["live-memories"],
    plusValue:
      "Livrer vite une application complète en m’appuyant sur les conventions du framework, un atout de plus à côté de la stack JavaScript.",
  },
  {
    id: "anglais",
    nom: "Anglais professionnel",
    acquiseDans: "irlande-hp",
    reutiliseDans: ["sistema", "umi", "le-wagon"],
    plusValue: "Lire la documentation internationale sans intermédiaire.",
  },
  {
    id: "pedagogie",
    nom: "Pédagogie et transmission",
    acquiseDans: "irlande-hp",
    reutiliseDans: ["cegid", "free", "domo-pratique"],
    plusValue: "Expliquer clairement un sujet technique : formations, tutoriels.",
  },
  {
    id: "sql",
    nom: "SQL et bases de données",
    acquiseDans: "cegid",
    reutiliseDans: ["sistema", "umi", "le-wagon"],
    plusValue: "Penser les données avant l’application, et savoir intervenir dessus en urgence.",
  },
  {
    id: "diagnostic",
    nom: "Diagnostic méthodique",
    acquiseDans: "free",
    reutiliseDans: ["domo-pratique", "umi"],
    plusValue:
      "Isoler la cause d’une panne dans une chaîne complexe, le réflexe qui sert au débogage comme au support de niveau 1 à 3.",
  },
  {
    id: "automatisation",
    nom: "Automatisation et IoT",
    acquiseDans: "domo-pratique",
    reutiliseDans: ["umi", "le-wagon"],
    plusValue:
      "Conserver une vue d’ensemble de l’installation pour éviter les conflits entre équipements et scénarios, et rendre la maison connectée aussi autonome que possible avec un comportement cohérent et logique.",
  },
  {
    id: "archi-back",
    nom: "Architecture back-end (Java, Spring)",
    acquiseDans: "poec",
    reutiliseDans: ["sistema"],
    plusValue: "Structurer une API et un modèle de données proprement, quel que soit le langage.",
  },
  {
    id: "polyvalence",
    nom: "Montée en compétence rapide",
    acquiseDans: "sistema",
    reutiliseDans: ["umi", "le-wagon"],
    plusValue: "M’adapter rapidement aux technologies et aux contraintes d’un projet donné.",
  },
  {
    id: "ia",
    nom: "Intégration d’IA (LLM, agents)",
    acquiseDans: "umi",
    reutiliseDans: ["le-wagon", "live-memories"],
    plusValue:
      "Passer de l’IA branchée dans un workflow à l’IA intégrée dans le code d’une application.",
  },
];

export type Formation =
  | { chapitre: string } // titre, établissement, année et détails dérivés du chapitre
  | { titre: string; institution: string; annee: string; details: string }; // hors récit

// Du plus récent au plus ancien, comme dans le CV classique.
export const formations: Formation[] = [
  { chapitre: "le-wagon" },
  {
    titre: "Certifications Progress OpenEdge",
    institution: "Progress Software",
    annee: "2021",
    details: `${certificationsOpenEdge.map((c) => c.long).join(", ")}.`,
  },
  { chapitre: "poec" },
  { titre: bts.titre, institution: bts.institution, annee: bts.annee, details: bts.details },
];
