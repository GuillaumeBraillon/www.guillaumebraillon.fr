import { site } from "./site.ts";
import {
  chapitres,
  formations,
  projetsPersonnels,
  statutPlanifie,
  type Chapitre,
} from "./parcours.ts";

export const profile = {
  name: site.name,
  status: "En recherche de CDI",
  title: "Développeur Full Stack JavaScript • IA & Automatisation",
  subtitle: "TypeScript · React · Angular · Node.js · Ruby on Rails · Intégration IA",
  website: site.website,
  location: "Lyon ou télétravail complet",
  lang: "Anglais technique (lu, écrit)",
  details: [
    "**Développeur full stack JavaScript** avec six ans d’expérience en entreprise dans la conception et l’évolution d’applications web, au sein d’équipes Agile/Scrum. Je travaille principalement avec **TypeScript, React, Angular et Node.js**, de l’interface aux API et aux bases de données.",
    "Je conçois aussi des **outils internes et des automatisations** avec **n8n, des API et des webhooks**, et j’y intègre de l’**IA** quand elle simplifie les processus métier : résumés automatiques d’entretiens vidéo, analyse et traitement de données.",
    'Depuis février 2026, je me consacre à ma montée en compétences : projets en **React et TypeScript**, reprise bénévole d’une application en production, développement assisté par l’IA et certification **Concepteur développeur d’applications web** au Wagon, avec **Ruby on Rails**. Le code de mes expériences professionnelles étant privé, mes <a href="/projects">projets</a> montrent ma façon de travailler.',
  ],
};

// Source unique des compétences : l’ordre des groupes et de leur contenu est celui de l’affichage
// sur /cv, /parcours et dans le PDF (cible : CDI full stack JavaScript).
export const skillGroups: {
  title: string;
  tone: "info" | "success" | "muted" | "mono";
  skills: string[];
}[] = [
  {
    title: "Frontend",
    tone: "info",
    skills: [
      "TypeScript",
      "JavaScript",
      "React",
      "Angular",
      "Vue.js",
      "React Native",
      "Astro",
      "Tailwind CSS",
      "HTML/CSS",
    ],
  },
  {
    title: "Backend",
    tone: "info",
    skills: [
      "Node.js",
      "NestJS",
      "Express",
      "Ruby on Rails",
      "API REST",
      "OpenAPI",
      "Webhooks",
      "WebSocket",
    ],
  },
  {
    title: "Bases de données",
    tone: "mono",
    skills: ["PostgreSQL", "MongoDB", "MySQL", "SQL Server", "Redis", "Supabase"],
  },
  {
    title: "IA & Automatisation",
    tone: "success",
    skills: [
      "n8n",
      "API OpenAI",
      "Gemini",
      "Agents IA",
      "RAG (pgvector)",
      "Home Assistant",
      "MQTT",
    ],
  },
  {
    title: "Développement assisté par l’IA",
    tone: "muted",
    skills: ["Claude Code", "Cursor", "GitHub Copilot", "Codex"],
  },
  {
    title: "DevOps & Outils",
    tone: "muted",
    skills: [
      "Git/GitHub",
      "Docker",
      "CI/CD",
      "Google Cloud",
      "Vercel",
      "Heroku",
      "Kafka",
      "Datadog",
    ],
  },
];

// ---------------------------------------------------------------------------
// `experiences`, `projets`, `anterieur` et `educations` NE SE MODIFIENT PAS ICI : elles sont calculées à partir de
// ./parcours.ts (source unique), avec la même forme qu’avant pour le CV classique et le PDF.
// ---------------------------------------------------------------------------

const surcharge = (chapitre: Chapitre) => chapitre.classique || undefined;

const phrase = (texte: string) => (/[.!?…]$/.test(texte) ? texte : `${texte}.`);

const chapitreParId = new Map(chapitres.map((chapitre) => [chapitre.id, chapitre]));

const experiencesClassiques = chapitres.filter(
  (chapitre) => chapitre.type !== "formation" && chapitre.classique !== false
);

const resume = (chapitre: Chapitre) => ({
  role: surcharge(chapitre)?.role ?? chapitre.titre,
  company: surcharge(chapitre)?.company ?? chapitre.structure,
  period: chapitre.periode,
});

// Du plus récent au plus ancien ; les chapitres marqués `classique: false` sont exclus,
// ceux marqués `classique: { bref: true }` passent dans `anterieur`.
export const experiences = experiencesClassiques
  .filter((chapitre) => !surcharge(chapitre)?.bref)
  .map((chapitre) => ({
    ...resume(chapitre),
    actions: chapitre.actions,
    results: chapitre.resultats
      .filter((r) => r.classique)
      .map((r) => ({ text: r.texte, figure: r.chiffre })),
  }))
  .reverse();

// Projets affichés dans leur propre rubrique du CV classique et du PDF.
export const projets = projetsPersonnels;

// Expérience antérieure, résumée en une ligne par poste, du plus récent au plus ancien.
export const anterieur = experiencesClassiques
  .filter((chapitre) => surcharge(chapitre)?.bref)
  .map(resume)
  .reverse();

export const educations = formations.map((formation) => {
  if (!("chapitre" in formation)) {
    return {
      title: formation.titre,
      institution: formation.institution,
      year: formation.annee,
      details: formation.details,
    };
  }

  const chapitre = chapitreParId.get(formation.chapitre);
  if (!chapitre) {
    throw new Error(`Formation : chapitre introuvable (${formation.chapitre})`);
  }

  const statut = statutPlanifie(chapitre);

  return {
    title: surcharge(chapitre)?.role ?? chapitre.titre,
    institution: surcharge(chapitre)?.company ?? chapitre.structure,
    year: statut ? `${chapitre.periode} (${statut.toLowerCase()})` : chapitre.periode,
    details: [...chapitre.actions, ...chapitre.resultats.map((r) => phrase(r.texte))].join(" "),
  };
});
