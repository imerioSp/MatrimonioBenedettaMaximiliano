import { ALLOWED_ORIGINS } from "./constants.js";

/**
 * CORS per il modulo RSVP su GitHub Pages.
 * Sono ammesse solo le origini elencate in ALLOWED_ORIGINS.
 */
export function allowedOrigin(req) {
  const requestOrigin = req.headers.origin;
  if (requestOrigin && ALLOWED_ORIGINS.includes(requestOrigin)) {
    return requestOrigin;
  }
  return ALLOWED_ORIGINS[0];
}

export function applyCors(req, res) {
  const origin = allowedOrigin(req);
  const requestOrigin = req.headers.origin;
  // Vary sempre: la risposta dipende dall'header Origin e non va messa in cache
  // per un'origine diversa.
  res.setHeader("Vary", "Origin");
  if (ALLOWED_ORIGINS.includes(requestOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");
}

export function isAllowedOrigin(req) {
  const requestOrigin = req.headers.origin;
  if (!requestOrigin) return true;
  return ALLOWED_ORIGINS.includes(requestOrigin);
}
