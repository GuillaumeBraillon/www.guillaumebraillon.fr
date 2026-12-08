import type { CollectionEntry } from "astro:content";
import manifest from "../data/cloudinary-manifest.json";
import { getCloudinaryCloudName, type Thumbnail } from "./cloudinary";

type ThumbnailCollection = "articles" | "domotiques" | "voyages" | "projects";
type ThumbnailEntry =
  | CollectionEntry<"articles">
  | CollectionEntry<"domotiques">
  | CollectionEntry<"voyages">
  | CollectionEntry<"projects">;

/**
 * Chemin local (ex. "src/content/voyages/x/images/a.jpg") -> Public ID Cloudinary,
 * d'après le manifeste généré par src/scripts/upload-cloudinary.mjs.
 */
const cloudinaryIds = new Map<string, string>(
  Object.entries(manifest.assets as Record<string, { status: string; publicId?: string }>)
    .filter(([, asset]) => asset.status === "uploaded" && asset.publicId)
    .map(([localPath, asset]) => [localPath, asset.publicId as string])
);

// Repli local : utilisé seulement pour une image absente du manifeste
// ou si PUBLIC_CLOUDINARY_CLOUD_NAME n'est pas défini.
const localImages = {
  ...import.meta.glob("/src/content/articles/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
    import: "default",
  }),
  ...import.meta.glob("/src/content/domotiques/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
    import: "default",
  }),
  ...import.meta.glob("/src/content/voyages/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
    import: "default",
  }),
  ...import.meta.glob("/src/content/projects/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
    import: "default",
  }),
} as Record<string, () => Promise<unknown>>;

/** Normalise "a/./b/../c.jpg" en "a/c.jpg" (chemins relatifs à la racine du projet). */
function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const segment of path.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") parts.pop();
    else parts.push(segment);
  }
  return parts.join("/");
}

function thumbnailPath(collection: ThumbnailCollection, entry: ThumbnailEntry): string | undefined {
  if (collection === "projects") {
    return `src/content/projects/${entry.id}.png`;
  }
  const thumbnail = (entry as Exclude<ThumbnailEntry, CollectionEntry<"projects">>).data.thumbnail;
  return thumbnail
    ? normalizePath(`src/content/${collection}/${entry.id}/${thumbnail}`)
    : undefined;
}

async function loadLocal(path: string): Promise<ImageMetadata | undefined> {
  const loader = localImages[`/${path}`];
  if (!loader) return undefined;
  const image = await loader();
  return (typeof image === "function" ? await image() : image) as ImageMetadata;
}

export function getThumbnail(
  collection: "articles",
  entry: CollectionEntry<"articles">
): Promise<Thumbnail | undefined>;

export function getThumbnail(
  collection: "domotiques",
  entry: CollectionEntry<"domotiques">
): Promise<Thumbnail | undefined>;

export function getThumbnail(
  collection: "voyages",
  entry: CollectionEntry<"voyages">
): Promise<Thumbnail | undefined>;

export function getThumbnail(
  collection: "projects",
  entry: CollectionEntry<"projects">
): Promise<Thumbnail | undefined>;

/**
 * Ordre de résolution :
 * 1. cloudinaryThumbnail explicite dans le frontmatter ;
 * 2. miniature de l'entrée dans le manifeste Cloudinary ;
 * 3. miniature de l'entrée en local (image ajoutée mais pas encore envoyée) ;
 * 4. miniature par défaut de la collection : manifeste, puis local.
 * Sans PUBLIC_CLOUDINARY_CLOUD_NAME, seules les étapes locales s'appliquent.
 */
export async function getThumbnail(
  collection: ThumbnailCollection,
  entry: ThumbnailEntry
): Promise<Thumbnail | undefined> {
  const path = thumbnailPath(collection, entry);
  const defaultPath = `src/content/${collection}/default-thumbnail.png`;
  const cloudinary = Boolean(getCloudinaryCloudName());
  const fromManifest = (localPath: string | undefined): Thumbnail | undefined => {
    const publicId = cloudinary && localPath ? cloudinaryIds.get(localPath) : undefined;
    return publicId ? { kind: "cloudinary", publicId } : undefined;
  };

  if (entry.data.cloudinaryThumbnail) {
    if (cloudinary) return { kind: "cloudinary", publicId: entry.data.cloudinaryThumbnail };
    console.warn(
      `[images] ${collection}/${entry.id} : PUBLIC_CLOUDINARY_CLOUD_NAME absent, repli sur l'image locale.`
    );
  }

  return (
    fromManifest(path) ??
    (path ? await loadLocal(path) : undefined) ??
    fromManifest(defaultPath) ??
    loadLocal(defaultPath)
  );
}
