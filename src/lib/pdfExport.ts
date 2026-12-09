import { jsPDF } from 'jspdf';
import { PurchaseOrder, Quotation } from '../types';

const COMPANY_HEADER = 'AVITAAS RECYCLING HUB PRIVATE LIMITED';
const COMPANY_ADDRESS =
  'Village Abdulagarh, Tehsil Barara, Ambala, Haryana - 133201, India | +91 9091555551 | avitaasrecyclinghub@gmail.com';

function formatINR(amount: number): string {
  return `INR ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function downloadQuotationPdf(quotation: Quotation) {
  const doc = new jsPDF();

  // Brand header
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(COMPANY_HEADER, 14, 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(COMPANY_ADDRESS, 14, 22);
  doc.text('Commercial Material Purchase Quotation', 14, 28);

  // Meta block
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Quotation No: ${quotation.quotationNumber} (v${quotation.version})`, 14, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Material Offer Ref: ${quotation.offerCode}`, 14, 51);
  doc.text(`Supplier: ${quotation.supplierName}`, 14, 57);
  doc.text(`Status: ${quotation.status}`, 140, 44);
  doc.text(`Valid Until: ${quotation.validUntil}`, 140, 51);
  doc.text(`Prepared By: ${quotation.createdBy}`, 140, 57);

  // Table header
  let y = 70;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 6, 182, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Material Description', 16, y);
  doc.text('Qty', 110, y);
  doc.text('Unit', 128, y);
  doc.text('Rate', 148, y);
  doc.text('Amount', 172, y);

  doc.setFont('helvetica', 'normal');
  y += 8;
  for (const item of quotation.items) {
    doc.text(item.material.slice(0, 46), 16, y);
    doc.text(String(item.quantity), 110, y);
    doc.text(item.unit, 128, y);
    doc.text(item.rate.toLocaleString('en-IN'), 148, y);
    doc.text(item.amount.toLocaleString('en-IN'), 172, y);
    y += 7;
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
  }

  // Totals
  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(120, y, 196, y);
  y += 7;
  doc.text(`Subtotal:`, 122, y);
  doc.text(formatINR(quotation.subtotal), 196, y, { align: 'right' });
  y += 6;
  doc.text(`Transportation:`, 122, y);
  doc.text(formatINR(quotation.transportCharges), 196, y, { align: 'right' });
  y += 6;
  doc.text(`Applicable Tax (${quotation.taxPercent}%):`, 122, y);
  doc.text(formatINR(quotation.taxAmount), 196, y, { align: 'right' });
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Total Quoted Value:`, 122, y);
  doc.text(formatINR(quotation.totalAmount), 196, y, { align: 'right' });

  // Terms
  y += 14;
  doc.setFontSize(9.5);
  doc.text('Commercial Terms & Conditions:', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const splitTerms = doc.splitTextToSize(
    quotation.terms ||
      'Final purchase rates and quantities are subject to authorised approval, physical weighment verification at AVITAAS Ambala facility, and applicable statutory compliance.',
    182
  );
  doc.text(splitTerms, 14, y);

  if (quotation.respondedAt) {
    y += splitTerms.length * 5 + 8;
    doc.setFont('helvetica', 'bold');
    doc.text(`Supplier Acceptance / Response Timestamp: ${quotation.respondedAt}`, 14, y);
  }

  doc.save(`${quotation.quotationNumber}_v${quotation.version}.pdf`);
}

export function downloadPurchaseOrderPdf(po: PurchaseOrder) {
  const doc = new jsPDF();

  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(COMPANY_HEADER, 14, 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(COMPANY_ADDRESS, 14, 22);
  doc.text('Purchase Order & Transaction Summary', 14, 28);

  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Purchase Order: ${po.poNumber}`, 14, 44);
  doc.text(`Transaction ID: ${po.transactionId}`, 120, 44);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const rows: [string, string][] = [
    ['Supplier', po.supplierName],
    ['Purchase Date', po.purchaseDate],
    ['Material Description', po.materialDescription],
    ['Approved Quantity', `${po.approvedQuantity} ${po.unit}`],
    ['Approved Rate', formatINR(po.rate)],
    ['Transportation Charges', formatINR(po.transportCharges)],
    ['Applicable Tax', formatINR(po.taxAmount)],
    ['Total Purchase Value', formatINR(po.totalAmount)],
    ['Delivery Location', po.deliveryLocation],
    ['Weighment Slip No.', po.weighmentSlipNo || 'Pending Weighment'],
    ['Verified Net Weight', po.weighmentNetKg ? `${po.weighmentNetKg} KG` : 'Pending'],
    ['Order Status', po.status],
    ['Payment Status', po.paymentStatus],
    ['Payment Advice Ref', po.paymentAdviceRef || 'Not Issued Yet'],
    ['ERP Sync Status', po.erpSyncStatus],
  ];

  let y = 58;
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, 14, y);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 68, y);
    y += 8;
  }

  doc.save(`${po.poNumber}_${po.transactionId}.pdf`);
}

export function downloadReportPdf(title: string, columns: string[], rows: string[][]) {
  const doc = new jsPDF({ orientation: 'landscape' });

  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`${COMPANY_HEADER} — ${title}`, 12, 14);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 12, 20);

  let y = 34;
  const colWidth = 273 / Math.max(columns.length, 1);

  doc.setFillColor(241, 245, 249);
  doc.rect(12, y - 5, 273, 8, 'F');
  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  columns.forEach((col, i) => {
    doc.text(col.slice(0, 24), 14 + i * colWidth, y);
  });

  doc.setFont('helvetica', 'normal');
  y += 7;
  for (const row of rows) {
    row.forEach((cell, i) => {
      doc.text(String(cell || '').slice(0, 26), 14 + i * colWidth, y);
    });
    y += 6.5;
    if (y > 195) {
      doc.addPage();
      y = 20;
    }
  }

  doc.save(`AVITAAS_${title.replace(/\s+/g, '_')}.pdf`);
}

export function downloadCsvExcel(filename: string, columns: string[], rows: (string | number)[][]) {
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [columns.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
