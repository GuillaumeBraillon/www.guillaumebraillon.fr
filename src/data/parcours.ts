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
//   y change seulement l’intitulé ou la structure affichés.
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

export type Resultat = { texte: string; chiffre?: string };

export type Chapitre = {
  id: string;
  court: string; // libellé court pour les liens internes
  classique?: false | { role?: string; company?: string };
  type: "experience" | "formation" | "projet";
  periode: string;
  titre: string; // poste ou intitulé de la formation
  structure: string;
  enCours?: boolean;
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
      "Full stack JS : React, Angular, Node.js, TypeScript",
      "Automatisation et IA : n8n, API, LLM, agents",
      "Plus de dix ans de support et de terrain avant le développement",
    ],
  },
  conclusion:
    "Aujourd’hui, je cherche un CDI full stack JavaScript chez un client final : un produit que je peux suivre dans la durée, avec de l’automatisation et de l’IA au service des utilisateurs.",
};

export const chapitres: Chapitre[] = [
  {
    id: "irlande-hp",
    court: "Hewlett-Packard",
    classique: false,
    type: "experience",
    periode: "2003 – 2006",
    titre: "Hotlineur puis Active Coach",
    structure: "Hewlett-Packard Dublin, pour la hotline de Total (via le cabinet CPL)",
    contexte: `BTS Informatique de Gestion en poche (${bts.annee}), je pars en Irlande pour l’été afin de perfectionner mon anglais. J’y reste un an et demi. Après quelques petits emplois, le cabinet CPL me place chez Hewlett-Packard à Dublin, sur la hotline informatique de Total.`,
    actions: [
      "Assistance informatique des collaborateurs de Total, en anglais, comme hotlineur.",
      "Création de formations et d’outils de travail pour les autres hotlineurs, comme « Active Coach ».",
    ],
    resultats: [
      { texte: "Passage de hotlineur à Active Coach", chiffre: "en 6 mois" },
      { texte: "Anglais professionnel acquis en situation réelle" },
    ],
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
    classique: false,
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
    classique: false,
    type: "experience",
    periode: "Oct. 2008 – Mars 2018",
    titre: "Technicien itinérant, puis senior, puis expert",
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
      {
        texte:
          "Environ 7 interventions par jour : deux tiers chez le client, un tiers avec France Télécom sur le réseau",
        chiffre: "7 interventions par jour",
      },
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
      "Je construis depuis longtemps des automatisations pour ma maison et je publie mes premiers articles sur mon site perso, pendant que je travaille chez Free. Je veux en faire une vraie source de revenu : je crée La Domo Pratique, un site spécialisé en domotique, en parallèle de Free, puis je m’y consacre après mon départ.",
    actions: [
      "Création et administration d’un site spécialisé en domotique.",
      "Rédaction de tutoriels sur Jeedom, MQTT, Raspberry Pi, Linux, NAS Synology et la virtualisation.",
      "Tests de matériel envoyé par des marques (Gearbest, Dreame…).",
      "Accompagnement de la communauté sur les objets connectés et les intégrations.",
      "Mise en place d’environnements domotiques, d’intégrations matérielles et d’automatisations avancées.",
      "Services d’assistance domotique en ligne.",
    ],
    resultats: [
      {
        texte: "Un site lu chaque jour par une large audience",
        chiffre: "plusieurs milliers de visites par jour",
      },
      { texte: "Des marques me confient du matériel à tester" },
      {
        texte:
          "Un revenu issu de liens affiliés et de services d’assistance, très variable d’un mois à l’autre, d’environ 1 500 € lors des meilleurs mois",
        chiffre: "jusqu’à 1 500 € par mois",
      },
      {
        texte: "Les tutoriels encore valables sont toujours en ligne",
        chiffre: "une soixantaine d’articles",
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
      "Je développe en autodidacte depuis des années et je veux me professionnaliser dans le développement.",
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
        texte: "Trois certifications Progress obtenues pour répondre aux besoins de l’ESN",
        chiffre: "3 certifications",
      },
      { texte: "Des projets mis en place chez plusieurs clients successifs, puis transmis" },
      // TODO : nombre de clients ou de missions, et un résultat de projet (délai, nombre d’utilisateurs)
    ],
    competences: ["polyvalence", "sql", "archi-back"],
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
      "J’arrive dans une entreprise d’une trentaine de personnes, qui monte à environ 80 puis se réduit à une dizaine. L’entreprise est placée en redressement judiciaire : licenciement économique des équipes techniques et d’autres services, puis rachat de l’actif par une autre entreprise. L’équipe technique, d’une quinzaine de personnes au plus haut, tombe à deux.",
    actions: [
      "Conception et développement d’applications web Full Stack (Angular, Node.js, TypeScript) en méthodologie Agile/Scrum, avec participation aux choix techniques et à l’évolution du système d’information.",
      "Migration d’une application interne devenue obsolète (Angular, Node.js) vers du no-code, avec n8n et des applications tierces.",
      "Conception de workflows d’automatisation avec n8n, intégration d’APIs et de solutions d’IA.",
      "Mise en place d’outils internes pour améliorer les processus métiers.",
      "Administration du système d’information, gestion du parc Apple (ordinateurs, iPhone, Apple Business Manager) et support technique de niveau 1 à 3, repris au fil des départs.",
    ],
    resultats: [
      {
        texte:
          "Une application obsolète remplacée par des workflows no-code, techniquement bien plus maintenables et évolutifs",
        chiffre: "des dizaines de workflows n8n",
      },
      {
        texte: "Mon périmètre s’élargit à mesure que l’équipe technique se réduit",
        chiffre: "équipe tech de 15 à 2",
      },
      {
        texte:
          "Parc Apple géré de bout en bout, jusqu’à la réinitialisation et la revente du matériel en interne ou à des entreprises voisines",
      },
    ],
    competences: ["automatisation", "diagnostic", "ia", "sql"],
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
    enCours: true,
    contexte:
      "Après le licenciement économique, je mets à profit mon CSP pour passer du développement classique au développement assisté par l’IA et à l’intégration de LLM dans les applications.",
    actions: [
      "Ruby et programmation orientée objet, SQL et Active Record.",
      "Front-end et applications full-stack avec Rails.",
      "Intégration de LLM et d’agents IA dans des applications.",
      "Programmation assistée par Cursor, Git et déploiement cloud.",
    ],
    resultats: [
      { texte: "Certification RNCP39261 de niveau 6 (équivalent Bac+3/4)", chiffre: "niveau 6" },
      // TODO : ajouter le projet de fin de formation quand il existera (lien, ce que l’IA y fait)
    ],
    competences: ["ia", "automatisation", "polyvalence", "sql"],
  },
];

export const competences: Competence[] = [
  {
    id: "anglais",
    nom: "Anglais professionnel",
    acquiseDans: "irlande-hp",
    reutiliseDans: ["domo-pratique", "sistema", "umi", "le-wagon"],
    plusValue: "Lire la documentation et tester du matériel international sans intermédiaire.",
  },
  {
    id: "pedagogie",
    nom: "Pédagogie et transmission",
    acquiseDans: "irlande-hp",
    reutiliseDans: ["cegid", "free", "domo-pratique"],
    plusValue:
      "Expliquer clairement un sujet technique : formations, tutoriels, accompagnement d’une communauté.",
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
      "Relier des outils entre eux pour supprimer le travail manuel : de Jeedom et MQTT aux workflows n8n, puis aux agents IA.",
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
    reutiliseDans: ["le-wagon"],
    plusValue:
      "Devenir opérationnel sur une technologie imposée par le contexte : OpenEdge hier, Rails et IA aujourd’hui.",
  },
  {
    id: "ia",
    nom: "Intégration d’IA (LLM, agents)",
    acquiseDans: "umi",
    reutiliseDans: ["le-wagon"],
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
