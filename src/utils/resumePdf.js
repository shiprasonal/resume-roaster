import { jsPDF } from "jspdf";

const MARGIN = 40;
const LINE = 14;

export function downloadResumePDF(data) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const maxW = pageW - MARGIN * 2;
  let y = MARGIN;

  // Naya page chahiye toh bana do
  const ensureSpace = (needed = LINE) => {
    if (y + needed > pageH - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const writeWrapped = (text, x, size, style = "normal", gap = 0) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(String(text || ""), maxW - (x - MARGIN));
    lines.forEach((ln) => {
      ensureSpace(LINE);
      doc.text(ln, x, y);
      y += LINE;
    });
    y += gap;
  };

  const sectionHeading = (title) => {
    ensureSpace(30);
    y += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title.toUpperCase(), MARGIN, y);
    y += 4;
    doc.setLineWidth(0.8);
    doc.line(MARGIN, y, pageW - MARGIN, y);
    y += LINE;
  };

  const bulletList = (bullets = []) => {
    bullets.forEach((b) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(String(b), maxW - 16);
      lines.forEach((ln, i) => {
        ensureSpace(LINE);
        if (i === 0) doc.text("•", MARGIN + 4, y);
        doc.text(ln, MARGIN + 16, y);
        y += LINE - 1;
      });
    });
    y += 2;
  };

  // Header: naam + contact
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(data.name || "Your Name", pageW / 2, y + 6, { align: "center" });
  y += 24;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const contactLines = doc.splitTextToSize(data.contact || "", maxW);
  contactLines.forEach((ln) => {
    doc.text(ln, pageW / 2, y, { align: "center" });
    y += 12;
  });

  // Summary
  if (data.summary) {
    sectionHeading("Summary");
    writeWrapped(data.summary, MARGIN, 10, "normal", 2);
  }

  // Skills
  if (data.skills?.length) {
    sectionHeading("Technical Skills");
    data.skills.forEach((s) => {
      ensureSpace(LINE);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const label = `${s.category}: `;
      doc.text(label, MARGIN, y);
      const labelW = doc.getTextWidth(label);
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(s.items, maxW - labelW);
      lines.forEach((ln, i) => {
        if (i > 0) ensureSpace(LINE);
        doc.text(ln, MARGIN + labelW, y);
        y += LINE - 1;
      });
    });
    y += 2;
  }

  // Experience
  if (data.experience?.length) {
    sectionHeading("Experience");
    data.experience.forEach((e) => {
      ensureSpace(LINE * 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.text(e.title || "", MARGIN, y);
      doc.setFont("helvetica", "normal");
      doc.text(e.duration || "", pageW - MARGIN, y, { align: "right" });
      y += LINE - 1;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.text(e.company || "", MARGIN, y);
      y += LINE;
      bulletList(e.bullets);
    });
  }

  // Projects
  if (data.projects?.length) {
    sectionHeading("Projects");
    data.projects.forEach((p) => {
      ensureSpace(LINE * 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      const name = p.name || "";
      doc.text(name, MARGIN, y);
      if (p.tech) {
        const nameW = doc.getTextWidth(name);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9.5);
        doc.text(`  |  ${p.tech}`, MARGIN + nameW, y);
      }
      y += LINE;
      bulletList(p.bullets);
    });
  }

  // Education
  if (data.education?.length) {
    sectionHeading("Education");
    data.education.forEach((ed) => {
      ensureSpace(LINE * 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.text(ed.institute || "", MARGIN, y);
      doc.setFont("helvetica", "normal");
      doc.text(ed.duration || "", pageW - MARGIN, y, { align: "right" });
      y += LINE - 1;
      doc.setFontSize(10);
      doc.text(ed.degree || "", MARGIN, y);
      y += LINE + 2;
    });
  }

  // Certifications
  if (data.certifications?.length) {
    sectionHeading("Certifications");
    bulletList(data.certifications);
  }

  const safeName = (data.name || "resume").replace(/\s+/g, "_");
  doc.save(`${safeName}_Improved_Resume.pdf`);
}