#!/usr/bin/env node
/**
 * Remplace, dans les contenus Markdown, les références vers des images locales
 * par leur URL Cloudinary, d'après src/data/cloudinary-manifest.json.
 *
 * Par défaut : DRY-RUN (aucun fichier modifié). Ajouter --write pour écrire.
 *
 *   npm run cloudinary:rewrite -- [--write] [--verbose]
 *
 * Traite : ![alt](./img.jpg), ![alt](<./nom avec espaces.png>), [texte](./img.png),
 * et <img src="./img.jpg">. Le frontmatter (thumbnail) n'est pas modifié : il sert
 * de clé de recherche dans le manifeste (src/lib/images.ts).
 *
 * Flux pour une nouvelle image : l'ajouter en local et la référencer en relatif,
 * npm run cloudinary:upload -- --upload, puis ce script avec --write.
 *
 * Ne touche qu'aux fichiers .md. Aucune image n'est modifiée ni supprimée.
 */

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const CONTENT_DIR = "src/content";
const MANIFEST_PATH = "src/data/cloudinary-manifest.json";
/** Transformation de livraison : format/qualité auto, largeur plafonnée sans agrandir. */
const TRANSFORM = "f_auto,q_auto,c_limit,w_1600";

const { values: args } = parseArgs({
  options: {
    write: { type: "boolean", default: false },
    verbose: { type: "boolean", default: false },
  },
  strict: true,
});

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const publicIds = new Map(
  Object.entries(manifest.assets)
    .filter(([, asset]) => asset.status === "uploaded" && asset.publicId)
    .map(([localPath, asset]) => [localPath, asset.publicId])
);
const cloudName = Object.values(manifest.assets)
  .map((asset) => asset.secureUrl && new URL(asset.secureUrl).pathname.split("/")[1])
  .find(Boolean);
if (!cloudName) {
  console.error("✖ Nom du cloud introuvable dans le manifeste.");
  process.exit(1);
}

function cloudinaryUrl(publicId) {
  const encoded = publicId.split("/").map(encodeURIComponent).join("/");
  return `https://res.cloudinary.com/${cloudName}/image/upload/${TRANSFORM}/${encoded}`;
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;
const stats = { files: 0, changedFiles: 0, replaced: 0 };
const notUploaded = [];
const missing = [];

for (const file of walk(CONTENT_DIR)) {
  stats.files += 1;
  const original = fs.readFileSync(file, "utf8");
  const baseDir = path.dirname(file);

  // Sépare le frontmatter pour ne jamais le modifier.
  const fm = original.match(/^---\n[\s\S]*?\n---\n/);
  const head = fm ? fm[0] : "";
  let body = original.slice(head.length);
  let count = 0;

  /** Renvoie l'URL Cloudinary d'une cible locale, ou undefined si inchangée. */
  const resolve = (rawTarget) => {
    const target = safeDecode(rawTarget.trim());
    if (/^([a-z]+:)?\/\//i.test(target) || target.startsWith("/") || target.startsWith("#")) return;
    if (!IMAGE_EXT.test(target)) return;
    const localPath = path.posix.normalize(path.join(baseDir, target).split(path.sep).join("/"));
    const publicId = publicIds.get(localPath);
    if (publicId) {
      count += 1;
      if (args.verbose) console.log(`  ${localPath}\n    -> ${cloudinaryUrl(publicId)}`);
      return cloudinaryUrl(publicId);
    }
    (fs.existsSync(localPath) ? notUploaded : missing).push(`${file} : ${rawTarget}`);
  };

  // ](cible) et ](<cible avec espaces>), avec un éventuel titre après la cible.
  body = body.replace(/\]\(\s*(<[^>]+>|[^)\s]+)/g, (whole, target) => {
    const raw = target.startsWith("<") ? target.slice(1, -1) : target;
    const url = resolve(raw);
    return url ? `](${url}` : whole;
  });
  // <img src="...">
  body = body.replace(/(<img\b[^>]*\ssrc=)(["'])([^"']+)\2/gi, (whole, pre, quote, target) => {
    const url = resolve(target);
    return url ? `${pre}${quote}${url}${quote}` : whole;
  });

  if (count > 0) {
    stats.changedFiles += 1;
    stats.replaced += count;
    if (args.write) fs.writeFileSync(file, head + body);
  }
}

console.log(`\nRéécriture Markdown -> Cloudinary : ${args.write ? "ÉCRITURE" : "DRY-RUN"}`);
console.log(`Fichiers .md parcourus : ${stats.files}`);
console.log(`Références remplacées : ${stats.replaced} dans ${stats.changedFiles} fichier(s)`);
if (notUploaded.length) {
  console.log(
    `\n⚠ Images locales absentes du manifeste (lancer cloudinary:upload) : ${notUploaded.length}`
  );
  notUploaded.forEach((line) => console.log(`  ${line}`));
}
if (missing.length) {
  console.log(`\nRéférences vers des fichiers inexistants (inchangées) : ${missing.length}`);
  missing.forEach((line) => console.log(`  ${line}`));
}
if (!args.write) console.log("\nDry-run : aucun fichier modifié. Ajouter --write pour écrire.");
