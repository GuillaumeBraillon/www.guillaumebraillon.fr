// Génère le CV complet, avec e-mail et téléphone, pour l’envoyer directement à un recruteur.
// Les coordonnées viennent de CV_EMAIL et CV_TELEPHONE dans .env : elles ne sont ni dans Git,
// ni sur le site. Le PDF téléchargeable en ligne renvoie, lui, vers le formulaire de contact.
//
// Usage : npm run cv-pdf   (écrit Guillaume-Braillon-CV.pdf à la racine du projet)
import { existsSync, writeFileSync } from "node:fs";
import { buildCvPdf } from "./export-cv-pdf.ts";

if (existsSync(".env")) process.loadEnvFile(".env");

const email = process.env.CV_EMAIL?.trim();
const telephone = process.env.CV_TELEPHONE?.trim();

if (!email && !telephone) {
  console.error("Renseigner CV_EMAIL et/ou CV_TELEPHONE dans .env (voir .env.example).");
  process.exit(1);
}

const sortie = process.argv[2] ?? "Guillaume-Braillon-CV.pdf";
const pdf = buildCvPdf({ email, telephone });
writeFileSync(sortie, Buffer.from(pdf.output("arraybuffer")));
console.log(`${sortie} : ${pdf.getNumberOfPages()} page(s).`);
