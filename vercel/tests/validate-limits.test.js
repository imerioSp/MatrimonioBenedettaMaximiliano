import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateRsvp } from "../lib/validate.js";
import { LIMITS } from "../lib/constants.js";

const base = {
  guestName: "Marco Rossi",
  attendance: "Sì, ci sarò",
  adults: 2,
  children: 0,
  dietary: "Menu classico (nessuna esigenza particolare)"
};

describe("validateRsvp: limiti del payload", () => {
  it("accetta l'email facoltativa e la normalizza", () => {
    const result = validateRsvp({ ...base, email: "  Marco@Example.COM " });
    assert.equal(result.ok, true);
    assert.equal(result.record.email, "marco@example.com");
  });

  it("rifiuta un'email non valida o troppo lunga", () => {
    assert.match(validateRsvp({ ...base, email: "non-una-email" }).error, /email/i);
    assert.match(
      validateRsvp({ ...base, email: `${"a".repeat(LIMITS.email)}@x.it` }).error,
      /email/i
    );
  });

  it("rifiuta un corpo con troppi campi", () => {
    const body = { ...base };
    for (let i = 0; i <= LIMITS.maxFields; i += 1) body[`extra_${i}`] = "x";
    assert.equal(validateRsvp(body).ok, false);
  });

  it("rifiuta caratteri di controllo nel nome e nelle note", () => {
    assert.match(validateRsvp({ ...base, guestName: "Marco\u0000Rossi" }).error, /caratteri/i);
    assert.match(validateRsvp({ ...base, notes: "Ciao\u0007" }).error, /caratteri/i);
  });

  it("accetta le note con a capo ma rifiuta troppe età dei bambini", () => {
    const ok = validateRsvp({ ...base, notes: "Prima riga\nSeconda riga" });
    assert.equal(ok.ok, true);

    const tooMany = validateRsvp({
      ...base,
      children: 1,
      childrenAges: ["4", "5", "6", "7", "8"]
    });
    assert.equal(tooMany.ok, false);
  });
});
