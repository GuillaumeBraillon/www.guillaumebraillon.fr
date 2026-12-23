// Génère un texte brut du parcours, à importer comme source dans NotebookLM (ou tout autre outil)
// à la place de l’URL de la page : pas de menus, pas de doublons, toutes les informations utiles.
//
// Usage : npm run export-parcours   (écrit parcours-notebooklm.md à la racine du projet)
import { writeFileSync } from "node:fs";
import {
  chapitres,
  competences,
  statutPlanifie,
  formations,
  recit,
  type Chapitre,
} from "../data/parcours.ts";

const sortie = process.argv[2] ?? "parcours-notebooklm.md";

const chapitreParId = new Map(chapitres.map((c) => [c.id, c]));
const competenceParId = new Map(competences.map((c) => [c.id, c]));
const typeLabel = { experience: "Expérience", formation: "Formation", projet: "Projet" } as const;

const etape = (ch: Chapitre, index: number) => {
  const suivant = chapitres[index + 1];
  const acquises = competences.filter((c) => c.acquiseDans === ch.id);
  const statut = statutPlanifie(ch);
  const lignes = [
    `## Étape ${index + 1} : ${ch.titre} (${ch.periode})`,
    "",
    `- Type : ${typeLabel[ch.type]}${statut ? ` (${statut.toLowerCase()})` : ""}`,
    `- Structure : ${ch.structure}`,
    `- Période : ${ch.periode}`,
    "",
    "### Contexte",
    "",
    ch.contexte,
    "",
    "### Ce que j’ai fait",
    "",
    ...ch.actions.map((action) => `- ${action}`),
    "",
    "### Résultats",
    "",
    ...ch.resultats.map(
      (r) => `- ${r.texte.replace(/\.$/, "")}${r.chiffre ? ` (${r.chiffre})` : ""}`
    ),
    "",
    `### Compétences mobilisées`,
    "",
    ch.competences
      .map((id) => competenceParId.get(id)?.nom)
      .filter(Boolean)
      .join(" ; "),
  ];

  if (acquises.length > 0) {
    lignes.push("", "### Ce que cette étape m’a apporté", "");
    for (const c of acquises) {
      const reutilisee = c.reutiliseDans
        .map((id) => chapitreParId.get(id)?.court)
        .filter(Boolean)
        .join(", ");
      lignes.push(
        `- ${c.nom} : ${c.plusValue}${reutilisee ? ` Réutilisée ensuite : ${reutilisee}.` : ""}`
      );
    }
  }

  if (ch.pont) {
    lignes.push(
      "",
      suivant ? `### Transition vers l’étape suivante (${suivant.court})` : "### Et maintenant",
      "",
      ch.pont
    );
  }

  return lignes.join("\n");
};

const diplome = (f: (typeof formations)[number]) => {
  if ("chapitre" in f) {
    const ch = chapitreParId.get(f.chapitre);
    return ch ? `- ${ch.periode} : ${ch.titre}, ${ch.structure}` : "";
  }
  return `- ${f.annee} : ${f.titre}, ${f.institution}. ${f.details}`;
};

const texte = [
  "# Parcours de Guillaume Braillon",
  "",
  "Document de référence sur le parcours professionnel de Guillaume Braillon. Les textes sont écrits à la première personne par Guillaume. Toutes les informations sont exactes ; rien ne doit y être ajouté.",
  "",
  "## En bref",
  "",
  `- Poste recherché : ${recit.enBref.cible}`,
  ...recit.enBref.pointsCles.map((point) => `- ${point}`),
  "",
  "## Fil conducteur",
  "",
  recit.accroche,
  "",
  "## Chronologie",
  "",
  ...chapitres.map((ch, i) => `${i + 1}. ${ch.periode} : ${ch.titre} (${ch.court})`),
  "",
  ...chapitres.map(etape).flatMap((bloc) => [bloc, ""]),
  "## Diplômes et certifications",
  "",
  ...formations.map(diplome).filter(Boolean),
  "",
].join("\n");

writeFileSync(sortie, texte);
console.log(`Parcours exporté : ${sortie}`);
