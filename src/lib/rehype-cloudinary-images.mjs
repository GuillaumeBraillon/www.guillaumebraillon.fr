/**
 * Plugin rehype : complète les <img> Cloudinary des contenus Markdown.
 *
 * Astro n'optimise pas les images distantes du Markdown et les rend en <img src alt>
 * brut. Pour les seules URLs res.cloudinary.com, ce plugin ajoute :
 * - loading="lazy" et decoding="async" ;
 * - width/height (dimensions réelles après transformation), lues dans le manifeste,
 *   pour éviter les sauts de mise en page.
 * Les autres images ne sont pas modifiées.
 */

const UPLOAD_URL = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(.+)$/;
const TRANSFORM_SEGMENT = /^[a-z]{1,3}_[^/,]+(,[a-z]{1,3}_[^/,]+)*$/;
const VERSION_SEGMENT = /^v\d+$/;

/** Sépare "c_limit,w_1600/v123/dossier/nom" en transformations et Public ID. */
function parseUploadPath(rest) {
  const segments = rest.split("/");
  const transforms = [];
  while (segments.length > 1 && TRANSFORM_SEGMENT.test(segments[0])) {
    transforms.push(...segments.shift().split(","));
  }
  if (segments.length > 1 && VERSION_SEGMENT.test(segments[0])) segments.shift();
  const publicId = decodeURIComponent(segments.join("/")).replace(/\.[a-z0-9]+$/i, "");
  return { transforms, publicId };
}

/** Dimensions affichées : c_limit/c_scale avec w_ réduisent sans jamais agrandir. */
function displayedSize({ width, height }, transforms) {
  const maxWidth = transforms.find((t) => /^w_\d+$/.test(t));
  const crop = transforms.find((t) => t.startsWith("c_"));
  if (!maxWidth || (crop && crop !== "c_limit" && crop !== "c_scale")) return { width, height };
  const limit = Number(maxWidth.slice(2));
  if (crop === "c_limit" && width <= limit) return { width, height };
  return { width: limit, height: Math.round((height * limit) / width) };
}

function walk(node, visit) {
  visit(node);
  if (node.children) for (const child of node.children) walk(child, visit);
}

/**
 * @param {{ assets: Record<string, { publicId?: string, width?: number, height?: number }> }} manifest
 */
export default function rehypeCloudinaryImages({ manifest }) {
  const dimensions = new Map();
  for (const asset of Object.values(manifest.assets)) {
    if (asset.publicId && asset.width && asset.height) {
      dimensions.set(asset.publicId, { width: asset.width, height: asset.height });
    }
  }

  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== "element" || node.tagName !== "img") return;
      const src = node.properties?.src;
      const match = typeof src === "string" && src.match(UPLOAD_URL);
      if (!match) return;

      node.properties.loading ??= "lazy";
      node.properties.decoding ??= "async";

      const { transforms, publicId } = parseUploadPath(match[1]);
      const original = dimensions.get(publicId);
      if (original && node.properties.width == null && node.properties.height == null) {
        const { width, height } = displayedSize(original, transforms);
        node.properties.width = width;
        node.properties.height = height;
      }
    });
  };
}
