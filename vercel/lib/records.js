import { randomUUID } from "node:crypto";

// Finestra in cui una seconda conferma con lo stesso nome (senza email) viene
// considerata un doppio invio: retry di rete, doppio click, invio ripetuto.
export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

function normalizeName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

/**
 * Identità usata per riconoscere un doppio invio: nome e email normalizzati
 * (minuscole, spazi compattati, accenti rimossi dal nome).
 */
export function submissionIdentity(record) {
  return {
    name: normalizeName(record && record.guestName),
    email: normalizeEmail(record && record.email)
  };
}

/**
 * Cerca una conferma già presente che corrisponda al candidato.
 * Con l'email basta il confronto nome+email; senza email vale solo entro la
 * finestra temporale, così una correzione successiva non viene bloccata.
 * @returns {object|null} la conferma esistente o null
 */
export function findDuplicateSubmission(
  records,
  candidate,
  { windowMs = DUPLICATE_WINDOW_MS, now = Date.now() } = {}
) {
  if (!Array.isArray(records)) return null;
  const wanted = submissionIdentity(candidate);
  if (!wanted.name) return null;

  for (const record of records) {
    const current = submissionIdentity(record);
    if (current.name !== wanted.name) continue;

    if (wanted.email) {
      if (current.email === wanted.email) return record;
      continue;
    }
    if (current.email) continue;

    const received = Date.parse((record && record.receivedAt) || "");
    if (!Number.isFinite(received)) continue;
    if (Math.abs(now - received) <= windowMs) return record;
  }
  return null;
}

const COMPARED_FIELDS = [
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

/** True se la conferma esistente ha lo stesso contenuto di quella nuova. */
export function sameSubmissionContent(existing, candidate) {
  return COMPARED_FIELDS.every(
    (field) => String((existing && existing[field]) ?? "") === String((candidate && candidate[field]) ?? "")
  );
}

export function hasStableId(record) {
  return Boolean(record && typeof record.id === "string" && record.id.trim());
}

export function withRecordId(record) {
  if (hasStableId(record)) {
    return record.id === record.id.trim() ? record : { ...record, id: record.id.trim() };
  }
  return { id: randomUUID(), ...record };
}

/**
 * Assegna un id stabile alle conferme che non ne hanno uno (archivi precedenti).
 * Gli id già presenti restano invariati.
 */
export function ensureRecordIds(records) {
  if (!Array.isArray(records)) {
    throw new Error("Archivio RSVP non valido.");
  }
  let changed = false;
  const next = records.map((record) => {
    if (hasStableId(record)) {
      const trimmed = record.id.trim();
      if (trimmed === record.id) return record;
      changed = true;
      return { ...record, id: trimmed };
    }
    changed = true;
    return withRecordId(record);
  });
  return { records: next, changed };
}

/**
 * Sostituisce i dati della conferma con l'id indicato.
 * L'id e la data di ricezione originali restano quelli della conferma esistente.
 * @returns {{ok:true, records:object[], record:object, changed:boolean} |
 *   {ok:false, reason:string, records:object[], changed:boolean}}
 */
export function updateRecordById(records, id, next) {
  const wanted = typeof id === "string" ? id.trim() : "";
  if (!wanted) {
    return { ok: false, reason: "invalid", records, changed: false };
  }
  const { records: withIds, changed } = ensureRecordIds(records);
  const index = withIds.findIndex((record) => record.id === wanted);
  if (index === -1) {
    return { ok: false, reason: "not_found", records: withIds, changed };
  }
  const current = withIds[index];
  const updated = {
    ...next,
    id: current.id,
    receivedAt: current.receivedAt || next.receivedAt
  };
  const copy = withIds.slice();
  copy[index] = updated;
  return { ok: true, records: copy, record: updated, changed: true };
}

/**
 * Rimuove la conferma con l'id indicato. Restituisce notFound se l'id non c'è.
 */
export function removeRecordById(records, id) {
  const wanted = typeof id === "string" ? id.trim() : "";
  if (!wanted) {
    return { ok: false, reason: "invalid", records };
  }
  const { records: withIds, changed } = ensureRecordIds(records);
  const next = withIds.filter((record) => record.id !== wanted);
  if (next.length === withIds.length) {
    return { ok: false, reason: "not_found", records: withIds, changed };
  }
  return { ok: true, records: next, changed: true };
}
