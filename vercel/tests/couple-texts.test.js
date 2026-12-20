import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { buildNotificationContent } from "../lib/mail.js";
import { buildWorkbook } from "../lib/workbook.js";
import { adminPageHtml } from "../lib/admin-page.js";
import {
  BLOB_JSON_PATH,
  BLOB_PREFIX,
  BLOB_XLSX_PATH,
  EXPORT_FILENAME
} from "../lib/constants.js";

const OLD_NAMES = /imerio|marilena/i;

describe("testi per Benedetta & Maximiliano", () => {
  const content = buildNotificationContent({
    record: { guestName: "Marco Rossi", attendance: "Sì, ci sarò" },
    downloadUrl: "https://example.test/api/rsvp-export?token=abc"
  });

  it("oggetto e testo della mail citano Benedetta & Maximiliano", () => {
    assert.equal(content.subject, "Nuova conferma RSVP Benedetta & Maximiliano: Marco Rossi");
    assert.match(content.text, /modulo RSVP del matrimonio di Benedetta & Maximiliano/);
    assert.match(content.html, /matrimonio di Benedetta &amp; Maximiliano/);
  });

  it("la mail include il link alla dashboard per gestire le risposte", () => {
    const previous = process.env.PUBLIC_BASE_URL;
    process.env.PUBLIC_BASE_URL = "https://rsvp.example.test";
    try {
      const content = buildNotificationContent({
        record: { guestName: "Marco Rossi", attendance: "Sì, ci sarò" },
        downloadUrl: "https://rsvp.example.test/api/rsvp-export?token=abc"
      });
      assert.ok(content.text.includes("Per visualizzare o modificare le risposte ricevute nel file Excel, vai alla dashboard:"));
      assert.ok(content.text.includes("https://rsvp.example.test/admin"));
      assert.ok(content.html.includes('<a href="https://rsvp.example.test/admin">Vai alla dashboard</a>'));
      assert.ok(content.html.includes("visualizzare o modificare le risposte ricevute nel file Excel"));
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_BASE_URL;
      else process.env.PUBLIC_BASE_URL = previous;
    }
  });

  it("la mail non cita Imerio e Marilena", () => {
    assert.doesNotMatch(content.subject, OLD_NAMES);
    assert.doesNotMatch(content.text, OLD_NAMES);
    assert.doesNotMatch(content.html, OLD_NAMES);
  });

  it("i metadati dell'Excel citano la nuova coppia", async () => {
    const buffer = await buildWorkbook([]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    assert.equal(workbook.creator, "RSVP Matrimonio Benedetta & Maximiliano");
  });
});

describe("nome del file Excel e prefisso Blob", () => {
  it("il file esportato si chiama rsvp-matrimonio-benedetta-maximiliano.xlsx", () => {
    assert.equal(EXPORT_FILENAME, "rsvp-matrimonio-benedetta-maximiliano.xlsx");
    assert.match(adminPageHtml(), /a\.download = "rsvp-matrimonio-benedetta-maximiliano\.xlsx"/);
  });

  it("GET /api/rsvp-export usa EXPORT_FILENAME nel Content-Disposition", () => {
    const source = readFileSync(new URL("../api/rsvp-export.js", import.meta.url), "utf8");
    assert.match(source, /"Content-Disposition",\s*`attachment; filename="\$\{EXPORT_FILENAME\}"`/);
  });

  it("GET /api/rsvp-export rigenera il file dai dati correnti", () => {
    const source = readFileSync(new URL("../api/rsvp-export.js", import.meta.url), "utf8");
    assert.match(source, /buildWorkbook\(records\)/);
    assert.doesNotMatch(source, /loadWorkbookBuffer/);
  });

  it("i file Blob stanno sotto il prefisso matrimonio-bm/", () => {
    assert.equal(BLOB_PREFIX, "matrimonio-bm/");
    assert.equal(BLOB_JSON_PATH, "matrimonio-bm/rsvp/submissions.json");
    assert.equal(BLOB_XLSX_PATH, "matrimonio-bm/rsvp/rsvp-matrimonio-benedetta-maximiliano.xlsx");
  });
});
