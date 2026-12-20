import { Resend } from "resend";
import { COUPLE_NAMES } from "./constants.js";

export function publicBaseUrl() {
  const configured = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "";
}

export function exportDownloadUrl() {
  const base = publicBaseUrl();
  const token = process.env.EXPORT_TOKEN || "";
  if (!base || !token) return "";
  return `${base}/api/rsvp-export?token=${encodeURIComponent(token)}`;
}

export function adminDashboardUrl() {
  const base = publicBaseUrl();
  if (!base) return "";
  return `${base}/admin`;
}

export async function sendNotification({ record, downloadUrl }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  const from = process.env.RESEND_FROM || `Matrimonio ${COUPLE_NAMES} <onboarding@resend.dev>`;
  if (!apiKey || !to) {
    throw new Error("Configurazione email incompleta.");
  }

  const { subject, text, html } = buildNotificationContent({ record, downloadUrl });

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, to, subject, text, html });
  if (error) {
    throw new Error(error.message || "Invio email non riuscito.");
  }
}

/**
 * Oggetto e testo della mail di notifica, riferiti a Benedetta & Maximiliano.
 * Il destinatario è NOTIFY_EMAIL (env), non è scritto nel codice.
 */
export function buildNotificationContent({ record, downloadUrl }) {
  const name = record.guestName;
  const dashboardUrl = adminDashboardUrl();
  const subject = `Nuova conferma RSVP ${COUPLE_NAMES}: ${name}`;
  const text = [
    "Ciao,",
    "",
    `${name} ha compilato il modulo RSVP del matrimonio di ${COUPLE_NAMES}.`,
    `Presenza: ${record.attendance}`,
    "",
    "Puoi scaricare il file Excel con tutte le conferme da questo link protetto:",
    downloadUrl,
    ...(dashboardUrl
      ? [
          "",
          "Per visualizzare o modificare le risposte ricevute nel file Excel, vai alla dashboard:",
          dashboardUrl,
          "(serve il codice di accesso)"
        ]
      : []),
    "",
    "Conserva questo messaggio: il link contiene un codice di accesso personale."
  ].join("\n");

  const html = `
    <p>Ciao,</p>
    <p><strong>${escapeHtml(name)}</strong> ha compilato il modulo RSVP del matrimonio di ${escapeHtml(COUPLE_NAMES)}.</p>
    <p>Presenza: ${escapeHtml(record.attendance)}</p>
    <p><a href="${escapeHtml(downloadUrl)}">Scarica il file Excel con tutte le conferme</a></p>
    ${
      dashboardUrl
        ? `<p><a href="${escapeHtml(dashboardUrl)}">Vai alla dashboard</a> per visualizzare o modificare le risposte ricevute nel file Excel (serve il codice di accesso).</p>`
        : ""
    }
    <p>Conserva questo messaggio: il link contiene un codice di accesso personale.</p>
  `.trim();

  return { subject, text, html };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
