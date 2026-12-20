export type ReceiptPdfData = {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  amount: string;
  paymentMethod: string;
  paidAt: string;
  brand?: string;
};

const ascii = (value: unknown) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

export function buildReceiptPdf(data: ReceiptPdfData): string {
  const lines = [
    data.brand || "EDIT MARKET PRO",
    "RECU DE PAIEMENT",
    "",
    "Reference : " + data.orderNumber,
    "Date : " + data.paidAt,
    "",
    "CLIENT",
    "Nom : " + data.customerName,
    "E-mail : " + data.customerEmail,
    "",
    "ACHAT",
    "Produit : " + data.productName,
    "Montant paye : " + data.amount,
    "Moyen de paiement : " + data.paymentMethod,
    "",
    "Statut : PAIEMENT CONFIRME",
    "",
    "Merci pour votre achat sur " + (data.brand || "Edit Market Pro") + ".",
    "Ce document confirme la reception de votre paiement.",
  ].flatMap((line) => {
    if (line.length <= 82) return [line];
    const parts: string[] = [];
    for (let i = 0; i < line.length; i += 82) parts.push(line.slice(i, i + 82));
    return parts;
  });

  const commands = [
    "BT",
    "/F1 18 Tf",
    "50 790 Td",
    "(" + ascii(lines[0]) + ") Tj",
    "0 -34 Td",
    "/F1 14 Tf",
    "(" + ascii(lines[1]) + ") Tj",
    "/F1 10 Tf",
    ...lines.slice(2).flatMap((line) => ["0 -22 Td", "(" + ascii(line) + ") Tj"]),
    "ET",
  ].join("\n");
  const stream = commands + "\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream, "ascii") + " >>\nstream\n" + stream + "endstream",
  ];
  let document = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(document, "ascii"));
    document += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xrefOffset = Buffer.byteLength(document, "ascii");
  document += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) {
    document += String(offset).padStart(10, "0") + " 00000 n \n";
  }
  document += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  return Buffer.from(document, "ascii").toString("base64");
}
