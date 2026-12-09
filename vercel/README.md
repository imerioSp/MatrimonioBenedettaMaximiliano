# API RSVP (Vercel) — Matrimonio di Benedetta & Maximiliano

Funzioni serverless per salvare le conferme del modulo in un file Excel privato e inviare un avviso via email. Questa cartella è la radice del progetto Vercel `matrimonio-bm-rsvp`: il sito statico resta su GitHub Pages e non va deployato da qui.

## Endpoint

- `POST /api/rsvp` — riceve la conferma (CORS solo da `https://imeriosp.github.io`; preflight `OPTIONS` con 204 per l'origine ammessa, 403 per le altre)
- `GET /api/rsvp-export` — scarica il file Excel `rsvp-matrimonio-benedetta-maximiliano.xlsx` (query `token` oppure `Authorization: Bearer`)
- `GET /admin` — pagina riservata per consultare ed eliminare le conferme (il codice sta in sessionStorage)
- `GET /api/rsvp-admin` e `DELETE /api/rsvp-admin?id=...` — elenco ed eliminazione, con Bearer token; solo dalla stessa origine del progetto

## Archiviazione (Vercel Blob)

I dati sono salvati in uno store Blob privato collegato a `matrimonio-bm-rsvp`, separato da quello di `matrimonio-rsvp`. In più, tutti i file usano il prefisso `matrimonio-bm/`:

- `matrimonio-bm/rsvp/submissions.json`
- `matrimonio-bm/rsvp/rsvp-matrimonio-benedetta-maximiliano.xlsx`

## Variabili d'ambiente

Elenco anche in `.env.example` (senza valori).

| Variabile | A cosa serve |
|---|---|
| `RESEND_API_KEY` | Chiave API di Resend per inviare la mail di notifica |
| `RESEND_FROM` | Mittente della mail. Se vuoto: `Matrimonio Benedetta & Maximiliano <onboarding@resend.dev>` |
| `NOTIFY_EMAIL` | Destinatario della mail di notifica (per ora previsto `imerio91@gmail.com`) |
| `BLOB_READ_WRITE_TOKEN` | Token dello store Blob privato e separato di `matrimonio-bm-rsvp` |
| `EXPORT_TOKEN` | Token per `GET /api/rsvp-export` e per la pagina `/admin` |
| `PUBLIC_BASE_URL` | URL pubblico del progetto, usato nel link di download della mail e nel controllo same-origin dell'admin |

`ALLOWED_ORIGIN` non è più letta: l'origine CORS ammessa è fissata nel codice.

## Test in locale

```bash
cd vercel
npm ci
npm test
```

La CI di GitHub Actions (`.github/workflows/validate.yml`, job "Test API RSVP") esegue gli stessi comandi.

Il deploy su Vercel e le chiavi si fanno solo dopo l'ok esplicito del proprietario del progetto.
