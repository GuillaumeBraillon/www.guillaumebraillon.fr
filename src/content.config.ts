import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Public ID Cloudinary optionnel pour la miniature (prioritaire sur l'image locale).
const cloudinaryThumbnail = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !/^https?:\/\//.test(value), {
    message: "cloudinaryThumbnail attend un Public ID Cloudinary, pas une URL",
  })
  .optional();

const projects = defineCollection({
  loader: glob({ pattern: "**/[^_]*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string({ message: "Le titre est obligatoire" }),
    description: z.string({ message: "La description est obligatoire" }),
    tech: z.array(z.string()).optional(),
    date: z.coerce.date({ message: "La date doit être valide" }),
    // Absente pour un dépôt privé : la page affiche alors seulement le Markdown local.
    githubUrl: z.url({ message: "L'URL GitHub doit être valide" }).optional(),
    siteUrl: z.url({ message: "L'URL de l'application doit être valide" }).optional(),
    featured: z.boolean().optional(),
    status: z.enum(["Public", "Private"]).optional(),
    cloudinaryThumbnail,
  }),
});

const voyages = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/voyages" }),
  schema: z.object({
    title: z.string({ message: "Le titre est obligatoire" }),
    date: z.coerce.date({ message: "La date doit être valide" }),
    country: z.string({ message: "Le pays est obligatoire" }),
    period: z.string({ message: "La période est obligatoire" }),
    description: z.string({ message: "La description est obligatoire" }),
    duration: z.string().optional(),
    tags: z.array(z.string()).optional(),
    thumbnail: z.string().optional(),
    cloudinaryThumbnail,
    itinerary: z.enum(["australia"]).optional(),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string({ message: "Le titre est obligatoire" }),
    date: z.coerce.date({ message: "La date doit être valide" }),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
    draft: z.boolean().optional(),
    thumbnail: z.string().optional(),
    cloudinaryThumbnail,
  }),
});
const domotiques = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/domotiques" }),
  schema: z.object({
    title: z.string({ message: "Le titre est obligatoire" }),
    date: z.coerce.date({ message: "La date doit être valide" }),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
    draft: z.boolean().optional(),
    thumbnail: z.string().optional(),
    cloudinaryThumbnail,
  }),
});

export const collections = {
  projects,
  voyages,
  articles,
  domotiques,
};
