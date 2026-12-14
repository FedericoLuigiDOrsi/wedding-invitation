# NARRATIVA DI SCROLL: il viaggio dei fiori (bozza v0.1, 16/10/2026)

Metodo: skill `scroll-world-storytelling` (MengTo, MIT), modalità 3 "HTML / SVG / tipografia", adattata a un invito. Qui NON si dimostra una tesi: si accompagna un ospite dal sigillo alla risposta.

## Contratto
**Obiettivo:** una pagina unica, un viaggio di 7 momenti. Chi apre il link capisce chi si sposa, quando, dove, cosa fare, e risponde. Un solo gesto finale: confermare la presenza.
**Regole della casa:** scroll nativo e reversibile, mai bloccare la rotella; un solo mondo, una sola grammatica di movimento; il movimento porta le transizioni, il testo dà il significato; un solo pulsante principale (il flottante); tutto leggibile senza JavaScript e con "riduci movimento"; niente dati inventati.
**Bar:** dopo un solo passaggio l'ospite sa raccontare l'arco; funziona avanti, indietro, piano e con uno scatto veloce del dito; nessun salto visibile.

## Style bible
- **Mood:** romantico, artigianale, luminoso.
- **Metafora del mondo:** *il sentiero del giardino*. Un unico filo sottile salvia parte dal sigillo e attraversa tutta la pagina; a ogni tappa lungo il filo i fiori sbocciano, e alla fine si arriva al mazzo della risposta.
- **Palette:** carta `#FBF8F3` dominante; accento terracotta `#E5841C` (testi: `#CF7516`/`#A75F13`); salvia `#9C9C74`/`#868B77`; pesca `#F4DCB4`; rosa antico `#A05E61` solo per nastro.
- **Tipografia:** nomi in maiuscolo svasato (Marcellus, provvisorio), corsivo calligrafico per titoli e secondi nomi (Pinyon Script, provvisorio), dettagli in maiuscoletto spaziato (Josefin Sans, provvisorio).
- **Materiale:** carta e acquerello con penna fine.
- **Grammatica di movimento:** *rivelazione a stadi*: i pezzi entrano dai margini, ondeggiano appena, si fermano. Parallasse laterale lenta (i fiori scorrono a circa 0,85 della velocità del testo). Mai zoom cinematici.
- **Ritmo:** lento e ampio alla mappa e alla risposta; veloce tra le tappe di passaggio.
- **Esclusioni:** bordeaux/rosso/blu; animazioni che coprono testo o pulsanti; effetti "da studio creativo" (zoom, wipe, preloader).

## Il filo (la regola che tiene insieme il viaggio)
Un solo tracciato SVG a tratto sottile salvia, alto quanto la pagina, che serpeggia nelle **corsie laterali** (mai sopra i testi, attraversa il centro solo negli spazi tra una tappa e l'altra). Si disegna con lo scroll (stroke-dashoffset, un solo valore normalizzato 0-1). Ad ogni tappa porta un "bocciolo": quando il filo arriva lì, i pezzi della libreria di quel capitolo compaiono (opacità + scala, mai posizione) e restano. Alla mappa il filo diventa il sentiero vero; al modulo si apre nel mazzo finale.

## Mappa dei momenti (beat ledger)
| id | scena nel mondo | eyebrow | titolo | corpo / contenuto | fiori (pezzi libreria) | movimento | peso scroll | CTA flottante |
|---|---|---|---|---|---|---|---|---|
| **sigillo** | nastro, sigillo S S, peonie d'angolo | Ci sposiamo | Arturo & Kira | "nome secondo cognome", "cognome", "22 · 05 · 38" | peonie HD x3, nastro, coda, farfalla, petali, rami laterali | le peonie respirano, i rami ondeggiano, i petali cadono; il filo parte dal sigillo | 1,0 | Conferma presenza |
| **attesa** | countdown | Il per sempre inizia tra… | giorni · ore · minuti · secondi | solo numeri | ramoscelli ornamento-04/05, fiorellini dettaglio-05/06 | il filo scende, due ramoscelli sbocciano ai lati | 0,8 | Conferma presenza |
| **giorno** | la data | Sabato | 22 maggio 2027 | "Alle 11:00 · ora italiana" | cifre pesca giganti, bocciolo dettaglio-04, 2 petali | cifre scorrono lente, bocciolo si apre | 0,9 | Conferma presenza |
| **sentiero** | la mappa illustrata | Dove ci incontriamo | Chiesa di Santa Lucia al Colle 11:00, Villa Le Ginestre 13:30 | indirizzi, pulsanti Mappe | illustrazioni chiesa e villa, ulivi, cipressi, cespugli fioriti, ramoscelli | il sentiero si disegna, i luoghi compaiono e restano (scena sticky) | **3,0** | Apri in Mappe |
| **giornata** | la timeline | La nostra giornata | 13:30 · 14:30 · 16:00 (etichette OPEN) | tappe del programma | icone a penna (flûte, torta, anelli: DA GENERARE), ramoscelli ornamento-04 | ogni tappa si disegna sul filo verticale | 1,6 | Conferma presenza |
| **risposta** | il mazzo | Ci sarete? | modulo completo | scadenza OPEN | grappolo due peonie fiore-05, peonie d'angolo, divisore ornamento-01 | il mazzo sboccia attorno al titolo; il modulo resta statico e chiaro | 1,4 | Conferma presenza |
| **chiusura** | il sigillo che ritorna | Vi aspettiamo | Arturo e Kira | calendario, album, saluto | sigillo piccolo, ghirlanda ornamento-07, ultimi petali | il filo si chiude nella ghirlanda, ultima pioggia di petali | 1,0 | Aggiungi al calendario |

Pacing: pausa lunga su **sentiero** e **risposta**; passaggio rapido su **attesa** e **giorno**.

## Contratto tecnico (in `src/story.js`)
Contenuto separato dal motore. Ogni capitolo: `{ id, eyebrow, title, body, flora: [{src, lane, y, w, rot, appearAt, motion}], scroll, cta }`. Un solo conduttore di scroll (valore normalizzato) che scrive variabili CSS; solo transform/opacity/stroke-offset; lavoro che si ferma quando la pagina è ferma; asset del capitolo corrente e del successivo caricati pigramente; il resto fuori schermo non anima.
**Budget:** prima schermata ≤ 700 KB totali (oggi 424 KB); fiori dei capitoli successivi in caricamento pigro, totale pagina ≤ circa 2,5 MB; massimo 16 livelli animati contemporaneamente.

## Accessibilità e riserva
Ordine semantico = ordine visivo; un unico CTA reale; focus visibile; con `prefers-reduced-motion` ordinario flusso di documento, fiori fermi, filo già disegnato; se JavaScript non parte, la pagina è completa e leggibile.

## Cose ancora aperte (non bloccano)
Icone del programma (da generare, linea sottile salvia) · etichette delle tre tappe · scadenza RSVP · font veri · sigillo rigenerato · fiori della libreria da rifare con sagoma opaca · intro video (parcheggiato).

## Stato (16/10/2026)
Attivo di default nel sito: filo nelle corsie laterali che si disegna con lo scroll, flora per capitolo con assemblaggio a scatti (5 passi, dal bordo più vicino, reversibile), icone del programma con tendina, caricamento pigro a pagina pronta. Codice: `src/journey.js`, `src/journey-scene.js`, `src/styles/journey.css`. Test: `INV-LIB-001` (presenza, nessuno scroll orizzontale, nessuna sovrapposizione con titoli/orari/pulsanti/campi a 320, 390, 412 px). Il capitolo "sentiero" (mappa) resta della scena a scorrimento dedicata.
Da fare: fogliame/alberi rigenerati, icone assegnate alle tappe vere, ghirlanda del footer dopo la rimozione delle note provvisorie, prova su iPhone vero da WhatsApp.
