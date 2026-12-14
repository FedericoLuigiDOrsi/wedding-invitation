// webapp/config/wedding.config.ts
export const weddingConfig = {
  sposo: "Arturo Bellini",
  sposa: "Kira Moreau",
  iniziali: "A & K",

  dataMatrimonio: "2027-05-22T11:30:00",
  scadenzaRSVP: "2027-03-22",

  cerimonia: {
    nome: "Chiesa di Santa Lucia al Colle",
    indirizzo: "Via dei Glicini 12, Valleverde",
    ora: "11:30",
    mapsUrl: "https://maps.google.com/?q=Chiesa+della+Cerimonia+Citta+A",
  },
  ricevimento: {
    nome: "Villa Le Ginestre",
    indirizzo: "Citta+B",
    ora: "13:30",
    mapsUrl: "https://maps.google.com/?q=Villa+del+Ricevimento+Citta+B",
  },

  palette: {
    primary: "#EE9070",
    secondary: "#D4788A",
    accent: "#8B9E6A",
    background: "#FDFAF5",
    text: "#2a1f1a",
  },

  sezioni: {
    countdown: true,
    programma: true,
    location: true,
    rsvp: false, // spento: gli ospiti arrivano ora dal link personale /invito/[token]
    album: true,
  },

  testi: {
    titoloPagina: "Arturo & Kira — 22 Maggio 2027",
    messaggioIntro: "Con gioia vi invitiamo a celebrare con noi",
    footerAnno: "2027",
  },
}
