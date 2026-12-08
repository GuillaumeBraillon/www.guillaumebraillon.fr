#!/usr/bin/env node
/**
 * Envoi en lot des images des collections Astro vers Cloudinary.
 *
 * Étape indépendante du site : ne modifie ni ne supprime aucun fichier local,
 * à part le manifeste (src/data/cloudinary-manifest.json).
 *
 * Par défaut : DRY-RUN (aucun envoi). Ajouter --upload pour envoyer.
 *
 *   npm run cloudinary:upload -- [options]
 *
 * Options :
 *   --upload                    Envoie réellement (sinon dry-run).
 *   --collections=a,b           articles, domotique, projets, voyages (défaut : toutes).
 *   --file=<chemin>             Ne traiter que ce fichier local (répétable).
 *   --limit=N                   Ne traiter que les N premiers fichiers restants.
 *   --concurrency=N             Envois simultanés (défaut 4, max 10).
 *   --overwrite                 Remplace l'asset Cloudinary existant et renvoie
 *                               les fichiers déjà présents dans le manifeste.
 *   --include-unreferenced      Inclut les images non référencées par les contenus.
 *   --verbose                   Liste chaque fichier en dry-run.
 *
 * Identifiants (upload uniquement), lus dans .env ou l'environnement :
 *   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 *
 * Exclus systématiquement : tout public/ (Open Graph, favicons, tablatures).
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const CONTENT_DIR = "src/content";
const MANIFEST_PATH = "src/data/cloudinary-manifest.json";

/** Dossier local de collection -> dossier Cloudinary. */
const COLLECTIONS = {
  articles: "articles",
  domotiques: "domotique",
  projects: "projets",
  voyages: "voyages",
};

/** Extensions acceptées et signature binaire attendue. */
const IMAGE_TYPES = {
  ".jpg": "jpeg",
  ".jpeg": "jpeg",
  ".png": "png",
  ".webp": "webp",
  ".gif": "gif",
};

/** Sous-dossiers locaux de rangement, retirés du Public ID ("images" est réservé par Cloudinary). */
const DROPPED_SEGMENTS = new Set(["images"]);

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

let args;
try {
  ({ values: args } = parseArgs({
    options: {
      upload: { type: "boolean", default: false },
      collections: { type: "string" },
      file: { type: "string", multiple: true },
      limit: { type: "string" },
      concurrency: { type: "string", default: "4" },
      overwrite: { type: "boolean", default: false },
      "include-unreferenced": { type: "boolean", default: false },
      verbose: { type: "boolean", default: false },
    },
    strict: true,
  }));
} catch (error) {
  fail(`${error.message}\nVoir l'en-tête de src/scripts/upload-cloudinary.mjs pour les options.`);
}

const concurrency = Math.min(10, Math.max(1, Number.parseInt(args.concurrency, 10) || 4));
const limit = args.limit ? Number.parseInt(args.limit, 10) : undefined;
if (limit !== undefined && !(limit > 0)) fail("--limit doit être un entier positif.");

const cloudFolders = Object.values(COLLECTIONS);
const selectedFolders = args.collections
  ? args.collections.split(",").map((value) => value.trim())
  : cloudFolders;
for (const folder of selectedFolders) {
  if (!cloudFolders.includes(folder)) {
    fail(`Collection inconnue : "${folder}". Valeurs possibles : ${cloudFolders.join(", ")}.`);
  }
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} Mio`;
  return `${(bytes / 1024).toFixed(1)} Kio`;
}

function detectType(filePath) {
  const fd = fs.openSync(filePath, "r");
  const header = Buffer.alloc(12);
  fs.readSync(fd, header, 0, 12, 0);
  fs.closeSync(fd);
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return "jpeg";
  if (header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "png";
  const ascii = header.toString("latin1");
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) return "gif";
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "webp";
  return undefined;
}

function sha1(filePath) {
  return createHash("sha1").update(fs.readFileSync(filePath)).digest("hex");
}

/**
 * Segment de Public ID simplifié : sans accents, minuscules,
 * espaces et caractères spéciaux remplacés par "-".
 * Les fichiers locaux ne sont jamais renommés.
 */
function slugify(segment) {
  return segment
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Masque les identifiants s'ils apparaissent dans un message d'erreur. */
function redact(message, secrets) {
  let text = String(message);
  for (const secret of secrets) {
    if (secret) text = text.split(secret).join("***");
  }
  return text;
}

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

// ---------------------------------------------------------------------------
// Images référencées par les contenus (mêmes règles que src/lib/images.ts)
// ---------------------------------------------------------------------------

function collectReferences(collectionDir, collectionName) {
  const refs = new Set();
  const add = (baseDir, target) => {
    const cleaned = safeDecode(target.trim());
    if (!cleaned || /^([a-z]+:)?\/\//i.test(cleaned) || cleaned.startsWith("/")) return;
    refs.add(path.normalize(path.join(baseDir, cleaned)));
  };

  for (const file of walk(collectionDir)) {
    if (!file.endsWith(".md")) continue;
    const text = fs.readFileSync(file, "utf8");
    const baseDir = path.dirname(file);

    // ![alt](<chemin avec espaces>) | ![alt](chemin "titre") | ![alt](chemin)
    // + liens [texte](./image.png). On relève chaque cible "](…)" sans analyser le texte
    // entre crochets, qui peut contenir des crochets ([Titre [détail]]) ou une image
    // imbriquée ([![miniature](./a.jpg)](./a-grand.jpg)).
    for (const match of text.matchAll(/\]\(\s*(<[^>]+>|[^)\s]+)/g)) {
      const raw = match[1];
      add(baseDir, raw.startsWith("<") ? raw.slice(1, -1) : raw);
    }
    // <img src="...">
    for (const match of text.matchAll(/<img[^>]*\ssrc=["']([^"']+)["']/gi)) add(baseDir, match[1]);
    // frontmatter thumbnail
    const thumbnail = text.match(/^thumbnail:\s*["']?(.+?)["']?\s*$/m);
    if (thumbnail) add(baseDir, thumbnail[1]);

    // Miniature de projet par convention : projects/<id>.png
    if (collectionName === "projects" && path.dirname(file) === collectionDir) {
      refs.add(path.normalize(file.replace(/\.md$/, ".png")));
    }
  }
  refs.add(path.normalize(path.join(collectionDir, "default-thumbnail.png")));
  return refs;
}

// ---------------------------------------------------------------------------
// Inventaire
// ---------------------------------------------------------------------------

function buildInventory() {
  const items = [];
  const rejected = [];
  const unreferenced = [];

  for (const [localName, cloudFolder] of Object.entries(COLLECTIONS)) {
    const collectionDir = path.join(CONTENT_DIR, localName);
    const refs = collectReferences(collectionDir, localName);

    for (const file of walk(collectionDir)) {
      const ext = path.extname(file).toLowerCase();
      if (ext === ".md") continue;
      const localPath = toPosix(file);

      const expected = IMAGE_TYPES[ext];
      if (!expected) {
        rejected.push({ localPath, reason: `extension non gérée (${ext || "aucune"})` });
        continue;
      }
      const actual = detectType(file);
      if (actual !== expected) {
        rejected.push({ localPath, reason: `contenu ${actual ?? "inconnu"} ≠ extension ${ext}` });
        continue;
      }

      const relative = path.relative(collectionDir, file).split(path.sep);
      const fileName = relative.pop();
      const dirSegments = relative.filter((segment) => !DROPPED_SEGMENTS.has(segment));
      const folder = [cloudFolder, ...dirSegments.map(slugify)].join("/");
      const baseName = slugify(path.basename(fileName, path.extname(fileName)));
      const item = {
        localPath,
        collection: cloudFolder,
        folder,
        plannedPublicId: `${folder}/${baseName}`,
        format: ext.slice(1),
        bytes: fs.statSync(file).size,
        referenced: refs.has(path.normalize(file)),
      };

      if (!item.referenced) unreferenced.push(item);
      if (item.referenced || args["include-unreferenced"]) items.push(item);
    }
  }

  items.sort((a, b) => a.localPath.localeCompare(b.localPath));
  return { items, rejected, unreferenced };
}

/** Règles Cloudinary : collisions, segments réservés, longueur, caractères interdits. */
function validatePublicIds(items) {
  const problems = [];
  const seen = new Map();
  for (const item of items) {
    const id = item.plannedPublicId;
    const key = id.toLowerCase();
    if (seen.has(key)) problems.push(`collision : ${seen.get(key)} et ${item.localPath} -> ${id}`);
    else seen.set(key, item.localPath);

    const segments = id.split("/");
    if (segments.some((segment) => !segment)) problems.push(`segment vide : ${id}`);
    if (
      segments.some(
        (segment) => /^v\d+$/.test(segment) || segment === "images" || segment === "videos"
      )
    )
      problems.push(`segment réservé : ${id}`);
    if (/[?&#\\%<>+\s]/.test(id)) problems.push(`caractère interdit : ${id}`);
    if (id.length > 255) problems.push(`trop long (${id.length}) : ${id}`);
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Manifeste
// ---------------------------------------------------------------------------

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return { version: 1, assets: {} };
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
}

function saveManifest(manifest) {
  const sorted = Object.fromEntries(
    Object.entries(manifest.assets).sort(([a], [b]) => a.localeCompare(b))
  );
  const data = { version: 1, updatedAt: new Date().toISOString(), assets: sorted };
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  const tmp = `${MANIFEST_PATH}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, MANIFEST_PATH);
}

// ---------------------------------------------------------------------------
// Programme principal
// ---------------------------------------------------------------------------

async function main() {
  const { items: allItems, rejected, unreferenced } = buildInventory();

  const problems = validatePublicIds(allItems);
  if (problems.length) {
    problems.forEach((problem) => console.error(`  ${problem}`));
    fail(`${problems.length} problème(s) de Public ID : rien n'a été envoyé.`);
  }

  const manifest = loadManifest();
  const onlyFiles = args.file?.map((file) => toPosix(path.normalize(file)));
  if (onlyFiles) {
    const known = new Set(allItems.map((item) => item.localPath));
    const unknown = onlyFiles.filter((file) => !known.has(file));
    if (unknown.length)
      fail(`Fichier(s) hors périmètre ou introuvable(s) :\n  ${unknown.join("\n  ")}`);
  }

  let selection = allItems.filter(
    (item) =>
      selectedFolders.includes(item.collection) &&
      (!onlyFiles || onlyFiles.includes(item.localPath))
  );

  const alreadyUploaded = selection.filter(
    (item) => manifest.assets[item.localPath]?.status === "uploaded"
  );
  if (!args.overwrite) {
    selection = selection.filter((item) => manifest.assets[item.localPath]?.status !== "uploaded");
  }
  if (limit) selection = selection.slice(0, limit);

  // --- Résumé -----------------------------------------------------------------
  const mode = args.upload ? (args.overwrite ? "UPLOAD (remplacement)" : "UPLOAD") : "DRY-RUN";
  console.log(`\nCloudinary : ${mode}`);
  console.log(
    `Périmètre : ${allItems.length} images référencées${args["include-unreferenced"] ? " + non référencées" : ""}`
  );
  console.log(
    `Non référencées ${args["include-unreferenced"] ? "incluses" : "exclues"} : ${unreferenced.length}`
  );
  if (rejected.length) {
    console.log(`Fichiers ignorés (non-images ou type incohérent) : ${rejected.length}`);
    rejected.forEach((r) => console.log(`  - ${r.localPath} : ${r.reason}`));
  }
  console.log(
    `Déjà dans le manifeste : ${alreadyUploaded.length}${args.overwrite ? " (seront remplacés)" : " (ignorés)"}`
  );

  const byFolder = new Map();
  for (const item of selection) {
    const entry = byFolder.get(item.collection) ?? { count: 0, bytes: 0 };
    entry.count += 1;
    entry.bytes += item.bytes;
    byFolder.set(item.collection, entry);
  }
  console.log("\nÀ traiter :");
  for (const [folder, { count, bytes }] of byFolder) {
    console.log(
      `  ${folder.padEnd(10)} ${String(count).padStart(5)} fichiers  ${formatBytes(bytes)}`
    );
  }
  const totalBytes = selection.reduce((sum, item) => sum + item.bytes, 0);
  console.log(
    `  ${"TOTAL".padEnd(10)} ${String(selection.length).padStart(5)} fichiers  ${formatBytes(totalBytes)}\n`
  );

  if (!args.upload) {
    if (args.verbose || selection.length <= 20) {
      for (const item of selection)
        console.log(`  ${item.localPath}\n    -> ${item.plannedPublicId}`);
    } else {
      console.log("  (--verbose pour lister chaque fichier)");
    }
    console.log("\nDry-run : aucun fichier envoyé. Ajouter --upload pour envoyer.");
    return;
  }

  if (selection.length === 0) {
    console.log("Rien à envoyer.");
    return;
  }

  // --- Upload -----------------------------------------------------------------
  if (fs.existsSync(".env")) process.loadEnvFile(".env");
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const missing = Object.entries({
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length)
    fail(`Variable(s) manquante(s) : ${missing.join(", ")} (dans .env, jamais en PUBLIC_).`);
  const secrets = [apiKey, apiSecret];

  const { v2: cloudinary } = await import("cloudinary");
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  let folderMode;
  try {
    const config = await cloudinary.api.config({ settings: true });
    folderMode = config?.settings?.folder_mode;
  } catch (error) {
    fail(
      `Connexion Cloudinary impossible : ${redact(error?.message ?? error?.error?.message ?? error, secrets)}`
    );
  }
  if (folderMode !== "dynamic" && folderMode !== "fixed") {
    fail(`Mode de dossiers inattendu : ${folderMode}. Arrêt par précaution.`);
  }
  console.log(`Compte : mode de dossiers "${folderMode}", ${concurrency} envois simultanés.\n`);

  let done = 0;
  let errors = 0;
  let interrupted = false;
  process.on("SIGINT", () => {
    if (interrupted) process.exit(130);
    interrupted = true;
    console.log(
      "\nInterruption : fin des envois en cours, puis arrêt (Ctrl+C à nouveau pour forcer)."
    );
  });

  async function uploadOne(item) {
    const fileName = path.basename(item.plannedPublicId);
    const options = {
      resource_type: "image",
      overwrite: args.overwrite,
      invalidate: args.overwrite,
      unique_filename: false,
      // Dynamique : Public ID complet explicite + dossier d'affichage identique.
      // Fixe : "folder" fixe à la fois le dossier et le préfixe du Public ID.
      ...(folderMode === "dynamic"
        ? { public_id: item.plannedPublicId, asset_folder: item.folder }
        : { public_id: fileName, folder: item.folder }),
    };
    const fileHash = sha1(item.localPath);
    const base = {
      localPath: item.localPath,
      collection: item.collection,
      folder: item.folder,
      plannedPublicId: item.plannedPublicId,
      bytes: item.bytes,
      sha1: fileHash,
    };

    try {
      const result = await cloudinary.uploader.upload(item.localPath, options);
      manifest.assets[item.localPath] = {
        ...base,
        status: "uploaded",
        publicId: result.public_id,
        assetFolder: result.asset_folder ?? item.folder,
        secureUrl: result.secure_url,
        format: result.format,
        width: result.width,
        height: result.height,
        version: result.version,
        existing: Boolean(result.existing),
        uploadedAt: new Date().toISOString(),
      };
      const note = result.existing ? " (déjà présent, non remplacé)" : "";
      const renamed =
        result.public_id !== item.plannedPublicId ? ` ⚠ ID renvoyé : ${result.public_id}` : "";
      console.log(`[${++done}/${selection.length}] ✔ ${item.localPath}${note}${renamed}`);
    } catch (error) {
      errors += 1;
      const message = redact(
        error?.message ?? error?.error?.message ?? JSON.stringify(error),
        secrets
      );
      manifest.assets[item.localPath] = {
        ...base,
        status: "error",
        error: message,
        failedAt: new Date().toISOString(),
      };
      console.error(`[${++done}/${selection.length}] ✖ ${item.localPath} : ${message}`);
    }
    saveManifest(manifest);
  }

  const queue = [...selection];
  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (queue.length && !interrupted) await uploadOne(queue.shift());
    })
  );

  const remaining = queue.length;
  console.log(
    `\nTerminé : ${done - errors} envoyé(s), ${errors} erreur(s)${remaining ? `, ${remaining} non traité(s) (relancer pour reprendre)` : ""}.`
  );
  console.log(`Manifeste : ${MANIFEST_PATH}`);
  if (errors) process.exitCode = 1;
}

main().catch((error) => fail(error?.stack ?? String(error)));
