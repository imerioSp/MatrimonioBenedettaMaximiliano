import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateRecordEdit, validateRsvp } from "../lib/validate.js";
import { LIMITS, HONEYPOT_FIELD, DIETARY_VALUES, NAVETTA_VALUES } from "../lib/constants.js";

const attending = {
  guestName: "Marco Rossi",
  attendance: "Sì, ci sarò",
  adults: 2,
  children: 1,
  childAge_1: "4 anni",
  dietary: "Vegetariano",
  allergies: "lattosio",
  car: "Sì, sono automunito",
  navetta: "Sì, ho bisogno della navetta",
  notes: "Arriviamo venerdì"
};

describe("validateRsvp", () => {
  it("accetta una conferma di presenza completa", () => {
    const result = validateRsvp(attending);
    assert.equal(result.ok, true);
    assert.equal(result.record.guestName, "Marco Rossi");
    assert.equal(result.record.adults, "2");
    assert.equal(result.record.children, "1");
    assert.equal(result.record.childrenAges, "4 anni");
    assert.equal(result.record.dietary, "Vegetariano");
    assert.equal(result.record.allergies, "lattosio");
    assert.equal(result.record.car, "Sì, sono automunito");
    assert.equal(result.record.navetta, "Sì, ho bisogno della navetta");
    assert.ok(result.record.receivedAt);
  });

  it("accetta una assenza senza i campi del ricevimento", () => {
    const result = validateRsvp({
      guestName: "Anna Bianchi",
      attendance: "No, purtroppo non potrò",
      notes: "Un abbraccio"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.adults, "");
    assert.equal(result.record.dietary, "");
    assert.equal(result.record.notes, "Un abbraccio");
  });

  it("accetta adultsCount e childrenCount come nel modulo", () => {
    const result = validateRsvp({
      ...attending,
      adults: undefined,
      children: undefined,
      adultsCount: "3",
      childrenCount: "0"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.adults, "3");
    assert.equal(result.record.children, "0");
    assert.equal(result.record.childrenAges, "");
  });

  it("ignora le richieste con honeypot compilato", () => {
    const result = validateRsvp({ ...attending, [HONEYPOT_FIELD]: "http://spam.test" });
    assert.equal(result.ignored, true);
    assert.equal(result.ok, undefined);
  });

  it("rifiuta un corpo vuoto o non oggetto", () => {
    assert.equal(validateRsvp(null).ok, false);
    assert.equal(validateRsvp("no").ok, false);
    assert.equal(validateRsvp([]).ok, false);
  });

  it("richiede il nome e ne limita la lunghezza", () => {
    assert.match(validateRsvp({ ...attending, guestName: "  " }).error, /nome/i);
    assert.match(
      validateRsvp({ ...attending, guestName: "A".repeat(LIMITS.guestName + 1) }).error,
      /lungo/i
    );
  });

  it("accetta un nome lungo esattamente al limite", () => {
    const result = validateRsvp({ ...attending, guestName: "A".repeat(LIMITS.guestName) });
    assert.equal(result.ok, true);
  });

  it("rifiuta una presenza non prevista", () => {
    assert.match(validateRsvp({ ...attending, attendance: "Forse" }).error, /parteciperete/i);
  });

  it("ignora il campo alloggio, non più gestito", () => {
    const result = validateRsvp({ ...attending, hotel: "Qualsiasi hotel" });
    assert.equal(result.ok, true);
    assert.equal("hotel" in result.record, false);
  });

  it("accetta tutti i valori della navetta ed è facoltativa", () => {
    for (const navetta of NAVETTA_VALUES) {
      const result = validateRsvp({ ...attending, navetta });
      assert.equal(result.ok, true, `navetta rifiutata: ${navetta}`);
      assert.equal(result.record.navetta, navetta);
    }
    const empty = validateRsvp({ ...attending, navetta: "" });
    assert.equal(empty.ok, true);
    assert.equal(empty.record.navetta, "");
    const missing = validateRsvp({ ...attending, navetta: undefined });
    assert.equal(missing.ok, true);
    assert.equal(missing.record.navetta, "");
  });

  it("rifiuta adulti e bambini fuori intervallo", () => {
    assert.match(validateRsvp({ ...attending, adults: 0 }).error, /adulti/i);
    assert.match(validateRsvp({ ...attending, adults: 7 }).error, /adulti/i);
    assert.match(validateRsvp({ ...attending, children: -1 }).error, /bambini/i);
    assert.match(validateRsvp({ ...attending, children: 5 }).error, /bambini/i);
  });

  it("accetta tutti i menu previsti, incluso No pesce", () => {
    for (const dietary of DIETARY_VALUES) {
      const result = validateRsvp({ ...attending, dietary });
      assert.equal(result.ok, true, `menu rifiutato: ${dietary}`);
      assert.equal(result.record.dietary, dietary);
    }
    assert.ok(DIETARY_VALUES.includes("No pesce"));
  });

  it("rifiuta menu, allergie e note non validi", () => {
    assert.match(validateRsvp({ ...attending, dietary: "Sushi" }).error, /alimentare/i);
    assert.match(validateRsvp({ ...attending, car: "Bicicletta" }).error, /auto/i);
    assert.match(validateRsvp({ ...attending, navetta: "Forse" }).error, /navetta/i);
    assert.match(
      validateRsvp({ ...attending, allergies: "x".repeat(LIMITS.allergies + 1) }).error,
      /allergie/i
    );
    assert.match(
      validateRsvp({ ...attending, notes: "n".repeat(LIMITS.notes + 1) }).error,
      /messaggio/i
    );
  });

  it("rifiuta un'età dei bambini troppo lunga", () => {
    const result = validateRsvp({
      ...attending,
      childAge_1: "x".repeat(LIMITS.childAge + 1)
    });
    assert.match(result.error, /età/i);
  });

  it("imposta Nessuna se le allergie sono vuote", () => {
    const result = validateRsvp({ ...attending, allergies: "  " });
    assert.equal(result.ok, true);
    assert.equal(result.record.allergies, "Nessuna");
  });
});

describe("validateRecordEdit", () => {
  const existing = {
    id: "r1",
    receivedAt: "2026-12-10T10:00:00.000Z",
    ...attending,
    childrenAges: "4 anni"
  };

  it("applica solo i campi inviati e conserva id e data di ricezione", () => {
    const result = validateRecordEdit(existing, {
      notes: "Nuova nota",
      car: "No, non sono automunito",
      navetta: "No, non ho bisogno della navetta"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.notes, "Nuova nota");
    assert.equal(result.record.car, "No, non sono automunito");
    assert.equal(result.record.navetta, "No, non ho bisogno della navetta");
    assert.equal(result.record.guestName, existing.guestName);
    assert.equal(result.record.id, "r1");
    assert.equal(result.record.receivedAt, existing.receivedAt);
  });

  it("rifiuta i valori non previsti", () => {
    assert.match(validateRecordEdit(existing, { car: "Bicicletta" }).error, /auto/i);
    assert.match(validateRecordEdit(existing, { navetta: "Forse" }).error, /navetta/i);
    assert.match(validateRecordEdit(existing, { dietary: "Sushi" }).error, /alimentare/i);
  });

  it("ignora il campo alloggio, non più modificabile", () => {
    const result = validateRecordEdit({ ...existing, hotel: "Vecchio hotel" }, {
      hotel: "Nuovo hotel",
      notes: "Nota"
    });
    assert.equal(result.ok, true);
    assert.equal(result.record.notes, "Nota");
    assert.equal("hotel" in result.record, false);
  });

  it("con l'assenza svuota i campi del ricevimento", () => {
    const result = validateRecordEdit(existing, { attendance: "No, purtroppo non potrò" });
    assert.equal(result.ok, true);
    assert.equal(result.record.adults, "");
    assert.equal(result.record.dietary, "");
  });
});
