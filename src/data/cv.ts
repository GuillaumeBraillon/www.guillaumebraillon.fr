import { site, contactLinks } from "./site";
import { chapitres, formations, type Chapitre } from "./parcours";

export const profile = {
  name: site.name,
  status: "En formation",
  title: "Développeur Full Stack JavaScript • IA & Automatisation",
  subtitle: "React · Angular · Node.js · TypeScript · Ruby · Intégration IA",
  website: site.website,
  github: contactLinks.find((link) => link.label === "GitHub")?.href || "",
  linkedin: contactLinks.find((link) => link.label === "LinkedIn")?.href || "",
  lang: "Anglais (professionnel)",
  details: [
    "**Développeur Full Stack JavaScript** avec plusieurs années d’expérience dans la conception et l’évolution d’applications web. Je travaille principalement avec **TypeScript, React, Angular et Node.js**, du frontend aux API et bases de données. Mon parcours couvre aussi bien le développement de nouvelles fonctionnalités que l’évolution d’applications existantes, au sein d’équipes Agile/Scrum.",
    "J’ai également développé une expertise en **automatisation et intégration de services**, notamment avec **n8n, les API, les webhooks et les systèmes connectés**. Je conçois des workflows qui relient les outils et les services pour simplifier les processus métiers.",
    "Depuis un an, j’approfondis la **programmation assistée par l’IA** et l’intégration de fonctionnalités d’IA dans les applications. J’explore notamment **Ruby et Rails**, la gem **ruby_llm**, les API de LLM et les agents IA, en complément de mon expérience en développement web.",
    'Je partage mes réalisations personnelles sur **GitHub** et dans la rubrique <a href="/projects">Projets</a> de mon site, pour illustrer concrètement les technologies et les approches que j’expérimente.',
  ],
};

export const skills = {
  frontend: ["Angular", "React", "TypeScript", "JavaScript", "Vue.js", "HTML5/CSS3", "Sass"],
  backend: ["Node.js", "Express", "NestJS", "Ruby", "Rails", "REST API", "OpenAPI", "Webhooks"],
  database: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Supabase"],
  devops: ["Docker", "GitHub", "CI/CD", "AWS", "Google Cloud", "Datadog", "Kafka"],
  automation: ["n8n", "Home Assistant", "Jeedom", "MQTT", "Objets connectés"],
  iaAuto: ["LLM", "RAG", "Agents IA", "Prompt engineering", "Intégration d’API IA"],
  aiDevTools: ["Codex", "Zoo (VS Code)", "Ollama", "GitHub Copilot", "Cursor"],
};

// ---------------------------------------------------------------------------
// `experiences` et `educations` NE SE MODIFIENT PAS ICI : elles sont calculées à partir de
// ./parcours.ts (source unique), avec la même forme qu’avant pour le CV classique et le PDF.
// ---------------------------------------------------------------------------

const surcharge = (chapitre: Chapitre) => chapitre.classique || undefined;

const phrase = (texte: string) => (/[.!?…]$/.test(texte) ? texte : `${texte}.`);

const chapitreParId = new Map(chapitres.map((chapitre) => [chapitre.id, chapitre]));

// Du plus récent au plus ancien ; les chapitres marqués `classique: false` sont exclus.
export const experiences = chapitres
  .filter((chapitre) => chapitre.type !== "formation" && chapitre.classique !== false)
  .map((chapitre) => ({
    role: surcharge(chapitre)?.role ?? chapitre.titre,
    company: surcharge(chapitre)?.company ?? chapitre.structure,
    period: chapitre.periode,
    description: chapitre.actions.join(" "),
  }))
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

  return {
    title: chapitre.titre,
    institution: surcharge(chapitre)?.company ?? chapitre.structure,
    year: chapitre.periode,
    details: [...chapitre.actions, ...chapitre.resultats.map((r) => phrase(r.texte))].join(" "),
  };
});
