// Bouton « Télécharger le CV » de /cv et /parcours. jsPDF est lourd : il n’est chargé qu’au clic.
const button = document.getElementById("download-cv-pdf");

if (button instanceof HTMLButtonElement) {
  const label = button.textContent;

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Préparation du PDF…";

    try {
      const { buildCvPdf } = await import("./export-cv-pdf");
      buildCvPdf().save("Guillaume-Braillon-CV.pdf");
      button.textContent = label;
    } catch (error) {
      console.error("CV : échec de la création du PDF.", error);
      button.textContent = "Échec : rechargez la page";
    } finally {
      button.disabled = false;
    }
  });
}
