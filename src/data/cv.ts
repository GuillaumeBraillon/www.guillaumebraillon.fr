import { site } from "./site";
import { chapitres, formations, type Chapitre } from "./parcours";

export const profile = {
  name: site.name,
  status: "En recherche de CDI",
  title: "Développeur Full Stack JavaScript • IA & Automatisation",
  subtitle: "TypeScript · React · Angular · Node.js · Ruby on Rails · Intégration IA",
  website: site.website,
  lang: "Anglais (professionnel)",
  details: [
    "**Développeur Full Stack JavaScript** avec plus de cinq ans d’expérience dans la conception et l’évolution d’applications web. Je travaille principalement avec **TypeScript, React, Angular et Node.js**, du frontend aux API et bases de données. Mon parcours couvre aussi bien le développement de nouvelles fonctionnalités que l’évolution d’applications existantes, au sein d’équipes Agile/Scrum.",
    "J’ai également développé une expertise en **automatisation et intégration de services**, notamment avec **n8n, les API, les webhooks et les systèmes connectés**. Je conçois des workflows qui relient les outils et les services pour simplifier les processus métiers.",
    "Avec la formation **AI Software du Wagon**, j’ai ajouté **Ruby on Rails** à ma stack et je me suis spécialisé dans l’**intégration d’IA dans les applications** : LLM avec la gem **ruby_llm**, RAG et embeddings avec **pgvector**, agents IA, et programmation assistée par l’IA (**Claude Code, Cursor**).",
    'Je partage mes réalisations personnelles sur **GitHub** et dans la rubrique <a href="/projects">Projets</a> de mon site, pour illustrer concrètement les technologies et les approches que j’expérimente.',
  ],
};

// Ordre des clés = ordre d’affichage si le composant itère sur l’objet (cible : CDI Full Stack JS).
// Clés inchangées pour ne pas casser les libellés du composant.
export const skills = {
  frontend: [
    "TypeScript",
    "JavaScript",
    "React",
    "React Native",
    "Angular",
    "Hotwire (Stimulus, Turbo)",
    "HTML5/CSS3",
    "Sass",
    "Bootstrap",
    "Tailwind CSS",
    "Astro",
    "Vite",
  ],
  backend: [
    "Node.js",
    "Express",
    "NestJS",
    "Ruby on Rails",
    "REST API",
    "OpenAPI",
    "Webhooks",
    "WebSocket (Action Cable)",
    "Auth (Devise, Pundit)",
    "Background jobs (Sidekiq)",
  ],
  database: [
    "PostgreSQL",
    "pgvector",
    "MySQL",
    "SQL Server",
    "MongoDB",
    "Redis",
    "Supabase",
    "Active Record",
  ],
  iaAuto: ["LLM", "RAG", "Embeddings", "Agents IA", "ruby_llm", "API OpenAI", "Prompt engineering"],
  automation: ["n8n", "Home Assistant", "Jeedom", "MQTT", "Objets connectés"],
  devops: [
    "Docker",
    "Git/GitHub",
    "CI/CD",
    "Google Cloud",
    "Heroku",
    "Cloudinary",
    "Datadog",
    "Kafka",
  ],
  aiDevTools: [
    "Claude Code",
    "Cursor",
    "GitHub Copilot",
    "Zoo Code",
    "Codex",
    "Ollama (LLM en local)",
  ],
};

// ---------------------------------------------------------------------------
// `experiences`, `anterieur` et `educations` NE SE MODIFIENT PAS ICI : elles sont calculées à partir de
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
    description: chapitre.actions.join(" "),
    results: chapitre.resultats
      .filter((r) => r.classique)
      .map((r) => ({ text: r.texte, figure: r.chiffre })),
  }))
  .reverse();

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

  return {
    title: chapitre.titre,
    institution: surcharge(chapitre)?.company ?? chapitre.structure,
    year: chapitre.periode,
    details: [...chapitre.actions, ...chapitre.resultats.map((r) => phrase(r.texte))].join(" "),
  };
});
