# SPEC — Invito A & K (v0.1 bozza)

## Dati evento (fonte: cartaceo)
- Sposi: **Arturo Bellini** & **Kira Moreau** — monogramma S S
- **Sabato 22 maggio 2027**, fuso `Europe/Rome`
- Cerimonia: **11:00**, Chiesa di Santa Lucia al Colle, Valleverde
- Ricevimento: **13:30**, Villa Le Ginestre, Via dei Glicini 12, Valleverde
- Frase countdown (bozza): «Il per sempre inizia tra…»
- Programma: 11:00 cerimonia · 13:30 ricevimento · 14:30 pranzo · 20:00 taglio della torta (aggiornato dall’autore il 05/12).

## Ambito v1 (wedge)
Intro busta → lettera → countdown → data → luoghi → programma → conferma presenza → aggiungi al calendario.
**Fuori da v1** (v2, solo dopo la messa in produzione di v1): menu "palmare" (Info, Mappe, Alloggi solo per chi viene da fuori città), album foto condiviso, link personali per nucleo.

## Requisiti

### Intro
- **INV-INTRO-001** Il sito SHALL mostrare una busta chiusa con il sigillo S S e un invito chiaro a toccare ("Tocca per aprire").
- **INV-INTRO-002** Al tocco del sigillo la busta SHALL aprirsi e la lettera SHALL occupare lo schermo mostrando nomi e data (sequenza in MOT-ENV-01).
- **INV-INTRO-003** Un controllo "Salta ai dettagli" SHALL essere sempre visibile durante l'intro e portare al contenuto in ≤ 100 ms, con overlay non più intercettante.
- **INV-INTRO-004** Se lo script o un asset dell'intro fallisce, il contenuto SHALL diventare disponibile entro 1,5 s da DOMContentLoaded.
- **INV-INTRO-005** Con `prefers-reduced-motion: reduce` la busta SHALL comparire già aperta (o con rivelazione in sola opacità ≤ 150 ms), senza perdere alcun contenuto.

### Contenuto
- **INV-HEAD-001** Dopo l'intro, scorrendo, il sigillo SHALL comparire in alto a sinistra come logo.
- **INV-CNT-001** Il countdown SHALL mostrare giorni, ore, minuti, secondi fino al 22/05/2027 11:00 Europe/Rome.
- **INV-CNT-002** Dopo la scadenza SHALL mostrare uno stato finale (non valori negativi).
- **INV-DATE-001** La data SHALL essere in evidenza: calendario di maggio 2027 con il 22 cerchiato a mano (F23, al posto di 22 · 05 · 38 per scelta dell’autore del 30/10) e "22 maggio 2027" con l'orario.
- **INV-LOC-001** Cerimonia e ricevimento SHALL avere nome, indirizzo, orario e un pulsante "Apri in Mappe" (link universale Apple Maps e Google Maps).
- **INV-PROG-001** La giornata SHALL essere una timeline con gli orari confermati.
- **INV-CAL-001** Un pulsante "Aggiungi al calendario" SHALL scaricare un `.ics` (UTC) e offrire il link Google Calendar.

- **INV-CAL-002** La pagina SHALL omettere la nota provvisoria sulla durata della cerimonia. Questa rimozione non modifica gli orari dell’evento calendario.

### RSVP
- **INV-RSVP-001** Il modulo SHALL avere: nome, partecipazione sì/no, numero di persone, allergie/intolleranze, bambini, note; scadenza visibile (OPEN: data). Il pulsante Invia/Aggiorna SHALL seguire tutti i campi nel DOM e nell’ordine visivo, compresi i dettagli espansi, e restare raggiungibile da tastiera.
- **INV-RSVP-002** Validazione con messaggi chiari; stati: iniziale, non valido, invio, successo, errore di rete, riprova.
- **INV-RSVP-003** L'invio SHALL essere protetto da doppio clic e non esporre credenziali nel client.
- **INV-RSVP-004** Destinazione dati: OPEN (proposta: Google Apps Script → Google Sheets).

- **INV-RSVP-006** Con link personale riconosciuto e senza risposta precedente, la scelta tramite tocco SHALL poter inviare direttamente la presenza (F37). Dettagli modificati, uso da tastiera, riprova e risposta precedente SHALL conservare i comportamenti esistenti, con Invia/Aggiorna in fondo quando richiesto e senza introdurre un secondo invio.
- **INV-RSVP-008** Su `/aperto` il modulo SHALL chiedere per ogni partecipante nome, cognome, bambino sì/no e allergie (1–8 righe), più ospiti di chi e telefono se si partecipa; SHALL ignorare `?i=`, disattivare l'invio con un tocco e inviare `aperto: true`. Con «no» restano nome e messaggio.
- **INV-RSVP-009** Con l’endpoint vero (build di produzione), senza codice e fuori da `/aperto`, il sito SHALL mostrare `nocode.text` al posto del modulo; un codice valido nel formato mantiene il modulo personale.

### Condivisione e qualità
- **INV-OG-001** L'HTML statico SHALL contenere `og:title`, `og:description`, `og:image` (~1200×630), `og:url` per l'anteprima su WhatsApp.
- **INV-A11Y-001** Etichette dei campi, focus visibile, bersagli tocco ≥ 44 px, contrasto adeguato per i testi informativi.
- **INV-PERF-001** Budget iniziale (da tarare sul primo vertical slice): script ≤ ~150 KB, immagini ≤ ~500 KB sopra la piega, Lighthouse mobile performance ≥ 0,90 e accessibilità ≥ 0,95.
- **INV-DEPLOY-001** Il sito SHALL essere pubblicato su hosting statico gratuito (Cloudflare Pages) con HTTPS.

## Aperti (non bloccano la fase 1)
Font reali · file sorgente peonie/sigillo · orari e nomi del programma · scadenza RSVP · destinazione RSVP · album foto · nome del progetto/dominio · testi (frase countdown, saluti) · mappa illustrata.

## Cornice desktop (U05, piano approvato il 29/11/2026)
- **INV-DESK-001** Con `(min-width: 700px) and (pointer: fine)` la pagina esterna SHALL mostrare uno sfondo chiaro e un iframe same-origin dello stesso sito, largo circa 410 px, alto `min(860px, 100dvh - 64px)`, centrato, arrotondato e con ombra morbida. Tutti i valori SHALL provenire da tokens.css.
- **INV-DESK-002** La pagina esterna non SHALL montare l'invito, avviare countdown o animazioni dell'invito, né richiedere i suoi asset. Nell'iframe SHALL esistere una sola istanza dell'invito e nessun iframe ricorsivo. Tutti i parametri URL SHALL essere inoltrati senza perdita, inclusi `i`, `intro` e `prova`.
- **INV-DESK-003** L'iframe SHALL avere un title descrittivo e accesso da tastiera. La rotella sullo sfondo SHALL scorrere la finestra dell'invito con scroll nativo, rispettando limiti e finestra attiva; menu, dialoghi e ritorno del focus SHALL restare utilizzabili. Cambiando larghezza non si SHALL perdere ciò che è scritto nel modulo.
- **INV-DESK-004** Lo sfondo SHALL usare una derivazione leggera già sfocata delle peonie esistenti, senza `filter: blur` dal vivo, con deriva di 30–40 s solo transform e curva sine; con riduci-movimento SHALL restare fermo. Su telefono e puntatore coarse il percorso SHALL restare invariato e nessun asset o modulo della cornice desktop SHALL essere richiesto.
- **INV-DESK-005** Dentro la cornice SHALL funzionare download .ics, link Google Calendar, link Mappe e flussi RSVP esistenti, provati con rete simulata. I metadati per l'anteprima WhatsApp SHALL restare nell'HTML della pagina principale.

## Lingue (F53, scelte dell’autore del 07/12/2026)
- **INV-LANG-001** L'invito SHALL essere disponibile in italiano, inglese e spagnolo in una sola pagina. Un selettore IT · EN · ES SHALL stare nella prima schermata (colonna sotto il tasto del menu) e in fondo al menu a indice; un tocco SHALL cambiare senza ricaricare tutti i testi visibili (modulo, errori, scheda «Avete già risposto», menu, calendario e file .ics compresi), le etichette per gli screen reader, `<html lang>` e il titolo della scheda. I testi SHALL stare in `src/copy.js` (EN e ES in file propri); il markup SHALL tenere l'italiano come ripiego senza JavaScript. L'anteprima WhatsApp resta in italiano.
- **INV-LANG-002** La lingua scelta a mano SHALL essere ricordata sul dispositivo e SHALL vincere su ogni altra indicazione.
- **INV-LANG-003** Senza scelta a mano la lingua SHALL essere: quella della famiglia (campo «Lingua» di Nuclei in Airtable, via `/api/nucleo`) per il link personale, altrimenti quella del telefono se è inglese o spagnolo, altrimenti l'italiano. Finché una lingua diversa dall'italiano non è applicata la pagina non SHALL mostrare l'italiano (nascosta al massimo 1,3 s).

## Decisioni di navigazione (16/10/2026)
- **INV-NAV-001** Un solo pulsante flottante in basso, sempre raggiungibile: «Conferma presenza», che nel calendario diventa «Aggiungi al calendario». Sulla mappa non c'è nessun pulsante flottante: bastano i segnaposto, e «Apri in Mappe» con il suo foglio è tolto (F51 scheda 1, scelta del 01/12/2026: i link Google e Apple restano nelle finestre dei segnaposto, INV-LOC-001). Si ritira anche dove la pagina ha già i suoi pulsanti (luoghi, modulo RSVP, calendario), così non copre i campi e non duplica l'invio. A schermo stretto, se al centro toccherebbe la musica, si sposta a sinistra con la stessa etichetta (A3). Nella prima schermata il hero riempie lo schermo (`min-height: 100lvh`), con «Scorri giù» sotto pulsante e musica: il titolo del countdown parte sotto il fold e non resta mai tagliato sotto il pulsante (F24, F51 scheda 1 scelta A).
- **INV-NAV-002** Pulsante menu a cerchio in alto a destra con tre trattini, chiaro come la musica; il cerchio cambia tono per restare visibile, sempre dentro la palette. Il menu è un indice dell'invito (F51 scheda 2, scelta 2 del 01/12/2026): Quando (22 maggio 2027), Dove (Chiesa e ricevimento), La giornata (dalle 11:00), Salva la data (nel calendario) e in fondo l'azione piena «Conferma presenza» (entro il 22 marzo); ogni voce salta alla sua sezione. A menu aperto il tasto diventa × («Chiudi il menu»). Dietro menu e finestre dei luoghi la pagina sta ferma (A1); «indietro» del telefono chiude menu e finestre invece di lasciare l'invito (B1); Esc chiude anche nella cornice desktop (D1). Il "palmare" resta v2. Il cerchio non sta mai sopra i campi e i pulsanti del modulo RSVP: si ritira finché uno di loro tocca la sua fascia e torna appena la lasci, sempre raggiungibile da tastiera (F24).
- **INV-MAP-001** La mappa predefinita SHALL mostrare S1b in scheda con otto pezzi dal sorgente 1000 × 2100 px, illustrazione all’88% e due pin. Scorre nel flusso normale, con entrate una sola volta. Senza JavaScript o con riduci movimento la scena è statica e completa. I link ai luoghi restano accessibili e le alternative F33 restano nel tester.
- **INV-LIB-001** Gli elementi decorativi (fiori, rami, alberi, petali, ornamenti) sono file singoli trasparenti in `public/library/`, ciascuno animabile in modo indipendente.
