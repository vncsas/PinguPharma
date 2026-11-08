import PDFDocument from "pdfkit";
import type { ReservationView } from "../../domain/entities/Reservation.js";

export class ReceiptPdfService {
  async generate(reservation: ReservationView): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      const buffers: Buffer[] = [];
      doc.on("data", (chunk) => buffers.push(chunk as Buffer));
      doc.on("end", () => resolve(Buffer.concat(buffers)));
      doc.on("error", reject);

      doc.fillColor("#0058ff").fontSize(22).text("PinguPharma", { align: "left" });
      doc.moveDown(0.2);
      doc.fillColor("#333").fontSize(14).text("Comprovante de retirada de medicamento", { align: "left" });
      doc.moveDown();

      doc.fillColor("#000").fontSize(11);
      doc.text(`Código de reserva: ${reservation.code}`);
      doc.text(`Status: ${statusLabel(reservation.status)}`);
      doc.text(`Criado em: ${fmtDate(reservation.createdAt)}`);
      doc.text(`Válido até: ${fmtDate(reservation.expiresAt)}`);
      if (reservation.fulfilledAt) doc.text(`Retirado em: ${fmtDate(reservation.fulfilledAt)}`);
      if (reservation.canceledAt) doc.text(`Cancelado em: ${fmtDate(reservation.canceledAt)}`);

      doc.moveDown();
      doc.fillColor("#0058ff").fontSize(13).text("Cidadão");
      doc.fillColor("#000").fontSize(11);
      doc.text(`Nome: ${reservation.citizenName ?? "—"}`);
      doc.text(`CPF: ${maskCpf(reservation.citizenCpf)}`);

      doc.moveDown();
      doc.fillColor("#0058ff").fontSize(13).text("Medicamento");
      doc.fillColor("#000").fontSize(11);
      doc.text(`Nome comercial: ${reservation.productName}`);
      if (reservation.productGenericName) doc.text(`Princípio ativo: ${reservation.productGenericName}`);
      doc.text(`SKU: ${reservation.productSku}`);
      doc.text(`Quantidade reservada: ${reservation.quantity}`);

      doc.moveDown();
      doc.fillColor("#0058ff").fontSize(13).text("UBS de retirada");
      doc.fillColor("#000").fontSize(11);
      doc.text(reservation.ubsName);
      doc.text(reservation.ubsAddress);

      doc.moveDown(2);
      doc
        .fillColor("#666")
        .fontSize(9)
        .text(
          "Documento gerado eletronicamente. Apresente este código na farmácia da UBS junto com um documento com foto para retirar o medicamento.",
          { align: "justify" },
        );

      doc.end();
    });
  }
}

function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

function maskCpf(cpf: string | undefined): string {
  if (!cpf) return "—";
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return cpf;
  return `${digits.slice(0, 3)}.***.***-${digits.slice(9)}`;
}

function statusLabel(status: string): string {
  switch (status) {
    case "PENDING": return "Aguardando retirada";
    case "FULFILLED": return "Retirado";
    case "EXPIRED": return "Expirado";
    case "CANCELED": return "Cancelado";
    default: return status;
  }
}
