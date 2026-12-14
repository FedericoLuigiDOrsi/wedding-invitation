# Wedding Manager — audit e redesign, revisione 2

29 ottobre 2026 · `utente/Matrimoniooo`, area `admin` · aggiornato alla gestione Inviti presente su `main` al commit `ce78214` (Inviti e sessioni firmate).

## Esito e direzione

L’area admin mantiene la palette avorio e terracotta e la coppia Lora / DM Sans della prima proposta. La revisione elimina ombre decorative, emoji, animazioni continue di stato e molti riquadri colorati. Introduce riepiloghi tipografici, azioni più sobrie e una sola famiglia di icone, Phosphor. I font restano ospitati localmente con licenze OFL.

La nuova gestione Inviti è integrata nel ramo di redesign, nella dashboard, nella ricerca e nella navigazione. Su mobile intestazione e riepiloghi sono compatti per rendere il primo invito accessibile già nella prima schermata. La proposta rimane una bozza da revisionare: `main` e il deploy di produzione non sono stati modificati.

## Skill applicate e criteri

| Skill | Applicazione concreta |
|---|---|
| minimalist-ui | Superfici piatte, raggi contenuti, colori usati per stati e azione principale, riepiloghi senza sette card colorate. |
| design-taste-frontend | Gerarchia editoriale, densità adatta al lavoro, comportamento esplicito dei layout su mobile. |
| redesign-existing-projects | Interventi sullo stack esistente e conservazione delle funzionalità introdotte in Inviti. |
| anti-ai-design | Riduzione di card ripetitive, ombre, accenti concorrenti ed elementi decorativi senza funzione. |
| dumbify | Azioni e stati espliciti: “Prepara invito”, “Senza risposta”, “Ho inviato l’invito”. |

Le indicazioni dei diversi strumenti sono state selezionate in base al prodotto: nessun effetto scenografico, immagine ornamentale, nuova modalità scura o migrazione di framework. Next.js 14, React 18, Tailwind 3, Base UI e Airtable restano la fondazione. L’unica sostituzione di libreria visiva è Lucide → Phosphor.

## Copertura dell’audit

Accesso, panoramica, Inviti, Invitati, Bomboniere, Acquisti, Fornitori/spese, Budget, Attività, ricerca globale, moduli, navigazione desktop/mobile, stati di caricamento, errore e risultato vuoto. Analizzati anche API e helper della nuova gestione Inviti.

È un audit euristico e del codice, con collaudo nel browser locale. Non equivale a una ricerca con utenti, a una certificazione di accessibilità o a un penetration test. I dataset di anteprima sono sintetici e in memoria. Le credenziali Airtable reali non sono disponibili; nessun invito WhatsApp è stato inviato durante i test.

## Risultati della revisione 2

| Priorità | Problema rilevato | Intervento | Stato |
|---|---|---|---|
| P1 | Aprire WhatsApp registrava automaticamente un invito come inviato, anche se il messaggio veniva annullato o il destinatario non veniva scelto. | “Prepara invito” apre un dettaglio con testo e link. L’apertura di WhatsApp prepara la bozza; la registrazione richiede “Ho inviato l’invito”. Nessuna scrittura sulla preparazione. | Corretto |
| P1 | Invio e risposta potevano essere confusi nello stesso insieme di badge. | Colonne distinte Invio / Risposta, con data e mittente dell’invio e stato della risposta. | Corretto |
| P1 | Il nome del mittente poteva mancare al momento della registrazione. | Selezione con etichetta, preferenza salvata e validazione inline prima della scrittura. | Corretto |
| P1 | Un errore nel salvataggio mostrato soltanto tramite toast poteva restare dietro al dialog e non essere annunciato. | Messaggio inline con `role=alert`, dialog aperto e ripristino dello stato visualizzato precedente. Test di errore con backend dimostrativo. | Corretto |
| P1 | Ripetuti tocchi potevano avviare più scritture sullo stesso nucleo. | Blocco per record durante la richiesta, stato occupato e disabilitazione delle azioni nel dettaglio. | Corretto |
| P1 | La nuova sezione mancava dal modello di navigazione e dalla ricerca del redesign precedente. | Integrazione dell’ultima `main`; navigazione condivisa e ricerca dei nuclei con apertura su `inviti?q=…`. | Corretto |
| P2 | Sette riquadri iniziali rendevano la pagina densa e davano uguale importanza a tutti i numeri. | Quattro contatori interattivi; presenze confermate e declinate passano a una riga secondaria. | Corretto |
| P2 | Il nome dell’organizzatore occupava un blocco intero prima dell’elenco. | Selezione compatta e persistente nel dettaglio, dove serve per registrare l’invio. | Corretto |
| P2 | Link personali e token visibili in ogni riga aggiungevano rumore e occupavano spazio. | Copia rapida nell’elenco, link selezionabile nel dettaglio. | Corretto |
| P2 | Azioni secondarie ripetute rendevano le righe meno leggibili. | Un’azione principale per riga più Copia; correzione dello stato nel dettaglio. | Corretto |
| P2 | Testi da 9–10 px nella nuova pagina. | Riepiloghi e controlli leggibili; dettagli secondari separati dalla gerarchia principale. | Corretto |
| P2 | Stile Inviti precedente con salmone chiaro, ombre e controlli diversi dal resto. | Stessi token e componenti della proposta, con terracotta più contrastata e superfici sobrie. | Corretto |
| P2 | Icone ed emoji eterogenee. | Phosphor nell’intera area admin; icone decorative escluse dall’albero accessibile. Dipendenza Lucide rimossa. | Corretto |
| P2 | La dashboard non mostrava il lavoro relativo agli inviti. | Riepilogo di invii, inviti da preparare e risposte mancanti, con accesso alla sezione. | Corretto |
| P2 | RSVP e statistiche degli invitati usavano molti blocchi colorati. | Riepiloghi tipografici, numeri e stati più uniformi; eliminata la pulsazione continua di attesa. | Corretto |
| P2 | Errore iniziale e lista vuota si sovrapponevano nelle altre sezioni. | Stato dedicato per risorsa principale non disponibile in Invitati, Bomboniere, Acquisti, Fornitori, Budget e Attività. | Corretto per la risorsa principale |
| P2 | Un nuovo invio poteva essere registrato senza distinguerlo da quello precedente. | Nel dettaglio di un invito già inviato l’azione è “Registra un nuovo invio”; la correzione è esplicita. | Migliorato |

## Correzioni mantenute dalla prima revisione

| Priorità | Problema | Risultato |
|---|---|---|
| P0 | Qualunque valore del cookie `admin_token` permetteva l’accesso. | Sessione HMAC con scadenza e nonce; verifica nel middleware e accesso non configurato rifiutato. |
| P1 | Errori API potevano interrompere la ricerca globale; una risposta tardiva non aggiornava i risultati. | Risposte validate, stato reattivo, risultati parziali e Riprova. |
| P1 | La ricerca apriva solo la sezione generica. | Risultato già filtrato, anche quando la sezione corrente coincide. |
| P1 | Modali senza gestione completa del focus; popup Select sotto i dialog e classi incompatibili con Tailwind 3. | Dialog Base UI con portale, focus trap, titolo, Escape e ripristino del focus; popup al livello corretto. |
| P1 | Il badge RSVP cambiava confermato → declinato con un clic. | Scelta esplicita della risposta dal menu. |
| P1 | Il budget azzerava le spese con solo `importo` disponibile. | Uso dell’importo normalizzato dall’API nella pagina budget. |
| P2 | Navigazione mobile scorrevole con comandi fuori vista. | Home, Inviti, Invitati, Cerca e Altro sempre presenti. |
| P2 | Colonna stretta su desktop e testi molto piccoli. | Area fino a 1200 px, tipografia più leggibile e campi principali da almeno 44 px. |
| P2 | Focus e label dei moduli incompleti; zoom bloccato. | Etichette associate nei moduli principali, focus visibile, salto al contenuto, zoom consentito e movimento ridotto. |
| P2 | Swipe di eliminazione accessibile anche quando nascosto. | Controllo escluso dal focus e invisibile fino alla rivelazione. |
| P2 | Mancavano recupero errori e pagina 404. | Riprova e ritorno alla panoramica. |
| P2 | Countdown con data duplicata e percentuali arbitrarie di organizzazione. | Data condivisa, giorni di calendario e indicatori basati sui dati operativi. |

Contrasto calcolato su bianco: terracotta `#AD5138` 5,24:1; testo secondario `#78695F` 5,27:1. È una verifica di questi due colori, non una certificazione dell’intera interfaccia.

## Questioni ancora aperte

### P1 — Totali economici da riconciliare

`app/fornitori/page.tsx` esclude le spese collegate a un fornitore, mentre `app/budget/page.tsx`, `components/dashboard/BudgetWidget.tsx` e `app/api/budget/route.ts` adottano aggregazioni diverse. Le categorie e i totali possono divergere.

Va stabilito se una spesa collegata è già inclusa nel preventivo o rappresenta un extra. Servono casi reali di preventivo, acconto, saldo ed extra e una sola funzione di calcolo condivisa. Questa revisione non introduce una regola contabile nuova sui dati esistenti.

### P1 — Ripristino dopo eliminazione

“Annulla” ricrea un record tramite POST con un nuovo ID Airtable. Non garantisce il ripristino dei riferimenti inversi o delle integrazioni che conservano l’ID originale. L’intervento corretto è un’archiviazione ripristinabile sullo stesso record. Rimane distinto dalla rifinitura visiva.

### P1 — Accessi, dati personali e funzionamento PWA

La sessione firmata, già integrata nell’ultima `main` e conservata qui insieme al confronto sicuro della password, elimina il bypass identificato. Il sistema usa ancora una password condivisa. Rimangono da valutare limitazione dei tentativi, account individuali, revoca selettiva e comportamento della cache dopo l’uscita. I link personali vanno trattati come informazioni riservate del nucleo.

### P2 — Limiti della gestione inviti

- “Inviato” significa registrato dall’organizzatore. L’app non riceve una conferma di consegna o lettura da WhatsApp.
- Il nome del mittente è un’attribuzione operativa, non una verifica d’identità.
- Un nuovo invio sostituisce data e mittente precedenti; non esiste un registro storico degli eventi di invio.
- Le risposte dipendono dalla sincronizzazione tra nuclei, invitati e righe RSVP. Il fallback presente nell’API è stato conservato; riconciliare i casi reali di risposta parziale e stati non ancora aggiornati.
- I nuclei senza token sono esclusi dall’elenco dall’API esistente. La loro assenza non significa che siano stati invitati o che non richiedano controllo; un controllo dati dedicato può renderli visibili agli organizzatori.

### P2 — Verifiche sul prodotto reale

Resta da eseguire il collaudo con credenziali e dati Airtable reali, Safari/VoiceOver e PWA installata su dispositivi reali. Gli errori delle risorse secondarie, ad esempio dati di tavoli o spese quando la risorsa principale è già disponibile, richiedono un ulteriore controllo puntuale. Nessuna migrazione del database o upgrade di framework è incluso.

## Verifiche e limiti della consegna

- Lint e TypeScript superati; build di produzione superata con 24 pagine generate.
- Sei test Node passati: validazione delle sessioni, token alterati/scaduti, filtri degli inviti, risposte parziali e codifica dei link personali nei messaggi.
- HTTP locale: accesso non autenticato e cookie falsificati respinti, login valido con cookie HttpOnly/Secure/SameSite Strict, logout con scadenza del cookie.
- Browser locale: controlli su desktop e mobile, preparazione di un invito senza scrittura, scelta del mittente, conferma manuale, stato inviato separato dalla risposta e gestione degli errori sul dataset sintetico.
- Tutte le otto schermate operative verificate a 390 px senza overflow orizzontale della pagina. In Inviti il primo comando di riga è visibile sopra la navigazione mobile; verificata anche la disposizione a colonne su desktop.
- Verificato nel browser lo stato di errore iniziale delle sei risorse principali, oltre al recupero della lista Inviti dopo un errore e alla ricerca globale con apertura del nucleo già filtrato.
- Il flusso WhatsApp è verificato fino alla composizione del link della bozza. Non sono stati inviati messaggi né aperte conversazioni reali.

La build segnala dati Browserslist datati e il runner Node con strip dei tipi segnala il rilevamento automatico del modulo ESM: nessuno dei due impedisce il completamento dei controlli. Il redesign mantiene il formato della sessione firmata già presente su `main`; la password configurata non cambia. I vecchi cookie costanti restano invalidi.
