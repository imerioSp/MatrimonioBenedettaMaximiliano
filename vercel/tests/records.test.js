import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ensureRecordIds,
  removeRecordById,
  updateRecordById,
  withRecordId,
  hasStableId
} from "../lib/records.js";

describe("withRecordId e ensureRecordIds", () => {
  it("conserva un id già presente", () => {
    const record = { id: "abc-123", guestName: "Anna" };
    assert.equal(withRecordId(record).id, "abc-123");
    const { records, changed } = ensureRecordIds([record]);
    assert.equal(changed, false);
    assert.equal(records[0].id, "abc-123");
  });

  it("assegna un id alle conferme che non ce l'hanno", () => {
    const { records, changed } = ensureRecordIds([
      { guestName: "Marco Rossi" },
      { id: "keep-me", guestName: "Anna" }
    ]);
    assert.equal(changed, true);
    assert.equal(hasStableId(records[0]), true);
    assert.equal(records[0].guestName, "Marco Rossi");
    assert.equal(records[1].id, "keep-me");
    assert.notEqual(records[0].id, records[1].id);
  });

  it("accetta un id con spazi iniziali o finali e lo normalizza", () => {
    const { records, changed } = ensureRecordIds([{ id: "  xyz  ", guestName: "Luca" }]);
    assert.equal(changed, true);
    assert.equal(records[0].id, "xyz");
  });
});

describe("removeRecordById", () => {
  it("elimina solo la riga con l'id indicato e assegna id mancanti", () => {
    const result = removeRecordById(
      [
        { id: "one", guestName: "Anna" },
        { guestName: "TEST Orchestratore (da cancellare)" },
        { id: "three", guestName: "Luca" }
      ],
      "one"
    );
    assert.equal(result.ok, true);
    assert.equal(result.records.length, 2);
    assert.deepEqual(
      result.records.map((row) => row.guestName),
      ["TEST Orchestratore (da cancellare)", "Luca"]
    );
    assert.equal(hasStableId(result.records[0]), true);
    assert.equal(result.records[1].id, "three");
  });

  it("segnala se l'id non esiste e conserva le altre righe", () => {
    const result = removeRecordById([{ id: "keep", guestName: "Anna" }], "mancante");
    assert.equal(result.ok, false);
    assert.equal(result.reason, "not_found");
    assert.equal(result.records.length, 1);
    assert.equal(result.records[0].guestName, "Anna");
  });

  it("rifiuta un id vuoto", () => {
    const result = removeRecordById([{ id: "keep", guestName: "Anna" }], "  ");
    assert.equal(result.ok, false);
    assert.equal(result.reason, "invalid");
  });
});

describe("updateRecordById", () => {
  it("sostituisce i dati della riga indicata conservando id e data di ricezione", () => {
    const result = updateRecordById(
      [
        { id: "one", receivedAt: "2026-12-10T10:00:00.000Z", guestName: "Anna", dietary: "Vegetariano" },
        { id: "two", receivedAt: "2026-12-10T11:00:00.000Z", guestName: "Luca" }
      ],
      "one",
      { guestName: "Anna Bianchi", receivedAt: "2026-12-11T09:00:00.000Z", dietary: "Vegano" }
    );
    assert.equal(result.ok, true);
    assert.equal(result.records[0].guestName, "Anna Bianchi");
    assert.equal(result.records[0].dietary, "Vegano");
    assert.equal(result.records[0].id, "one");
    assert.equal(result.records[0].receivedAt, "2026-12-10T10:00:00.000Z");
    assert.equal(result.records[1].guestName, "Luca");
  });

  it("assegna gli id mancanti e segnala quando l'id non esiste", () => {
    const result = updateRecordById([{ guestName: "Anna" }], "mancante", { guestName: "X" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "not_found");
    assert.equal(result.changed, true);
    assert.equal(hasStableId(result.records[0]), true);
  });

  it("rifiuta un id vuoto", () => {
    const result = updateRecordById([{ id: "x" }], "  ", { guestName: "X" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "invalid");
  });
});
