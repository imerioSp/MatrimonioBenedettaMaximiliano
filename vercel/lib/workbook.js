import ExcelJS from "exceljs";
import { COUPLE_NAMES } from "./constants.js";

export const COLUMNS = [
  { header: "Data e ora (UTC)", key: "receivedAt", width: 24 },
  { header: "Nome", key: "guestName", width: 32 },
  { header: "Presenza", key: "attendance", width: 28 },
  { header: "Adulti", key: "adults", width: 10 },
  { header: "Bambini", key: "children", width: 10 },
  { header: "Età bambini", key: "childrenAges", width: 28 },
  { header: "Menu", key: "dietary", width: 40 },
  { header: "Allergie/Intolleranze", key: "allergies", width: 32 },
  { header: "Hotel Chiostro", key: "hotel", width: 48 },
  { header: "Auto", key: "car", width: 20 },
  { header: "Note", key: "notes", width: 40 },
  { header: "Email", key: "email", width: 32 }
];

/**
 * Genera un file .xlsx con tutte le conferme RSVP.
 * @param {object[]} records
 * @returns {Promise<Buffer>}
 */
export async function buildWorkbook(records) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `RSVP Matrimonio ${COUPLE_NAMES}`;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Conferme RSVP", {
    views: [{ state: "frozen", ySplit: 1 }]
  });
  sheet.columns = COLUMNS;

  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.alignment = { vertical: "middle" };

  for (const record of records) {
    sheet.addRow({
      receivedAt: record.receivedAt || "",
      guestName: record.guestName || "",
      attendance: record.attendance || "",
      adults: record.adults || "",
      children: record.children || "",
      childrenAges: record.childrenAges || "",
      dietary: record.dietary || "",
      allergies: record.allergies || "",
      hotel: record.hotel || "",
      car: record.car || "",
      notes: record.notes || "",
      email: record.email || ""
    });
  }

  sheet.eachRow((row, index) => {
    if (index === 1) return;
    row.alignment = { vertical: "top", wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
