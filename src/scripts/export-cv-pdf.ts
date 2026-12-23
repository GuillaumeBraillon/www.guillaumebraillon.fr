import { jsPDF } from "jspdf";
import { profile, skillGroups, experiences, projets, anterieur, educations } from "../data/cv.ts";
import { contactLinks } from "../data/site.ts";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 15;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CONTENT_BOTTOM = PAGE_HEIGHT - 15;
const MAX_PAGES = 2;
const LINE_HEIGHT = 1.22;
const PT_TO_MM = 0.3528;

type Color = readonly [number, number, number];

const COLORS = {
  navy: [31, 55, 82],
  blue: [9, 105, 218],
  ink: [31, 35, 40],
  muted: [87, 96, 106],
  line: [208, 215, 222],
  white: [255, 255, 255],
  headerLabel: [177, 202, 230],
  headerTitle: [190, 220, 255],
} satisfies Record<string, Color>;

// Coordonnées privées : jamais dans le PDF public (ce fichier est servi au navigateur). Elles sont
// fournies uniquement par src/scripts/generate-cv-pdf.ts, lancé en local (npm run cv-pdf).
export type CoordonneesPrivees = { email?: string; telephone?: string };

type TextStyle = { size: number; color?: Color; bold?: boolean };

// `scale` réduit les corps de texte et les espacements pour tenir en deux pages.
function renderCv(scale: number, coordonnees: CoordonneesPrivees) {
  const pdf = new jsPDF({ format: "a4", unit: "mm" });
  pdf.setLineHeightFactor(LINE_HEIGHT);
  pdf.setProperties({ title: `CV - ${profile.name}`, author: profile.name });
  let y = 0;

  const applyStyle = ({ size, color = COLORS.ink, bold = false }: TextStyle) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(color[0], color[1], color[2]);
  };
  const lineHeight = (size: number) => size * PT_TO_MM * LINE_HEIGHT;
  const wrap = (text: string, width: number, style: TextStyle) => {
    applyStyle(style);
    return pdf.splitTextToSize(text, width - 1) as string[];
  };

  // Styles du corps du document, à l’échelle demandée.
  const body: TextStyle = { size: 8.8 * scale, color: COLORS.ink };
  const muted: TextStyle = { ...body, color: COLORS.muted };
  const heading: TextStyle = { size: 10 * scale, bold: true };
  const link: TextStyle = { ...body, color: COLORS.blue };
  const gap = (mm: number) => mm * scale;

  const drawHeader = () => {
    pdf.setFillColor(...COLORS.navy);
    pdf.rect(0, 0, PAGE_WIDTH, 36, "F");
    pdf.setFillColor(...COLORS.blue);
    pdf.rect(0, 36, PAGE_WIDTH, 1.2, "F");

    const contactX = MARGIN + 116;
    applyStyle({ size: 22, color: COLORS.white, bold: true });
    pdf.text(profile.name, MARGIN, 12);
    applyStyle({ size: 10.5, color: COLORS.headerTitle, bold: true });
    pdf.text(profile.title, MARGIN, 18.5);
    applyStyle({ size: 8.5, color: COLORS.white });
    pdf.text(profile.subtitle, MARGIN, 23.5);
    applyStyle({ size: 8.5, color: COLORS.white, bold: true });
    pdf.text(`${profile.status} · ${profile.location}`, MARGIN, 28.5);
    applyStyle({ size: 8.5, color: COLORS.white });
    pdf.text(`Permis B · ${profile.lang}`, MARGIN, 33);

    const { email, telephone } = coordonnees;
    const contacts: { label: string; value: string; href: string }[] = [
      ...(email ? [{ label: "E-mail", value: email, href: `mailto:${email}` }] : []),
      ...(telephone
        ? [{ label: "Tél.", value: telephone, href: `tel:${telephone.replace(/[^+\d]/g, "")}` }]
        : []),
      ...(!email && !telephone
        ? [
            {
              label: "Contact",
              value: "Formulaire en ligne",
              href: `https://${profile.website}/cv#contact-cv`,
            },
          ]
        : []),
      // URL affichée en clair : elle reste lisible sur un CV imprimé.
      ...contactLinks.map(({ label, href }) => ({
        label: label === "Site perso" ? "Site" : label,
        value: href.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""),
        href,
      })),
    ];

    const rowHeight = 5;
    let rowY = 18 - ((contacts.length - 1) * rowHeight) / 2 + 1;
    for (const contact of contacts) {
      applyStyle({ size: 7.5, color: COLORS.headerLabel, bold: true });
      pdf.text(contact.label, contactX, rowY);
      applyStyle({ size: 7.5, color: COLORS.white });
      pdf.text(contact.value, contactX + 14, rowY);
      pdf.link(contactX, rowY - 3.2, PAGE_WIDTH - MARGIN - contactX, 4.4, { url: contact.href });
      rowY += rowHeight;
    }
    y = 42;
  };

  const ensureSpace = (height: number) => {
    if (y + height <= CONTENT_BOTTOM) return;
    pdf.addPage();
    y = MARGIN;
  };

  // Écrit des lignes déjà découpées ; `y` désigne toujours le haut du bloc suivant.
  const writeLines = (lines: string[], x: number, style: TextStyle) => {
    applyStyle(style);
    pdf.text(lines, x, y + style.size * PT_TO_MM * 0.95);
    y += lines.length * lineHeight(style.size);
  };

  // Texte aligné à droite, sur la même ligne de base que le texte de gauche de corps `lineSize`.
  const writeRight = (text: string, style: TextStyle, lineSize = heading.size) => {
    applyStyle(style);
    pdf.text(text, PAGE_WIDTH - MARGIN, y + lineSize * PT_TO_MM * 0.95, { align: "right" });
  };

  // `keepWith` : hauteur minimale du contenu qui doit suivre le titre sur la même page.
  const addSection = (title: string, keepWith: number) => {
    ensureSpace(gap(10) + keepWith);
    y += gap(2.5);
    writeLines([title.toLocaleUpperCase("fr-FR")], MARGIN, { ...heading, color: COLORS.navy });
    y += gap(0.6);
    pdf.setDrawColor(...COLORS.blue);
    pdf.setLineWidth(0.4);
    pdf.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
    y += gap(2);
  };

  const bulletIndent = 3.5;
  const wrapBullets = (items: string[], style: TextStyle) =>
    items.map((item) => wrap(item, CONTENT_WIDTH - bulletIndent, style));
  const bulletsHeight = (items: string[][], style: TextStyle) =>
    items.reduce((height, lines) => height + lines.length * lineHeight(style.size) + gap(0.4), 0);
  const writeBullets = (items: string[][], style: TextStyle) => {
    for (const lines of items) {
      pdf.setFillColor(...COLORS.blue);
      pdf.circle(MARGIN + 1.2, y + style.size * PT_TO_MM * 0.62, 0.5, "F");
      writeLines(lines, MARGIN + bulletIndent, style);
      y += gap(0.4);
    }
  };

  // Titre à gauche et date à droite, sur la même ligne si le titre est court.
  const titleWidth = CONTENT_WIDTH - 40;

  const layoutExperience = (experience: (typeof experiences)[number]) => {
    const title = wrap(experience.role, titleWidth, heading);
    const actions = wrapBullets(experience.actions, muted);
    const results = wrapBullets(
      experience.results.map((r) => (r.figure ? `${r.text} (${r.figure})` : r.text)),
      { ...body, bold: true }
    );
    const height =
      title.length * lineHeight(heading.size) +
      lineHeight(body.size) +
      gap(0.8) +
      bulletsHeight(actions, muted) +
      bulletsHeight(results, body);
    return { title, actions, results, height };
  };

  const addExperience = (experience: (typeof experiences)[number]) => {
    const { title, actions, results, height } = layoutExperience(experience);
    ensureSpace(height);
    writeRight(experience.period, muted);
    writeLines(title, MARGIN, heading);
    writeLines([experience.company], MARGIN, link);
    y += gap(0.8);
    writeBullets(actions, muted);
    writeBullets(results, { ...body, bold: true });
    y += gap(2);
  };

  // Postes antérieurs : une ligne chacun, puis un lien vers le parcours complet.
  const addAnterieur = () => {
    if (anterieur.length === 0) return;
    ensureSpace((anterieur.length + 2) * lineHeight(heading.size));
    writeLines(["Expérience antérieure : support et terrain"], MARGIN, heading);
    y += gap(0.5);
    for (const exp of anterieur) {
      writeRight(exp.period, muted, body.size);
      writeLines([`${exp.role}, ${exp.company}`], MARGIN, body);
    }
    const parcoursUrl = `${profile.website}/parcours`;
    const text = `Parcours complet : ${parcoursUrl}`;
    applyStyle(link);
    pdf.link(MARGIN, y, pdf.getTextWidth(text), lineHeight(link.size), {
      url: `https://${parcoursUrl}`,
    });
    writeLines([text], MARGIN, link);
    y += gap(1);
  };

  const addProjet = (projet: (typeof projets)[number]) => {
    const description = wrap(projet.description, CONTENT_WIDTH, muted);
    const height = lineHeight(heading.size) + description.length * lineHeight(body.size);
    ensureSpace(height);
    pdf.link(MARGIN, y, CONTENT_WIDTH, height, { url: projet.href });
    writeRight(projet.technos.join(" · "), muted);
    writeLines([projet.nom], MARGIN, { ...heading, color: COLORS.blue });
    writeLines(description, MARGIN, muted);
    y += gap(1.2);
  };

  const addEducation = (education: (typeof educations)[number]) => {
    const title = wrap(education.title, titleWidth, heading);
    const details = wrap(education.details, CONTENT_WIDTH, muted);
    ensureSpace(
      title.length * lineHeight(heading.size) + (details.length + 1) * lineHeight(body.size)
    );
    writeRight(education.year, muted);
    writeLines(title, MARGIN, heading);
    writeLines([education.institution], MARGIN, link);
    writeLines(details, MARGIN, muted);
    y += gap(1.8);
  };

  // Compétences en texte simple, une ligne par groupe : compact et lisible par les logiciels de
  // tri de CV (ATS).
  const addSkillGroup = ({ title, skills }: (typeof skillGroups)[number]) => {
    const labelWidth = 47;
    const lines = wrap(skills.join(" · "), CONTENT_WIDTH - labelWidth, body);
    ensureSpace(lines.length * lineHeight(body.size));
    applyStyle({ ...body, bold: true });
    pdf.text(title, MARGIN, y + body.size * PT_TO_MM * 0.95);
    writeLines(lines, MARGIN + labelWidth, body);
    y += gap(0.6);
  };

  const addFooter = () => {
    const pageCount = pdf.getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
      pdf.setPage(page);
      applyStyle({ size: 7.5, color: COLORS.muted });
      pdf.text(`${profile.name} · ${profile.website}`, MARGIN, PAGE_HEIGHT - 8);
      pdf.text(`${page} / ${pageCount}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 8, { align: "right" });
    }
  };

  drawHeader();

  addSection("Profil", 20);
  for (const paragraph of profile.details) {
    const text = paragraph.replace(/\*\*(.*?)\*\*/g, "$1").replace(/<[^>]+>/g, "");
    writeLines(wrap(text, CONTENT_WIDTH, body), MARGIN, body);
    y += gap(1);
  }

  addSection("Compétences techniques", 20);
  skillGroups.forEach(addSkillGroup);

  addSection("Expériences professionnelles", layoutExperience(experiences[0]).height);
  experiences.forEach(addExperience);
  addAnterieur();

  addSection("Projets", 15);
  projets.forEach(addProjet);

  addSection("Formation et certifications", 20);
  educations.forEach(addEducation);

  addFooter();
  return pdf;
}

// Deux pages au maximum : si le contenu s’allonge, la mise en page est resserrée par paliers.
export function buildCvPdf(coordonnees: CoordonneesPrivees = {}) {
  const scales = [1, 0.97, 0.94, 0.91, 0.88, 0.85];
  let pdf = renderCv(scales[0], coordonnees);
  for (const scale of scales.slice(1)) {
    if (pdf.getNumberOfPages() <= MAX_PAGES) return pdf;
    pdf = renderCv(scale, coordonnees);
  }
  if (pdf.getNumberOfPages() > MAX_PAGES) {
    console.warn(`CV : plus de ${MAX_PAGES} pages, raccourcir le contenu de src/data/parcours.ts.`);
  }
  return pdf;
}

if (typeof document !== "undefined") {
  document.getElementById("download-cv-pdf")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement)) return;

    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Préparation du PDF…";

    try {
      buildCvPdf().save("Guillaume-Braillon-CV.pdf");
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}
