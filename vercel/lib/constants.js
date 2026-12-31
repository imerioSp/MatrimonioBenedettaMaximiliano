// Origini consentite per CORS (sito su GitHub Pages). Fisse nel codice:
// nessuna env var può aggiungere altre origini o wildcard.
export const ALLOWED_ORIGINS = [
  "https://imeriosp.github.io",
  "https://maxebetty.site",
  "https://www.maxebetty.site",
  "https://maxebenny.site",
  "https://www.maxebenny.site"
];

// Nomi degli sposi usati nei testi del backend (mail, metadati Excel).
export const COUPLE_NAMES = "Benedetta & Maximiliano";

// Nome del file Excel scaricato (export e pagina admin).
export const EXPORT_FILENAME = "rsvp-matrimonio-benedetta-maximiliano.xlsx";

// Prefisso dedicato nello store Vercel Blob: separa i dati di questo matrimonio
// da quelli di matrimonio-rsvp anche se, per errore, venisse collegato lo stesso store.
export const BLOB_PREFIX = "matrimonio-bm/";

export const ATTENDANCE_VALUES = ["Sì, ci sarò", "No, purtroppo non potrò"];

export const DIETARY_VALUES = [
  "Menu classico (nessuna esigenza particolare)",
  "Vegetariano",
  "Vegano",
  "Senza glutine (celiachia)",
  "No pesce",
  "Specifica nelle note nel caso siate più persone con menù differenti (es. 1 vegetariano, 1 normale)"
];

// Auto: domanda facoltativa del modulo RSVP.
export const CAR_VALUES = ["Sì, sono automunito", "No, non sono automunito"];

// Navetta dal punto d'incontro (Via Saragat) alla chiesa: domanda
// facoltativa del modulo RSVP. I primi 3 valori sono le opzioni correnti
// del form; i 2 successivi restano per compatibilità con risposte già registrate.
export const NAVETTA_VALUES = [
  "Sì - da Via Saragat",
  "Sì - altra fermata",
  "No",
  "Sì, ho bisogno della navetta",
  "No, non ho bisogno della navetta"
];

export const LIMITS = {
  guestName: 200,
  email: 254,
  allergies: 300,
  notes: 2000,
  childAge: 50,
  maxAdults: 6,
  minAdults: 1,
  maxChildren: 4,
  maxFields: 40,
  maxBodyBytes: 20_000
};

export const HONEYPOT_FIELD = "website";

export const RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  max: 5
};

export const ADMIN_RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  max: 40
};

export const BLOB_JSON_PATH = `${BLOB_PREFIX}rsvp/submissions.json`;
export const BLOB_XLSX_PATH = `${BLOB_PREFIX}rsvp/${EXPORT_FILENAME}`;
