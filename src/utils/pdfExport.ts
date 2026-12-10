import jsPDF from 'jspdf';
import type { Animal, PeseeObservation, SoinMedical } from '../types/models';
import {
  calculateAge,
  calculateWeightMetrics,
  computeEffectiveStatus,
  computeVaccineStatus,
  formatDateFR,
  formatDeltaGrams,
  formatWeight,
} from './businessRules';

export function exportAnimalHealthPDF(
  animal: Animal,
  pesees: PeseeObservation[],
  soins: SoinMedical[]
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const age = calculateAge(animal.dateNaissance);
  const weightMetrics = calculateWeightMetrics(pesees, animal);
  const vaccineStatus = computeVaccineStatus(soins, animal);

  let y = 18;
  const left = 16;
  const pageWidth = 210;
  const contentWidth = pageWidth - left * 2;

  const ensureSpace = (needed: number) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 18;
    }
  };

  // Header Banner
  doc.setFillColor(27, 107, 92); // #1B6B5C
  doc.roundedRect(left, y - 6, contentWidth, 26, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(`Carnet de Santé — ${animal.nom}`, left + 6, y + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${animal.espece} • ${animal.race || 'Race non renseignée'} • ${animal.sexe} • Âge : ${age.label}`,
    left + 6,
    y + 11
  );
  doc.text(`Généré le ${formatDateFR(new Date().toISOString().slice(0, 10))}`, left + 6, y + 16);

  y += 28;
  doc.setTextColor(28, 25, 23);

  // Section 1: Identité & Administratif
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(27, 107, 92);
  doc.text('1. Identité, Administratif & Urgences', left, y);
  y += 6;
  doc.setDrawColor(231, 229, 228);
  doc.line(left, y - 2, left + contentWidth, y - 2);

  doc.setTextColor(41, 37, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  const infoLines = [
    `Date de naissance : ${formatDateFR(animal.dateNaissance)}   |   Adoption / trouvaille : ${formatDateFR(animal.dateAdoption)}`,
    `N° Identification (I-CAD) : ${animal.numeroIdentification || 'Non renseigné'}   |   Passeport : ${animal.numeroPasseport || 'Non renseigné'}`,
    `Stérilisation : ${animal.sterilise ? `Oui (${formatDateFR(animal.dateSterilisation)})` : 'Non'}   |   Assurance : ${animal.assurance.compagnie ? `${animal.assurance.compagnie} (${animal.assurance.numeroContrat})` : 'Non renseignée'}`,
    `Vétérinaire traitant : ${animal.veterinaireTraitant.clinique} — ${animal.veterinaireTraitant.nom} (${animal.veterinaireTraitant.telephone})`,
    `Urgences / Anti-poison : ${animal.numerosUrgence.map((u) => `${u.nom} (${u.telephone})`).join(' | ')}`,
  ];

  infoLines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, left, y + 3);
    y += wrapped.length * 4.8 + 1.5;
  });

  y += 4;

  // Section 2: Synthèse Croissance & Poids
  ensureSpace(45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(27, 107, 92);
  doc.text('2. Suivi de Croissance & Pesées', left, y);
  y += 6;
  doc.line(left, y - 2, left + contentWidth, y - 2);

  doc.setTextColor(41, 37, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Dernier poids : ${formatWeight(weightMetrics.latestWeightG)} (${formatDateFR(weightMetrics.latestDate)})   |   Gain total : ${formatDeltaGrams(weightMetrics.totalGainFromFirstG)}   |   Objectif adulte : ${formatWeight(weightMetrics.targetMinG)} – ${formatWeight(weightMetrics.targetMaxG)} (${weightMetrics.targetProgressPercent}%)`,
    left,
    y + 3
  );
  y += 9;

  // Table header
  doc.setFillColor(245, 245, 244);
  doc.rect(left, y - 3, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Date', left + 2, y + 1.5);
  doc.text('Âge', left + 26, y + 1.5);
  doc.text('Poids', left + 54, y + 1.5);
  doc.text('Delta', left + 74, y + 1.5);
  doc.text('Alimentation / Notes', left + 96, y + 1.5);
  y += 7;

  doc.setFont('helvetica', 'normal');
  const recentPesees = [...weightMetrics.enrichedPesees].reverse().slice(0, 12);
  recentPesees.forEach((p) => {
    const noteText = [p.alimentation, p.notes].filter(Boolean).join(' — ') || '—';
    const wrappedNote = doc.splitTextToSize(noteText, contentWidth - 96);
    const rowH = Math.max(5.5, wrappedNote.length * 4.2 + 1.5);
    ensureSpace(rowH + 4);

    doc.text(formatDateFR(p.date), left + 2, y);
    doc.text(p.ageAtDate.label, left + 26, y);
    doc.text(`${p.poids_grammes} g`, left + 54, y);
    doc.text(formatDeltaGrams(p.deltaFromPrevious), left + 74, y);
    doc.text(wrappedNote, left + 96, y);
    y += rowH;
  });

  y += 6;

  // Section 3: Carnet de santé & Vaccins
  ensureSpace(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(27, 107, 92);
  doc.text('3. Carnet de Santé, Vaccins & Soins', left, y);
  y += 6;
  doc.line(left, y - 2, left + contentWidth, y - 2);

  doc.setTextColor(41, 37, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Statut vaccinal : ${vaccineStatus.label} (${vaccineStatus.valences.join(', ') || 'Valences non renseignées'})`,
    left,
    y + 3
  );
  y += 9;

  doc.setFillColor(245, 245, 244);
  doc.rect(left, y - 3, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Date', left + 2, y + 1.5);
  doc.text('Catégorie', left + 25, y + 1.5);
  doc.text('Soin / Produit', left + 52, y + 1.5);
  doc.text('Statut', left + 105, y + 1.5);
  doc.text('Notes vétérinaires', left + 125, y + 1.5);
  y += 7;

  doc.setFont('helvetica', 'normal');
  const sortedSoins = [...soins].sort((a, b) => b.date_prevue.localeCompare(a.date_prevue));
  sortedSoins.forEach((s) => {
    const status = computeEffectiveStatus(s);
    const statusLabel =
      status === 'FAIT' ? 'Fait' : status === 'EN_RETARD' ? 'En retard' : 'À faire';
    const titleWithProd = s.produit_utilise ? `${s.titre} (${s.produit_utilise})` : s.titre;
    const wrappedTitle = doc.splitTextToSize(titleWithProd, 50);
    const wrappedNotes = doc.splitTextToSize(s.notes_medicales || s.praticien || '—', contentWidth - 125);
    const rowH = Math.max(6, Math.max(wrappedTitle.length, wrappedNotes.length) * 4.2 + 1.5);
    ensureSpace(rowH + 4);

    doc.text(formatDateFR(s.date_realisee || s.date_prevue), left + 2, y);
    doc.text(s.categorie, left + 25, y);
    doc.text(wrappedTitle, left + 52, y);
    doc.text(statusLabel, left + 105, y);
    doc.text(wrappedNotes, left + 125, y);
    y += rowH;
  });

  const safeName = animal.nom.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`carnet-sante-${safeName}.pdf`);
}
