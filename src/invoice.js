// Invoice PDF. Plain invoice for a seller NOT registered under GST (no tax shown).
// A GST tax invoice (GSTIN, HSN, CGST/SGST/IGST) is a separate job once a CA confirms
// the registration and format.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatINR } from './money.js';

const JAMUN = rgb(0x7a / 255, 0x1f / 255, 0x4e / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.33, 0.33, 0.33);
const rs = p => formatINR(p, { symbol: 'Rs. ' }); // Standard PDF fonts have no ₹ glyph

export async function makeInvoicePdf({ seller, invoiceNo, date, order, items }) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${invoiceNo}`);
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let y = 790;
  const text = (s, x, size = 10, f = font, color = INK) => page.drawText(String(s ?? ''), { x, y, size, font: f, color });
  const right = (s, xr, size = 10, f = font) => page.drawText(String(s), { x: xr - f.widthOfTextAtSize(String(s), size), y, size, font: f, color: INK });

  text('Achyuta Labs', 48, 20, bold, JAMUN); right('INVOICE', 547, 14, bold); y -= 18;
  text(seller.legalName, 48, 9, font, MUTED); right(invoiceNo, 547, 10, bold); y -= 13;
  text(seller.address, 48, 9, font, MUTED); right(date, 547, 9); y -= 13;
  if (seller.contact) { text(seller.contact, 48, 9, font, MUTED); } right(`Order ${order.order_no}`, 547, 9); y -= 30;

  text('Billed to', 48, 9, bold, MUTED); y -= 14;
  text(order.billing_company || order.customer_name, 48, 11, bold); y -= 13;
  if (order.billing_gstin) { text(`GSTIN: ${order.billing_gstin}`, 48, 9); y -= 13; }
  text(`WhatsApp: +91 ${order.whatsapp}`, 48, 9); y -= 30;

  page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 22, color: rgb(0.96, 0.957, 0.94) });
  text('Item', 56, 9, bold); right('Qty', 380, 9, bold); right('Price', 460, 9, bold); right('Amount', 540, 9, bold); y -= 28;
  let total = 0;
  for (const it of items) {
    const amt = it.unit_paise * it.qty; total += amt;
    text(it.name.slice(0, 60), 56, 10);
    right(it.qty, 380); right(rs(it.unit_paise), 460); right(rs(amt), 540); y -= 13;
    if (it.personal_text) { text(`Personalised: ${it.personal_text}`.slice(0, 70), 56, 8, font, MUTED); y -= 13; }
    y -= 6;
  }
  page.drawLine({ start: { x: 48, y: y + 4 }, end: { x: 547, y: y + 4 }, thickness: 0.5, color: MUTED }); y -= 14;
  text('Total paid', 330, 11, bold); right(rs(total), 540, 11, bold); y -= 14;
  text(`Paid by UPI${order.upi_ref ? `, ref ${order.upi_ref}` : ''}`, 330, 8, font, MUTED); y -= 40;

  text(seller.gstNote || 'Seller not registered under GST. No GST charged.', 48, 8, font, MUTED); y -= 12;
  text('Gifts that stay. From Palnadu, with care.', 48, 8, font, MUTED);
  if (total !== order.total_paise) throw new Error('invoice total does not match order total');
  return pdf.save();
}
