// Unico punto di configurazione della destinazione RSVP.
// OPEN: impostare VITE_RSVP_ENDPOINT solo con un endpoint pubblico, senza segreti.
// Risposta richiesta: HTTP 2xx e JSON { "ok": true }. Il mock non conserva dati.
export const RSVP_ENDPOINT = import.meta.env.VITE_RSVP_ENDPOINT || 'mock:local';

// F53: titolo e descrizione del calendario sono testi in tre lingue: src/copy.js (ics.title, ics.description).
export const EVENT = Object.freeze({
  // 11:00 Europe/Rome il 22 maggio: ora legale (UTC+02:00).
  start: '2027-05-22T09:00:00Z',
  end: '2027-05-22T10:00:00Z', // OPEN: durata provvisoria di un’ora, dichiarata nella pagina.
  location: 'Chiesa di Santa Lucia al Colle, Valleverde',
});
