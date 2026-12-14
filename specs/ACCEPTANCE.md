# ACCEPTANCE — definizione di fatto

## Viewport di prova
320×568 · 390×844 · 412×915 (verticale). Desktop 1440×900 solo come controllo di sanità.

## Controlli automatici (Playwright)
Progetti: `ios-webkit` (iPhone), `small-ios-webkit` (SE), `android-chromium` (Pixel), `reduced-motion`.
- Tap sul sigillo con `locator.tap()`; salto e stati nominati dell'intro (closed / seal-crack / flaps-open / letter-rising / open).
- Countdown con `page.clock.install()` (Europe/Rome), stato futuro e scaduto.
- RSVP: valido, non valido, invio, successo, errore di rete, riprova; mock dell'endpoint.
- Nessun errore in console né richiesta critica fallita; nessuno scroll orizzontale.
- Screenshot di stati nominati con tolleranza esplicita; trace e video sui fallimenti.
- Lighthouse CI sui budget di INV-PERF-001.
- `check:tokens`: nessun valore grezzo fuori da `tokens.css`.

## Revisioni (agenti in sola lettura)
Motion/accessibilità · visivo/mobile · QA browser. Ciclo massimo di 3 correzioni, poi all’autore.

## Gate umani
1. Dopo busta + sigillo + lettera (specifica e immagine vs cartaceo).
2. Dopo la pagina intera.

## Prima dell'invio (obbligatorio, a mano)
iPhone vero e un Android: aprire il link **da WhatsApp**; toccare il sigillo; scorrere tutto; ruotare; sfondo e ritorno; tastiera aperta/chiusa sull'RSVP; invio riuscito e con errore; Reduce Motion attivo; dati mobili. Annotare `navigator.userAgent` e viewport di ogni telefono usato.

## Copertura per fase (decisione dell’autore, 12/10/2026)
"Tutti i SHALL con test" vale per i requisiti **della fase in corso**. Gli altri vanno in `tests/traceability.json` con stato `deferred` e la fase di arrivo, non vanno dichiarati verificati.

| Requisiti | Fase |
|---|---|
| INV-CNT-001/002, INV-DATE-001, INV-LOC-001, INV-PROG-001, INV-CAL-001, INV-RSVP-001..004, INV-OG-001, INV-A11Y-001, INV-PERF-001 | 1 (statica) |
| INV-INTRO-001..005, INV-HEAD-001 | 3 (intro busta + sigillo + lettera) |
| INV-DEPLOY-001 | 5 (pubblicazione dopo QA e prova su iPhone) |
| Menu palmare, album, link personali | v2 |

## Revisione design, Fase 1 (29/11/2026)

INV-RSVP-001: Invia/Aggiorna segue tutti i campi anche con dettagli espansi e dopo cambio variante; Tab dall'ultimo campo raggiunge l'invio. INV-RSVP-006: restano i flussi F37, provati con endpoint simulato. INV-CAL-002: la nota provvisoria scompare, mentre i test ICS e Google Calendar conservano gli orari attuali. Correzioni ai dati rinviate dall’autore.

Prove di fase: catture prima/dopo a 390×844, 721×900 e 1440×900 in WebKit e Chromium. Baseline immutate; esiti dei controlli e rossi preesistenti registrati separatamente. Nessuna scrittura reale RSVP.

## Revisione design, Fase 2 (29/11/2026): cornice desktop

INV-DESK-001..005 in `tests/desktop-frame.spec.js`, Chromium e WebKit: confini 699/700, altezza 700, puntatore fine e coarse, parametri, rete, rotella, tastiera, riduci-movimento, senza JavaScript, .ics, Calendar, Mappe e RSVP con endpoint simulato. INV-PERF-001: la cornice non aggiunge richieste al percorso mobile. Prove di fase: catture prima/dopo a 390×844, 721×900 e 1440×900 nei due motori e video dello sfondo. Baseline immutate.

## Revisione design, Fase 3 (30/11/2026)

T04: ritiro della prova floreale F25 e delle opzioni Scheda e Pezzi C. I vecchi parametri della prova sono ignorati. INV-DESK-001..005 restano validi.

## Revisione design, Fase 4: mappa S1b

INV-MAP-001: S1b è la predefinita. Verificare scorrimento 1:1, otto pezzi Retina, entrate una volta sola, statica senza JavaScript e con riduci movimento, pin e finestre funzionanti. Gli otto WebP sono caricati in prossimità della scena e pesano al massimo 960 kB complessivi. Lighthouse mobile conserva le soglie di INV-PERF-001.
