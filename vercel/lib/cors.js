import { ALLOWED_ORIGIN } from "./constants.js";

/**
 * CORS per il modulo RSVP su GitHub Pages.
 * È ammessa solo l'origine https://imeriosp.github.io, fissata nel codice.
 */
export function allowedOrigin() {
  return ALLOWED_ORIGIN;
}

export function applyCors(req, res) {
  const origin = allowedOrigin();
  const requestOrigin = req.headers.origin;
  // Vary sempre: la risposta dipende dall'header Origin e non va messa in cache
  // per un'origine diversa.
  res.setHeader("Vary", "Origin");
  if (requestOrigin === origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");
}

export function isAllowedOrigin(req) {
  const requestOrigin = req.headers.origin;
  if (!requestOrigin) return true;
  return requestOrigin === allowedOrigin();
}
