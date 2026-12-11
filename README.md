# Matrimonio Benedetta & Maximiliano · 31 maggio 2027

Lunedì 31 maggio 2027 alle 11:00 (Europe/Rome), Matera. Cerimonia alla Chiesa di San Pietro Caveoso, ricevimento a Villa Schiuma - Sala Ricevimenti.

Struttura del Progetto

```text
matrimonio-benedetta-maximiliano/
├── index.html               # Pagina principale
├── css/
│   ├── style.css            # Struttura e componenti (responsive mobile e desktop)
│   └── watercolor.css       # Tema acquerello: palette, cielo, carta, bordi morbidi
├── js/
│   ├── main.js              # Countdown, mappe, tab trasporti, avvio moduli
│   ├── rsvp.js              # Modulo RSVP (riepilogo e invio)
│   ├── events-config.js     # Evento unico per la sezione calendario
│   ├── ics.js               # Generazione del file ICS (RFC 5545) nel browser
│   └── calendar.js          # Sezione "Aggiungi al calendario"
├── vercel/                  # Funzioni serverless RSVP (radice del progetto Vercel)
│   ├── api/                 # POST /api/rsvp e GET /api/rsvp-export
│   ├── lib/                 # Validazione, Excel, storage, email
│   └── tests/               # Test unitari di validazione e xlsx
├── tests/
│   ├── validate-html.py     # ID unici e integrità del markup
│   ├── validate-ics.js      # Genera gli ICS e li controlla
│   └── validate_ics.py      # Validazione con il pacchetto Python icalendar
├── assets/
│   └── img/
│       ├── logo-bm.webp/png # Acquerello della chiesa (sfondo trasparente, versioni leggere)
│       ├── favicon.ico, favicon-32.png, apple-touch-icon.png
│       ├── og-cover.jpg     # Anteprima WhatsApp/social (1200x630)
│       └── README.txt       # Istruzioni per aggiungere foto personali delle location
├── tools/
│   └── make-logo.py         # Genera logo, favicon e anteprima social dall'acquerello
├── .nojekyll                # Disattiva Jekyll su GitHub Pages per un deploy pulito
├── .gitignore
└── README.md
```

## Test

```bash
python3 -m pip install -r tests/requirements.txt
python3 tests/validate-html.py
node tests/validate-ics.js
cd vercel && npm ci && npm test
```


## Dove cambiare le cose

- **Endpoint RSVP**: `CONFIG.rsvpEndpoint` in `js/main.js` (oggi `https://matrimonio-bm-rsvp.vercel.app/api/rsvp`).
- **Data e ora**: `CONFIG.weddingDateISO` in `js/main.js` (countdown) e `js/events-config.js` (calendario).
- **Segnaposto**: cercare `Da completare` in `index.html` (testi evidenziati in giallo).
- **Logo**: `python3 tools/make-logo.py acquerello.jpg` (richiede Pillow e numpy).
