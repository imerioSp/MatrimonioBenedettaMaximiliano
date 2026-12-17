/**
 * Dati dell'evento per la sezione calendario.
 * Timezone: Europe/Rome
 *
 * Inizio: ore 11:00, cerimonia. Fine: ore 23:30, quando termina la musica.
 * Il ricevimento inizia alle 13:30: è citato nella descrizione.
 */
var WEDDING_EVENTS = [
  {
    id: "matrimonio",
    uid: "matrimonio-2027-05-31@imeriosp.github.io",
    title: "Matrimonio di Benedetta e Maximiliano",
    start: "2027-05-31T11:00:00",
    end: "2027-05-31T23:30:00",
    timezone: "Europe/Rome",
    location: "Chiesa di San Pietro Caveoso, Piazza San Pietro Caveoso, 1, 75100 Matera",
    description: [
      "Cerimonia nuziale di Benedetta e Maximiliano, lunedì 31 maggio 2027 alle 11:00.",
      "Chiesa di San Pietro Caveoso, Piazza San Pietro Caveoso, 1, 75100 Matera.",
      "Ricevimento a Villa Schiuma - Sala Ricevimenti, Contrada Rondinelle, 75100 Matera, alle 13:30.",
      "La musica termina alle 23:30."
    ].join("\n")
  }
];
