// Contrôle des liens internes, à lancer après `npm run build` : npm run check-links
// Lit le HTML généré dans .vercel/output. Un lien ou une redirection sans destination fait échouer
// la commande ; une image introuvable est seulement signalée.
// Non contrôlés : les liens externes, les ancres et le contenu des pages rendues à la demande.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const staticDir = path.join(root, ".vercel/output/static");
const configFile = path.join(root, ".vercel/output/config.json");
const siteHosts = new Set(["guillaumebraillon.fr", "www.guillaumebraillon.fr"]);

if (!fs.existsSync(staticDir) || !fs.existsSync(configFile)) {
  console.error("Build introuvable : lancer d’abord `npm run build`.");
  process.exit(1);
}

// Comparaison sur la liste exacte des noms : macOS ignore la casse et la forme des accents, pas Vercel.
const files = new Set(
  fs
    .readdirSync(staticDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const file = path.relative(staticDir, path.join(entry.parentPath, entry.name));
      return `/${file.split(path.sep).join("/")}`;
    })
);

// Pages rendues à la demande, d’après les routes du build (hors 404, routes internes et attrape-tout).
const { routes } = JSON.parse(fs.readFileSync(configFile, "utf8"));
const onDemandRoutes = routes
  .filter(({ src, dest }) => src && dest === "_render")
  .filter(({ src }) => src !== "^/.*$" && !/^\^\/(_|404)/.test(src))
  .map(({ src }) => new RegExp(src));

const { redirects } = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
// Les règles avec `has` ne valent que pour l’ancien sous-domaine, pas pour les liens du site.
const redirectSources = new Set(redirects.filter(({ has }) => !has).map(({ source }) => source));

const pageExists = (pathname) =>
  files.has(pathname) ||
  files.has(`${pathname.replace(/\/$/, "")}/index.html`) ||
  onDemandRoutes.some((route) => route.test(pathname));

// Renvoie le chemin s’il est interne au site, sinon undefined.
function internalPath(value, pageUrl) {
  const decoded = value.replace(/&(?:amp|#38|#x26);/gi, "&").replace(/&(?:quot|#34);/gi, '"');
  if (!URL.canParse(decoded, pageUrl)) return undefined;
  const url = new URL(decoded, pageUrl);
  if (!/^https?:$/.test(url.protocol) || !siteHosts.has(url.host)) return undefined;
  try {
    return decodeURIComponent(url.pathname);
  } catch {
    return url.pathname;
  }
}

const pages = [...files].filter(
  (file) => file.endsWith("/index.html") && !/^\/(tablatures|partages)\/./.test(file)
);
if (files.has("/tablatures/index.html")) pages.push("/tablatures/index.html");

const deadLinks = new Set();
const deadImages = new Set();
let linkCount = 0;

for (const page of pages) {
  const html = fs.readFileSync(path.join(staticDir, page), "utf8");
  // Les liens internes du site n’ont pas de barre finale : les chemins relatifs partent de là.
  const pageUrl = `https://guillaumebraillon.fr${page.replace(/\/index\.html$/, "")}`;

  for (const [, tag, attributes] of html.matchAll(/<(a|img)\s((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi)) {
    const match = attributes.match(/(?:^|\s)(?:href|src)=(?:"([^"]*)"|'([^']*)')/i);
    const value = match?.[1] ?? match?.[2];
    if (value === undefined) continue;

    const target = internalPath(value, pageUrl);
    if (target === undefined) continue;
    linkCount++;
    if (pageExists(target) || redirectSources.has(target)) continue;
    (tag.toLowerCase() === "a" ? deadLinks : deadImages).add(
      `${new URL(pageUrl).pathname} → ${target}`
    );
  }
}

// Une destination avec `$1` reprend le chemin demandé : elle n’est pas vérifiable ici.
const deadRedirects = redirects
  .filter(({ destination }) => !destination.includes("$"))
  .map(({ source, destination }) => ({
    source,
    target: internalPath(destination, "https://guillaumebraillon.fr/"),
  }))
  .filter(({ target }) => target !== undefined && !pageExists(target))
  .map(({ source, target }) => `${source} → ${target}`);

const report = (title, list) => {
  if (list.length > 0) console.log(`\n${title} (${list.length}) :\n  ${list.join("\n  ")}`);
};

console.log(
  `${pages.length} pages, ${linkCount} liens et images internes, ${redirects.length} redirections contrôlés.`
);
report("Images introuvables, sans blocage", [...deadImages]);
report("Liens cassés", [...deadLinks]);
report("Redirections sans destination", deadRedirects);

if (pages.length === 0 || deadLinks.size > 0 || deadRedirects.length > 0) {
  process.exitCode = 1;
} else {
  console.log("\nAucun lien cassé.");
}
