import { describe, it } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { buildWorkbook, COLUMNS } from "../lib/workbook.js";

const records = [
  {
    receivedAt: "2026-12-04T15:00:00.000Z",
    guestName: "Marco Rossi",
    attendance: "Sì, ci sarò",
    adults: "2",
    children: "1",
    childrenAges: "4 anni",
    dietary: "Vegetariano",
    allergies: "lattosio",
    car: "Sì, sono automunito",
    navetta: "Sì, ho bisogno della navetta",
    notes: "Arriviamo venerdì"
  },
  {
    receivedAt: "2026-12-04T16:00:00.000Z",
    guestName: "Anna Bianchi",
    attendance: "No, purtroppo non potrò",
    adults: "",
    children: "",
    childrenAges: "",
    dietary: "",
    allergies: "",
    notes: ""
  }
];

describe("buildWorkbook", () => {
  it("genera un xlsx con intestazioni e tutte le righe", async () => {
    const buffer = await buildWorkbook(records);
    assert.ok(Buffer.isBuffer(buffer));
    assert.ok(buffer.length > 0);
    // Firma ZIP/XLSX
    assert.equal(buffer[0], 0x50);
    assert.equal(buffer[1], 0x4b);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Conferme RSVP");
    assert.ok(sheet);

    const headers = sheet.getRow(1).values.slice(1);
    assert.deepEqual(headers, COLUMNS.map((col) => col.header));

    assert.equal(sheet.getRow(2).getCell(2).value, "Marco Rossi");
    assert.equal(sheet.getRow(2).getCell(4).value, "2");
    assert.equal(sheet.getRow(2).getCell(8).value, "lattosio");
    assert.equal(sheet.getRow(2).getCell(9).value, "Sì, sono automunito");
    assert.equal(sheet.getRow(2).getCell(10).value, "Sì, ho bisogno della navetta");
    assert.equal(sheet.getRow(3).getCell(2).value, "Anna Bianchi");
    assert.equal(sheet.getRow(3).getCell(3).value, "No, purtroppo non potrò");
  });

  it("non esporta più dati sull'alloggio", () => {
    assert.equal(COLUMNS.some((col) => col.key === "hotel"), false);
    assert.equal(COLUMNS.some((col) => /hotel|chiostro|alloggio/i.test(col.header)), false);
  });

  it("non esporta la colonna email", async () => {
    assert.equal(COLUMNS.some((col) => col.key === "email"), false);
    assert.equal(COLUMNS.some((col) => /email/i.test(col.header)), false);

    const buffer = await buildWorkbook([
      { ...records[0], email: "marco@example.com" }
    ]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Conferme RSVP");
    const headers = sheet.getRow(1).values.slice(1);
    assert.equal(headers.includes("Email"), false);
    const rowValues = sheet.getRow(2).values.slice(1).map((value) => String(value ?? ""));
    assert.equal(rowValues.includes("marco@example.com"), false);
  });

  it("genera un foglio vuoto con sola intestazione", async () => {
    const buffer = await buildWorkbook([]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Conferme RSVP");
    assert.equal(sheet.rowCount, 1);
    assert.equal(sheet.getRow(1).getCell(1).value, "Data e ora (UTC)");
  });
});
