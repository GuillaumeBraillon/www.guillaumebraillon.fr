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
//   sont affichées en puces dans le récit comme dans le CV classique. Le « je » est réservé au
//   contexte, aux ponts et à l’accroche.
// - Graphies : « full stack » sans trait d’union, « processus métier », « d’API », « API REST ».
// - `classique: false` retire un chapitre du CV classique et du PDF ; `classique: { role, company }`
//   y change seulement l’intitulé ou la structure affichés ; `classique: { bref: true }` le range
//   dans le bloc compact « Expérience antérieure » (une ligne : intitulé, structure, période).
// - Un résultat marqué `classique: true` est aussi affiché dans le CV classique et le PDF. Règle :
//   un seul résultat par expérience, le plus concret, pour un CV homogène et léger. (Les formations,
//   elles, reprennent tous leurs résultats.)
// - `projetsPersonnels` alimente la rubrique « Projets » du CV classique et du PDF.
// - `profile` et `skills` restent dans ./cv.ts.

const bts = {
  titre: "BTS Informatique de Gestion (IG) - Option Développeur",
  institution: "Lycée B. de Laffemas, Valence",
  annee: "2003",
  details: "Algorithmique, programmation, option Développeur d’applications / Programmeur.",
};

export type Resultat = { texte: string; chiffre?: string; classique?: true };

export type Chapitre = {
  id: string;
  court: string; // libellé court pour les liens internes
  classique?: false | { role?: string; company?: string; bref?: true };
  type: "experience" | "formation" | "projet";
  periode: string;
  titre: string; // poste ou intitulé de la formation
  structure: string;
  debutPrevu?: string; // AAAA-MM-JJ : badge « À venir » affiché avant cette date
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

// Projets du plus récent au plus ancien. Présentations complètes dans src/content/projects/.
// `prive: true` : dépôt privé, `href` mène alors à la fiche ou à l’application, pas à GitHub.
export const projetsPersonnels: {
  nom: string;
  description: string;
  technos: string[];
  href: string;
  prive?: true;
}[] = [
  {
    nom: "PayStage",
    description:
      "Application de suivi des apprentis d’un centre de formation (MFR), en ligne et utilisée. Développement assuré bénévolement depuis septembre 2026, avec son créateur en product owner, à partir d’une version née en vibe coding : migration vers Supabase, CI/CD, droits d’accès, visites d’apprentissage, exports PDF et PWA",
    technos: ["React", "Supabase", "Tailwind CSS", "GitHub Actions"],
    href: "https://www.guillaumebraillon.fr/projects/paystage",
    prive: true,
  },
  {
    nom: "Road Stories",
    description:
      "PWA mobile dont l’agent IA choisit ses sources pour raconter à voix haute les lieux traversés en voiture",
    technos: ["React", "TypeScript", "Vite", "Gemini", "Vercel Edge Functions"],
    href: "https://github.com/GuillaumeBraillon/road-stories",
  },
  {
    nom: "EV Cost & Charge Optimizer",
    description: "PWA d’analyse et d’optimisation des coûts de recharge d’un véhicule électrique",
    technos: ["React", "TypeScript", "Supabase", "n8n", "GitHub Actions"],
    href: "https://github.com/GuillaumeBraillon/EV-Charge-Tracker",
  },
  {
    nom: "Budget App Familial",
    description: "Application full stack de gestion de budget partagée entre les membres du foyer",
    technos: ["React", "Node.js", "Astro", "Supabase"],
    href: "https://github.com/GuillaumeBraillon/family-budget",
  },
];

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

export type StatutPlanifie = "À venir" | "En cours";

// Statut d’un chapitre daté (formation à venir ou en cours), sinon `undefined`.
export const statutPlanifie = (
  chapitre: Chapitre,
  jour = aujourdhui()
): StatutPlanifie | undefined => {
  if (chapitre.finPrevue === undefined || jour > chapitre.finPrevue) return undefined;
  return chapitre.debutPrevu !== undefined && jour < chapitre.debutPrevu ? "À venir" : "En cours";
};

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
    periode: "Juin 2004 – Mai 2005",
    titre: "Hotlineur puis Active Coach",
    structure: "Hewlett-Packard Dublin, pour la hotline de Total (via le cabinet CPL)",
    contexte: `BTS Informatique de Gestion en poche (${bts.annee}), je pars en Irlande pour l’été afin de perfectionner mon anglais. J’y reste près de deux ans. Après quelques petits emplois, le cabinet CPL me place chez Hewlett-Packard à Dublin, sur la hotline informatique de Total. La hotline se fait en français ; l’anglais, je le pratique au quotidien, en colocation et entre amis.`,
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
      "Création et administration d’un site spécialisé en domotique, accompagnement de sa communauté et assistance en ligne.",
      "Rédaction de tutoriels sur Jeedom, MQTT, Raspberry Pi, Linux, NAS Synology et la virtualisation, et tests de matériel envoyé par des marques (Xiaomi, Dreame, Gearbest…).",
      "Mise en place d’environnements domotiques, d’intégrations matérielles et d’automatisations avancées.",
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
    periode: "Sept. – Déc. 2019",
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
      "Maintenance d’applications Progress OpenEdge, la spécialité de l’ESN.",
    ],
    resultats: [
      {
        texte: "Montée en compétences sur Progress OpenEdge pour répondre aux besoins de l’ESN",
        chiffre: "3 formations, 1 certification",
      },
      { texte: "Des projets mis en place chez plusieurs clients successifs", classique: true },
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
    titre: "Développeur Full Stack",
    structure: "United Motion Idea, Lyon",
    contexte:
      "J’arrive dans une entreprise d’une trentaine d’employés en pleine croissance, qui en compte environ 80 après une levée de fonds en 2022. L’équipe technique, qui réunit jusqu’à une quinzaine de personnes, développe et maintient l’application Angular/Node.js. Les besoins métier évoluent ensuite fortement, puis l’entreprise réduit ses effectifs pour des raisons économiques. Je poursuis le travail en équipe réduite, avec un périmètre élargi, jusqu’à mon licenciement économique début 2026.",
    actions: [
      "Conception et développement d’applications web full stack (Angular, Node.js, NestJS, TypeScript, MongoDB, Redis) en équipe Agile/Scrum, avec participation aux choix techniques.",
      "Développement d’outils internes : dashboard, base de connaissances et accès centralisé aux outils internes et tiers, reliés à n8n.",
      "Migration de l’application Angular/Node.js vers des workflows n8n et des outils tiers, pour suivre l’évolution des besoins métier.",
      "Intégration d’IA dans les workflows : résumés automatiques d’entretiens vidéo avec les clients, analyse et traitement de données.",
      "Environnement technique : Docker, Google Cloud, Kafka et Datadog.",
      "Prise en charge, en plus du développement, du rôle de responsable du système d’information (administration, parc Apple, support de niveau 1 à 3) et de référent automatisation et IA.",
    ],
    resultats: [
      {
        texte:
          "Solution adaptée à des besoins métier en forte évolution, maintenable par une équipe de deux personnes",
        chiffre: "des dizaines de workflows n8n",
        classique: true,
      },
      {
        texte:
          "Périmètre élargi du développement à l’ensemble du système d’information, en autonomie",
      },
      {
        texte:
          "Parc Apple géré de bout en bout, jusqu’à la réinitialisation et la revente du matériel",
      },
    ],
    competences: ["fullstack-js", "automatisation", "diagnostic", "ia", "sql"],
    pont: "Après le licenciement économique, je transforme la période qui s’ouvre en montée en compétences : je code mes propres projets, et l’IA, que j’intégrais déjà dans mes workflows, y prend une place centrale.",
  },
  {
    id: "projets-perso",
    court: "Projets personnels",
    classique: false, // le CV classique affiche `projetsPersonnels` dans la rubrique « Projets »
    type: "projet",
    periode: "Depuis févr. 2026",
    titre: "Autoformation et projets personnels",
    structure: "Projets publics sur GitHub et application d’un centre de formation",
    contexte:
      "Le code de mes expériences professionnelles est privé, je ne peux pas le montrer. Je consacre donc cette période à des applications personnelles, dont le code est public : je reviens à React et TypeScript, et je mets en pratique le développement assisté par l’IA. En septembre, je reprends aussi bénévolement le développement de PayStage, une application qu’un ami a créée en vibe coding et qu’il n’arrivait plus à faire évoluer ; il garde le rôle de product owner.",
    actions: [
      ...projetsPersonnels.map((p) => `${p.nom} : ${p.description} (${p.technos.join(", ")}).`),
      "Pratique de Vue.js, d’OpenAPI, de l’API OpenAI et du CI/CD en autoformation.",
    ],
    resultats: [
      { texte: "PayStage est en ligne et utilisée par un centre de formation" },
      { texte: "Trois applications au code public", chiffre: "3 applications" },
    ],
    competences: ["fullstack-js", "ia", "automatisation"],
    pont: "Pour structurer ces acquis et les faire reconnaître, je rejoins une formation certifiante.",
    liens: projetsPersonnels.map((p) => ({
      label: p.prive ? p.nom : `${p.nom} (GitHub)`,
      href: p.href,
    })),
  },
  {
    id: "le-wagon",
    court: "Le Wagon",
    classique: {
      role: "Concepteur développeur d’applications web, certification RNCP de niveau 6",
      company: "Le Wagon, Lyon (formation AI Software)",
    },
    type: "formation",
    periode: "Oct. – Déc. 2026",
    titre: "AI Software : développement web full stack et intégration d’IA",
    structure: "Le Wagon, Lyon (dans le cadre du CSP)",
    finPrevue: "2026-12-17", // cours du 13/10 au 11/12, examens les 16 et 17/12
    contexte:
      "Je mets à profit mon CSP pour passer du développement classique au développement assisté par l’IA et à l’intégration de LLM dans les applications.",
    actions: [
      "Ruby et programmation orientée objet, SQL, PostgreSQL et Active Record.",
      "Applications full stack avec Ruby on Rails, Hotwire (Stimulus, Turbo) et Vue.js, authentification et autorisations (Devise, Pundit), temps réel avec Action Cable.",
      "Tâches de fond (Active Job, Sidekiq), stockage de médias (Active Storage, Cloudinary) et cartographie (Mapbox, Geocoder).",
      "Intégration de LLM avec ruby_llm, RAG et embeddings avec pgvector, agents IA.",
      "Programmation assistée par l’IA (Claude Code, Cursor, GitHub Copilot), Git/GitHub et déploiement sur Heroku.",
    ],
    resultats: [
      {
        texte:
          "Certification « Concepteur développeur d’applications web » (RNCP39261, niveau 6, équivalent Bac+3/4) obtenue en décembre 2026",
        chiffre: "niveau 6",
      },
      {
        texte:
          "Projet de fin de formation en équipe de 4 : live_memories, application Rails qui réunit les fans d’un même concert",
      },
    ],
    competences: ["rails", "ia", "automatisation", "polyvalence", "sql"],
    pont: "Pour aller plus loin dans le développement assisté par l’IA, j’enchaîne avec une formation courte consacrée au travail avec des agents IA, tout en cherchant un CDI de développeur full stack JavaScript.",
    liens: [
      {
        label: "live_memories (GitHub)",
        href: "https://github.com/GuillaumeBraillon/live_memories",
      },
    ],
  },
  {
    id: "ai-assisted",
    court: "AI-Assisted Software Development",
    classique: { company: "Le Wagon, en ligne" },
    type: "formation",
    periode: "Janv. 2027",
    titre: "AI-Assisted Software Development : développement logiciel avec des agents IA",
    structure: "Le Wagon, en ligne",
    debutPrevu: "2027-01-25",
    finPrevue: "2027-01-29",
    contexte:
      "Après la certification AI Software, je veux industrialiser ma façon de travailler avec les agents IA : leur confier du code, oui, mais avec la même exigence de qualité que dans une équipe de développement.",
    actions: [
      "Spécification d’une fonctionnalité et cadrage du travail de l’agent IA.",
      "Supervision des modifications proposées par l’agent et écriture des tests.",
      "Sécurisation du code, déploiement et validation de la qualité avant le merge.",
    ],
    resultats: [
      {
        texte: "Formation intensive à temps plein, en français, du 25 au 29 janvier 2027",
        chiffre: "5 jours",
      },
    ],
    competences: ["ia"],
    pont: "Je cherche un CDI de développeur full stack JavaScript, où mettre à profit le développement assisté par l’IA avec des pratiques d’équipe solides.",
  },
];

export const competences: Competence[] = [
  {
    id: "fullstack-js",
    nom: "Full stack JavaScript (TypeScript, React, Angular, Node.js)",
    acquiseDans: "sistema",
    reutiliseDans: ["umi", "projets-perso"],
    plusValue:
      "Prendre une fonctionnalité de bout en bout, de l’interface à l’API et à la base de données, dans une seule stack.",
  },
  {
    id: "rails",
    nom: "Ruby on Rails",
    acquiseDans: "le-wagon",
    reutiliseDans: [],
    plusValue:
      "Livrer vite une application complète en m’appuyant sur les conventions du framework, un atout de plus à côté de la stack JavaScript.",
  },
  {
    id: "anglais",
    nom: "Anglais technique",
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
    reutiliseDans: ["umi", "projets-perso", "le-wagon"],
    plusValue:
      "Conserver une vue d’ensemble de l’installation pour éviter les conflits entre équipements et scénarios, et rendre la maison connectée aussi autonome que possible avec un comportement cohérent et logique.",
  },
  {
    id: "archi-back",
    nom: "Architecture back-end et modélisation",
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
    reutiliseDans: ["projets-perso", "le-wagon", "ai-assisted"],
    plusValue:
      "Passer de l’IA branchée dans un workflow à l’IA intégrée dans le code d’une application.",
  },
];

export type Formation =
  | { chapitre: string } // titre, établissement, année et détails dérivés du chapitre
  | { titre: string; institution: string; annee: string; details: string }; // hors récit

// Du plus récent au plus ancien, comme dans le CV classique.
export const formations: Formation[] = [
  { chapitre: "ai-assisted" },
  { chapitre: "le-wagon" },
  {
    titre: "Formations et certification Progress OpenEdge",
    institution: "Progress Software",
    annee: "2020 – 2021",
    details:
      "Certification PASOE Administration. Formations OpenEdge 11 Developer, PASOE for Developers et Corticon Studio 6.",
  },
  { chapitre: "poec" },
  { titre: bts.titre, institution: bts.institution, annee: bts.annee, details: bts.details },
];
