import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findDuplicateSubmission,
  sameSubmissionContent,
  submissionIdentity
} from "../lib/records.js";

const now = Date.parse("2026-12-10T12:00:00.000Z");

function record(extra = {}) {
  return {
    receivedAt: "2026-12-10T11:59:00.000Z",
    guestName: "Marco Rossi",
    email: "",
    attendance: "Sì, ci sarò",
    adults: "2",
    children: "0",
    childrenAges: "",
    dietary: "Vegetariano",
    allergies: "Nessuna",
    car: "Sì, sono automunito",
    navetta: "Sì, ho bisogno della navetta",
    notes: "",
    ...extra
  };
}

describe("submissionIdentity", () => {
  it("normalizza nome ed email", () => {
    const identity = submissionIdentity({
      guestName: "  NICOLÒ   D'Angelo ",
      email: " Nicolo@Example.COM "
    });
    assert.equal(identity.name, "nicolo d'angelo");
    assert.equal(identity.email, "nicolo@example.com");
  });
});

describe("findDuplicateSubmission", () => {
  it("riconosce lo stesso nome con accenti, maiuscole e spazi diversi", () => {
    const records = [record({ guestName: "Nicolò  D'Angelo" })];
    const found = findDuplicateSubmission(records, {
      guestName: "nicolo d'angelo",
      receivedAt: "2026-12-10T12:00:00.000Z"
    }, { now });
    assert.equal(found, records[0]);
  });

  it("con email confronta nome+email e non dipende dall'orario", () => {
    const records = [record({ email: "anna@example.com", receivedAt: "2025-01-01T00:00:00.000Z" })];
    assert.equal(
      findDuplicateSubmission(records, { guestName: "Marco Rossi", email: "ANNA@example.com" }, { now }),
      records[0]
    );
    assert.equal(
      findDuplicateSubmission(records, { guestName: "Marco Rossi", email: "altra@example.com" }, { now }),
      null
    );
  });

  it("senza email vale solo dentro la finestra temporale", () => {
    const records = [record()];
    assert.equal(findDuplicateSubmission(records, { guestName: "Marco Rossi" }, { now }), records[0]);
    const later = now + 11 * 60 * 1000;
    assert.equal(findDuplicateSubmission(records, { guestName: "Marco Rossi" }, { now: later }), null);
  });

  it("nome diverso non è un doppione", () => {
    assert.equal(
      findDuplicateSubmission([record()], { guestName: "Anna Bianchi" }, { now }),
      null
    );
  });

  it("non considera doppione una conferma senza data", () => {
    const records = [record({ receivedAt: "" })];
    assert.equal(findDuplicateSubmission(records, { guestName: "Marco Rossi" }, { now }), null);
  });
});

describe("sameSubmissionContent", () => {
  it("confronta i campi della conferma, non data e id", () => {
    const a = record({ id: "1" });
    const b = record({ id: "2", receivedAt: "2026-12-10T12:30:00.000Z" });
    assert.equal(sameSubmissionContent(a, b), true);
    assert.equal(sameSubmissionContent(a, { ...b, notes: "Cambio idea" }), false);
    assert.equal(sameSubmissionContent(a, { ...b, car: "No, non sono automunito" }), false);
    assert.equal(
      sameSubmissionContent(a, { ...b, navetta: "No, non ho bisogno della navetta" }),
      false
    );
  });
});
