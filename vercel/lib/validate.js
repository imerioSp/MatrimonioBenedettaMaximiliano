import {
  ATTENDANCE_VALUES,
  CAR_VALUES,
  DIETARY_VALUES,
  LIMITS,
  HONEYPOT_FIELD,
  NAVETTA_VALUES
} from "./constants.js";

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Caratteri di controllo C0 (tranne tab e newline): possono finire in email o
// Excel e sporcare subject/testo.
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

function hasControlChars(value) {
  return CONTROL_CHARS.test(value);
}

// Formato volutamente semplice: serve a riconoscere l'email per la deduplica,
// non a certificarla.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isIntInRange(value, min, max) {
  const n = typeof value === "number" ? value : parseInt(String(value), 10);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/**
 * Valida il corpo della richiesta RSVP rispetto ai campi del modulo attuale.
 * @returns {{ ignored: true } | { ok: false, error: string } | { ok: true, record: object }}
 */
export function validateRsvp(body) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Richiesta non valida." };
  }

  if (Object.keys(body).length > LIMITS.maxFields) {
    return { ok: false, error: "Richiesta non valida." };
  }

  if (asString(body[HONEYPOT_FIELD])) {
    return { ignored: true };
  }

  const guestName = asString(body.guestName);
  if (!guestName) {
    return { ok: false, error: "Per favore inserite nome e cognome." };
  }
  if (guestName.length > LIMITS.guestName) {
    return { ok: false, error: "Il nome è troppo lungo." };
  }
  if (hasControlChars(guestName)) {
    return { ok: false, error: "Il nome contiene caratteri non validi." };
  }

  const email = asString(body.email).toLowerCase();
  if (email) {
    if (email.length > LIMITS.email || !EMAIL_PATTERN.test(email)) {
      return { ok: false, error: "L'indirizzo email non è valido." };
    }
  }

  const attendance = asString(body.attendance);
  if (!ATTENDANCE_VALUES.includes(attendance)) {
    return { ok: false, error: "Selezionate se parteciperete o meno." };
  }

  const attending = attendance.startsWith("Sì");
  const receivedAt = new Date().toISOString();

  const record = {
    receivedAt,
    guestName,
    email,
    attendance,
    adults: "",
    children: "",
    childrenAges: "",
    dietary: "",
    allergies: "",
    car: "",
    navetta: "",
    notes: asString(body.notes)
  };

  if (record.notes.length > LIMITS.notes) {
    return { ok: false, error: "Il messaggio è troppo lungo." };
  }
  if (hasControlChars(record.notes)) {
    return { ok: false, error: "Il messaggio contiene caratteri non validi." };
  }

  if (!attending) {
    return { ok: true, record };
  }

  const adults = isIntInRange(body.adults ?? body.adultsCount, LIMITS.minAdults, LIMITS.maxAdults);
  if (adults == null) {
    return { ok: false, error: "Il numero di adulti non è valido." };
  }

  const children = isIntInRange(body.children ?? body.childrenCount, 0, LIMITS.maxChildren);
  if (children == null) {
    return { ok: false, error: "Il numero di bambini non è valido." };
  }

  const dietary = asString(body.dietary);
  if (!DIETARY_VALUES.includes(dietary)) {
    return { ok: false, error: "La preferenza alimentare non è valida." };
  }

  const allergies = asString(body.allergies) || "Nessuna";
  if (allergies.length > LIMITS.allergies) {
    return { ok: false, error: "Il campo allergie è troppo lungo." };
  }

  let ages = [];
  if (Array.isArray(body.childrenAges)) {
    ages = body.childrenAges.map((item) => asString(item)).filter(Boolean);
  } else if (typeof body.childrenAges === "string" && body.childrenAges.trim()) {
    ages = body.childrenAges.split(",").map((item) => item.trim()).filter(Boolean);
  } else {
    for (let i = 1; i <= children; i += 1) {
      const age = asString(body[`childAge_${i}`]);
      if (age) ages.push(age);
    }
  }
  if (ages.some((age) => age.length > LIMITS.childAge)) {
    return { ok: false, error: "Un'età dei bambini è troppo lunga." };
  }
  if (ages.length > LIMITS.maxChildren) {
    return { ok: false, error: "Ci sono troppe età dei bambini." };
  }

  // Auto: domanda facoltativa del modulo; se presente deve essere una delle
  // risposte previste.
  const car = asString(body.car);
  if (car && !CAR_VALUES.includes(car)) {
    return { ok: false, error: "La scelta sull'auto non è valida." };
  }

  // Navetta: domanda facoltativa del modulo; se presente deve essere una delle
  // risposte previste.
  const navetta = asString(body.navetta);
  if (navetta && !NAVETTA_VALUES.includes(navetta)) {
    return { ok: false, error: "La scelta sulla navetta non è valida." };
  }

  record.adults = String(adults);
  record.children = String(children);
  record.childrenAges = ages.join(", ");
  record.dietary = dietary;
  record.allergies = allergies;
  record.car = car;
  record.navetta = navetta;

  return { ok: true, record };
}

// Campi della conferma modificabili dall'area riservata.
export const EDITABLE_RECORD_FIELDS = [
  "guestName",
  "email",
  "attendance",
  "adults",
  "children",
  "childrenAges",
  "dietary",
  "allergies",
  "car",
  "navetta",
  "notes"
];

/**
 * Valida la modifica di una conferma esistente: applica solo i campi inviati,
 * riusa le regole del modulo RSVP e conserva id e data di ricezione originali.
 * @returns {{ ok: false, error: string } | { ok: true, record: object }}
 */
export function validateRecordEdit(existing, changes) {
  if (!existing || typeof existing !== "object" || Array.isArray(existing)) {
    return { ok: false, error: "Conferma non valida." };
  }
  const candidate = { ...existing };
  for (const field of EDITABLE_RECORD_FIELDS) {
    if (changes && Object.prototype.hasOwnProperty.call(changes, field)) {
      candidate[field] = changes[field];
    }
  }
  const validated = validateRsvp(candidate);
  if (!validated.ok) {
    return validated;
  }
  return {
    ok: true,
    record: { ...validated.record, id: existing.id, receivedAt: existing.receivedAt }
  };
}
