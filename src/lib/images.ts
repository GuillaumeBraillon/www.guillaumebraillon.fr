import type { CollectionEntry } from "astro:content";
import { getCloudinaryCloudName, type Thumbnail } from "./cloudinary";

type ThumbnailCollection = "articles" | "domotiques" | "voyages" | "projects";
type ThumbnailEntry =
  | CollectionEntry<"articles">
  | CollectionEntry<"domotiques">
  | CollectionEntry<"voyages">
  | CollectionEntry<"projects">;

const allImages = {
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

const defaultThumbnails: Record<ThumbnailCollection, string> = {
  articles: "/src/content/articles/default-thumbnail.png",
  domotiques: "/src/content/domotiques/default-thumbnail.png",
  voyages: "/src/content/voyages/default-thumbnail.png",
  projects: "/src/content/projects/default-thumbnail.png",
};

async function resolveImage(
  collection: ThumbnailCollection,
  path: string
): Promise<ImageMetadata | undefined> {
  const loader = allImages[path] ?? allImages[defaultThumbnails[collection]];

  if (!loader) {
    return undefined;
  }

  const image = await loader();

  if (typeof image === "function") {
    return (await image()) as ImageMetadata;
  }

  return image as ImageMetadata;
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

export function getThumbnail(
  collection: ThumbnailCollection,
  entry: ThumbnailEntry
): Promise<Thumbnail | undefined> {
  // Priorité au Public ID Cloudinary s'il est renseigné explicitement dans le frontmatter.
  const publicId = entry.data.cloudinaryThumbnail;
  if (publicId) {
    if (getCloudinaryCloudName()) {
      return Promise.resolve({ kind: "cloudinary", publicId });
    }
    console.warn(
      `[images] ${collection}/${entry.id} : cloudinaryThumbnail ignoré, PUBLIC_CLOUDINARY_CLOUD_NAME absent. Repli sur l'image locale.`
    );
  }

  if (collection === "projects") {
    return resolveImage(collection, `/src/content/projects/${entry.id}.png`);
  }

  const thumbnail = (entry as CollectionEntry<"articles"> | CollectionEntry<"voyages">).data
    .thumbnail;
  return resolveImage(collection, `/src/content/${collection}/${entry.id}/${thumbnail}`);
}
