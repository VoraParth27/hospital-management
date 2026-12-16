// client/src/utils/invoicePdf.js
// Generates and downloads a clean, printable PDF for an invoice using jsPDF.
// No server round-trip needed — everything is built from data already on
// the invoice object (plus optional hospital settings for the letterhead).
import { jsPDF } from 'jspdf';

const fmt = (n) => `Rs. ${(Number(n) || 0).toLocaleString('en-IN')}`;

export function downloadInvoicePdf(invoice, hospital = {}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = 56;

  // ── Letterhead ──────────────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(13, 148, 136); // teal-600
  doc.text(hospital.hospitalName || 'KrushnamCare Hospital', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  const addrLine = [hospital.city, hospital.state, hospital.zipCode].filter(Boolean).join(', ');
  const contactLine = [hospital.phone, hospital.email].filter(Boolean).join('  |  ');
  if (addrLine)    doc.text(addrLine, margin, y + 16);
  if (contactLine) doc.text(contactLine, margin, y + 30);
  if (hospital.gstNumber) doc.text(`GSTIN: ${hospital.gstNumber}`, margin, y + 44);

  // Invoice title + number, right-aligned
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text('INVOICE', pageWidth - margin, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(`# ${invoice.invoiceNumber || '—'}`, pageWidth - margin, y + 16, { align: 'right' });
  doc.text(
    invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—',
    pageWidth - margin, y + 30, { align: 'right' }
  );

  y += 64;
  doc.setDrawColor(230, 230, 230);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  // ── Bill To / Doctor ────────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text('BILLED TO', margin, y);
  doc.text('ATTENDING DOCTOR', pageWidth / 2, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 20);
  doc.text(invoice.patientName || '—', margin, y + 16);
  doc.text(invoice.doctorName || '—', pageWidth / 2, y + 16);
  if (invoice.specialty) {
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(invoice.specialty, pageWidth / 2, y + 30);
  }

  y += 52;

  // ── Status badge ────────────────────────────────────────────────────────
  const statusColors = {
    paid: [22, 163, 74], 'fully paid': [22, 163, 74],
    pending: [220, 38, 38], 'not paid': [220, 38, 38],
    partial: [147, 51, 234], 'partially paid': [147, 51, 234],
    cancelled: [107, 114, 128],
  };
  const status = (invoice.status || 'pending').toLowerCase();
  const [r, g, b] = statusColors[status] || [107, 114, 128];
  doc.setFillColor(r, g, b);
  doc.roundedRect(margin, y - 12, 90, 18, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(status.toUpperCase(), margin + 45, y, { align: 'center' });

  y += 24;

  // ── Line items table ────────────────────────────────────────────────────
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const colX = { desc: margin, qty: pageWidth - margin - 170, price: pageWidth - margin - 110, total: pageWidth - margin };

  doc.setFillColor(13, 148, 136);
  doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('DESCRIPTION', colX.desc + 8, y + 14);
  doc.text('QTY', colX.qty, y + 14, { align: 'right' });
  doc.text('PRICE', colX.price, y + 14, { align: 'right' });
  doc.text('TOTAL', colX.total, y + 14, { align: 'right' });
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  items.forEach((it, i) => {
    const rowH = 24;
    if (i % 2 === 1) { doc.setFillColor(248, 250, 252); doc.rect(margin, y, pageWidth - margin * 2, rowH, 'F'); }
    doc.setTextColor(40, 40, 40);
    doc.text(String(it.description || '—'), colX.desc + 8, y + 16);
    doc.text(String(it.quantity ?? 1), colX.qty, y + 16, { align: 'right' });
    doc.text(fmt(it.unitPrice), colX.price, y + 16, { align: 'right' });
    doc.text(fmt(it.total ?? (it.quantity||1) * (it.unitPrice||0)), colX.total, y + 16, { align: 'right' });
    y += rowH;
  });
  if (items.length === 0) {
    doc.setTextColor(150, 150, 150);
    doc.text('No line items recorded', colX.desc + 8, y + 16);
    y += 24;
  }

  doc.setDrawColor(230, 230, 230);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  // ── Totals ──────────────────────────────────────────────────────────────
  const totalsX = pageWidth - margin - 170;
  const rows = [
    ['Subtotal', invoice.subtotal],
    ['Tax (18% GST)', invoice.taxAmount],
    ['Total', invoice.totalAmount],
    ['Paid', invoice.paidAmount],
    ['Due', invoice.dueAmount],
  ];
  rows.forEach(([label, value], i) => {
    const isTotal = label === 'Total';
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 11 : 9.5);
    doc.setTextColor(isTotal ? 20 : 100, isTotal ? 20 : 100, isTotal ? 20 : 100);
    doc.text(label, totalsX, y);
    doc.text(fmt(value), pageWidth - margin, y, { align: 'right' });
    y += isTotal ? 20 : 16;
  });

  y += 16;
  if (invoice.paymentMethod) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`Payment method: ${invoice.paymentMethod}`, margin, y);
    y += 14;
  }
  if (invoice.notes) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(140, 140, 140);
    const noteLines = doc.splitTextToSize(`Notes: ${invoice.notes}`, pageWidth - margin * 2);
    doc.text(noteLines, margin, y);
  }

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text('This is a computer-generated invoice.', pageWidth / 2, doc.internal.pageSize.getHeight() - 30, { align: 'center' });

  doc.save(`Invoice-${invoice.invoiceNumber || invoice._id || 'KrushnamCare'}.pdf`);
}
