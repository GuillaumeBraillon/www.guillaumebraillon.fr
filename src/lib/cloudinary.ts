/**
 * Références Cloudinary pour les miniatures.
 *
 * Seul le nom du cloud (public) est utilisé : aucune clé API ni secret
 * n'est lu ici. Les URLs sont construites en "delivery" simple.
 */

export interface CloudinaryImage {
  kind: "cloudinary";
  /** Public ID Cloudinary, sans extension ni transformation. */
  publicId: string;
}

/** Miniature locale (astro:assets) ou référence Cloudinary. */
export type Thumbnail = ImageMetadata | CloudinaryImage;

export function isCloudinaryImage(image: Thumbnail): image is CloudinaryImage {
  return "kind" in image && image.kind === "cloudinary";
}

export function getCloudinaryCloudName(): string | undefined {
  const cloudName = import.meta.env.PUBLIC_CLOUDINARY_CLOUD_NAME;
  return typeof cloudName === "string" && cloudName.trim() !== "" ? cloudName.trim() : undefined;
}

interface CloudinaryUrlOptions {
  width: number;
  height: number;
}

/**
 * URL d'une image recadrée aux dimensions demandées.
 * c_fill sans gravité = recadrage centré, comme fit="cover" côté astro:assets.
 */
export function buildCloudinaryUrl(
  publicId: string,
  { width, height }: CloudinaryUrlOptions
): string {
  const cloudName = getCloudinaryCloudName();
  if (!cloudName) {
    throw new Error("PUBLIC_CLOUDINARY_CLOUD_NAME n'est pas défini.");
  }

  const transformations = ["c_fill", `w_${width}`, `h_${height}`, "f_auto", "q_auto"].join(",");
  const encodedId = publicId
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${transformations}/${encodedId}`;
}
