# Architettura di sistema: invito digitale A & K

Documento di riferimento per la documentazione visiva. Ogni sezione ha un blocco **Figura** che dice cosa disegnare. I fatti vengono dal codice di `main` (dopo la PR #5, F18) e dalla base Airtable letta il 29/10/2026. Ciò che non esiste ancora è marcato **Futuro**.

Documenti collegati: `STATO-PROGETTO.md` (stato e decisioni), `SPEC.md` (requisiti `INV-*`), `DESIGN.md` (stile).

---

## 1. In una frase

Un sito statico, aperto da WhatsApp sul telefono, che legge e scrive su un database Airtable passando da tre piccole funzioni server. Il link di ogni famiglia contiene un codice di 6 caratteri: è l'unica «identità» dell'ospite e permette di personalizzare l'invito e di registrare la risposta sulla persona giusta.

## 2. Le quattro parti

| Parte | Cos'è | Dove vive | Chi la tocca |
|---|---|---|---|
| **Frontend** | Pagina unica HTML/CSS/JS con animazioni GSAP, mobile first | build Vite, servita da Cloudflare Pages | ospiti (lettura e modulo) |
| **Funzioni** | Tre endpoint server, 126 righe in tutto | `functions/api/*.js`, eseguite da Cloudflare Pages Functions | solo il frontend |
| **Database** | Base Airtable «Matrimonio Demo» | cloud Airtable | funzioni (API), l’autore (interfaccia Airtable) |
| **Hosting** | Cloudflare Pages, dominio `invito.example.com` (comprato su Cloudflare il 05/12/2026; `invito-showcase.pages.dev` resta attivo) | Cloudflare | deploy da GitHub |

Regola di fondo: **il browser non parla mai con Airtable**. Il token Airtable esiste solo come segreto `AIRTABLE_TOKEN` delle Pages Functions. Il frontend conosce soltanto `/api/...` sul proprio dominio.

**Figura 1, mappa dei componenti.** Quattro riquadri in fila: Telefono dell'ospite, Cloudflare Pages (sito statico + tre funzioni), Airtable, l’autore (interfaccia Airtable). Frecce solo dove c'è traffico reale. Il segreto è un lucchetto sul riquadro delle funzioni.

```mermaid
flowchart LR
  G[Ospite<br/>telefono, da WhatsApp] -->|apre il link ?i=CODICE| P[Cloudflare Pages<br/>sito statico]
  P -->|GET /api/nucleo<br/>POST /api/rsvp<br/>GET /api/album| F[Pages Functions]
  F -->|REST + AIRTABLE_TOKEN| A[(Airtable<br/>Matrimonio Demo)]
  FD[l’autore<br/>interfaccia Airtable] --> A
  GH[GitHub<br/>invito-showcase] -->|deploy| P
```

## 3. Il link personale

Ogni nucleo (famiglia) ha nella tabella **Nuclei** un campo `Token`: 6 caratteri maiuscoli e cifre (`^[A-Z0-9]{6}$`), generato in blocco, mai modificato a mano. Il link da mandare su WhatsApp è `https://invito-showcase.pages.dev/?i=CODICE`.

- Il codice è **la sola credenziale**. Non protegge segreti: dà accesso a cognome di riferimento, numero di componenti e all'ultima risposta di quella famiglia.
- Senza codice (o con codice sbagliato) il sito funziona uguale con il modulo generico. Una risposta con codice sconosciuto viene salvata comunque, senza collegamento al nucleo, per non perdere l'RSVP.
- Il frontend controlla il formato prima di chiamare il server, il server lo ricontrolla.

**Figura 2, anatomia del link.** Un URL scomposto: dominio, `?i=`, i sei caratteri evidenziati, con le tre cose che sblocca (saluto personale, numero di persone precompilato, risposta precedente).

## 4. Le tre funzioni

Tutte in `functions/api/`, con l'accesso Airtable condiviso in `functions/_lib/airtable.js` (47 righe: id della base, id delle tabelle, ricerca nucleo, ricerca ultima risposta).

| Endpoint | Metodo | Cosa fa | Legge | Scrive |
|---|---|---|---|---|
| `/api/nucleo?i=CODICE` | GET | Dice al sito per chi è l'invito: cognome di riferimento, numero di persone, ed eventuale risposta già data. `404` se il codice non esiste. Con `&rapido=1` risponde solo con cognome e persone (una lettura Airtable, circa 0,25 s): la usa la busta dell'intro per scrivere il nome. | Nuclei, Invitati, RSVP | niente |
| `/api/rsvp` | POST | Valida e salva la risposta. Collega la riga ai membri del nucleo e ne aggiorna lo stato. | Nuclei, Invitati, RSVP | RSVP, Invitati |
| `/api/album` | GET | Restituisce il link dell'album condiviso solo se sbloccato. Cache pubblica 60 secondi. | App Config | niente |

### Validazione in `/api/rsvp`
- Nome di almeno 2 caratteri (max 120), `attendance` solo `yes` o `no`.
- Persone da 1 a 120 se viene, 0 se non viene. Bambini tra 0 e il numero di persone.
- Allergie max 1000 caratteri, messaggio max 2000.
- Campo invisibile `website` come trappola anti-bot: se compilato risponde «ok» senza scrivere nulla.
- Nessuna dipendenza esterna: solo `fetch` verso l'API REST di Airtable.

### Comportamento in caso di errore
- Airtable non risponde mentre cerca la risposta precedente: `502`, l'ospite può riprovare.
- La riga RSVP è salvata ma l'aggiornamento dello stato degli invitati fallisce: l'ospite **non** deve rifare l'invio, l'errore è ignorato di proposito (l'RSVP resta come fonte).
- Lettura della risposta precedente fallita in `/api/nucleo`: il sito mostra il modulo vuoto, l'invio successivo aggiorna comunque la riga giusta.

**Figura 3, tabella delle funzioni.** Tre colonne verticali, una per endpoint, con in alto il metodo e sotto le tabelle Airtable toccate (lettura in tratto pieno, scrittura in tratto marcato).

## 5. Dati: la base Airtable

Base «Matrimonio Demo», `appXXXXXXXXXXXXXX`. Le tabelle che il sito usa sono quattro; le altre sono la regia del matrimonio e il sito non le tocca.

### Tabelle usate dal sito
| Tabella | Campi che contano | Ruolo |
|---|---|---|
| **Nuclei** | Cognome Riferimento, N Componenti, Token, Invitati (link), N Bomboniere, Tipo Bomboniera | Una riga per famiglia. Il Token è il link personale. |
| **Invitati** | Nome, Cognome, Gruppo, RSVP Status, N Persone, Allergie, Nucleo (link), RSVP Link (link), **Tavolo (link)** | Una riga per persona. Qui si legge lo stato di ciascuno. |
| **RSVP** | Nome, Cognome, Partecipa, N° Persone, Bambini, Allergie, Messaggio, Data risposta, Invitati (link) | Il registro delle risposte arrivate dal sito. |
| **App Config** | Key, Value, Descrizione, Aggiornato il | Interruttori: `album_unlocked`, `album_url`, `wedding_date`. |

### Tabelle già presenti ma non collegate al sito
**Tavoli** (Nome, Capienza, Note, Invitati), Budget Categorie, Fornitori, Spese, Shopping Items, Deliverables. Nota: **Tavoli e il campo Tavolo di Invitati esistono già in Airtable**, ma nessuna funzione e nessuna pagina le usa oggi.

### Relazioni
```mermaid
erDiagram
  NUCLEI ||--o{ INVITATI : "ha"
  INVITATI }o--o{ RSVP : "RSVP Link / Invitati"
  INVITATI }o--o| TAVOLI : "Tavolo (futuro)"
  APP_CONFIG {
    string Key
    string Value
  }
  NUCLEI { string Token "6 caratteri, link personale" }
  INVITATI { string RSVP_Status "da risposta" }
  RSVP { bool Partecipa }
  TAVOLI { number Capienza }
```

Una riga RSVP può essere collegata a più invitati (tutto il nucleo risponde insieme). Il campo `RSVP Link` su Invitati è l'inverso automatico del link `Invitati` su RSVP: è la strada che il server percorre per ritrovare «la risposta di questa famiglia».

**Figura 4, schema dei dati.** Il diagramma sopra, con Nuclei al centro, Tavoli tratteggiato (non ancora attivo) e App Config isolato.

## 6. Flussi

### 6.1 Apertura dell'invito con link personale
1. L'ospite tocca il link su WhatsApp. L'anteprima (immagine 1200×630) viene dai meta `og:` del sito.
2. Il sito si carica come pagina statica (con copia `noscript` per chi non ha JavaScript).
3. `main.js` legge `?i=`, lo mette in maiuscolo, controlla il formato.
4. Due `GET /api/nucleo?i=CODICE` in parallelo: la veloce (`&rapido=1`) alimenta il nome sulla busta, la completa il modulo. Se `ok`: precompila nome e numero persone e scrive «Invito per [Cognome]: N persone».
5. Se esiste già una risposta: al posto del modulo compare la scheda «Avete già risposto» con il riepilogo e il pulsante per modificare (F18).
6. In parallelo `GET /api/album`: se sbloccato compare la sezione album.

### 6.2 Invio o modifica dell'RSVP
1. L'ospite compila il modulo e invia (F37: con il link personale basta toccare «Sì, ci saremo» o «Non potremo esserci», il resto del payload viene dal nucleo): `POST /api/rsvp` con nome, presenza, persone, bambini, allergie, messaggio, `token`, `website` (vuoto).
2. La funzione valida e costruisce il record.
3. Se il token è valido, trova il nucleo e i suoi invitati.
4. Cerca l'ultima risposta del nucleo (via `RSVP Link`). Se c'è: `PATCH` su quella riga. Se no: `POST` nuova riga. **Senza codice sono sempre righe nuove.**
5. Per ogni invitato del nucleo (fino a 10) imposta `RSVP Status` a `confermato` o `declinato`.
6. Risponde `{ok: true, aggiornata: true|false}`. Il sito mostra la busta chiusa.

Scadenza decisa per le risposte: **22 marzo 2027**.

**Figura 5, diagramma di sequenza dell'RSVP.** Cinque corsie: Ospite, Sito, Funzione, Airtable (Nuclei/Invitati), Airtable (RSVP). Evidenziare il ramo «risposta già presente → aggiorna».

```mermaid
sequenceDiagram
  participant O as Ospite
  participant S as Sito (main.js)
  participant F as /api/rsvp
  participant A as Airtable
  O->>S: compila e invia
  S->>F: POST {nome, presenza, persone, token, website}
  F->>F: valida (toRecord), scarta bot
  F->>A: cerca nucleo per Token
  F->>A: cerca ultima risposta (RSVP Link)
  alt esiste
    F->>A: PATCH riga RSVP
  else nuova
    F->>A: POST riga RSVP
  end
  F->>A: PATCH Invitati.RSVP Status = confermato|declinato
  F-->>S: {ok, aggiornata}
  S-->>O: busta chiusa
```

## 7. Tracking degli invitati

Cosa si può sapere oggi, direttamente in Airtable, senza altro sviluppo:
- chi ha risposto e quando (`RSVP.Data risposta`);
- per ogni persona: `RSVP Status` (vuoto = non ha ancora risposto);
- totale persone confermate, bambini, allergie, messaggi (somme e filtri su RSVP);
- chi manca: invitati con `RSVP Status` vuoto, raggruppabili per `Gruppo`.

Limiti da conoscere:
- lo stato è **per nucleo**, non per singola persona: se una famiglia di 4 conferma «3 persone», tutti e 4 gli invitati del nucleo risultano `confermato`. La quantità vera sta in RSVP (`N° Persone`);
- chi apre il link ma non risponde non lascia traccia (non c'è tracking delle aperture);
- ogni modifica sovrascrive la riga precedente: lo storico delle versioni non si conserva.

**Figura 6, cruscotto di tracking (concettuale).** Imbuto Invitati → Link inviato → Risposto → Confermato, con le tre fonti dei numeri (Nuclei, Invitati, RSVP).

## 8. Futuro: organizzazione dei tavoli

**Stato reale:** la tabella `Tavoli` (Nome, Capienza, Note) e il collegamento `Invitati.Tavolo` esistono già in Airtable e sono pronti a ricevere assegnazioni. Non c'è codice nel repo che li usi, e non serve un nuovo database per partire.

Ipotesi di sviluppo (da progettare, **non decise**):
1. **Fase manuale:** assegnare gli invitati ai tavoli direttamente in Airtable, con una vista per tavolo e il conteggio posti usati su capienza.
2. **Fase di vista:** una pagina interna di sola lettura (non pubblica) che mostra i tavoli e chi ci siede.
3. **Fase interattiva:** trascinare gli invitati sui tavoli e scrivere `Tavolo`. Richiede una funzione autenticata, diversa dalle tre pubbliche, perché oggi nessun endpoint è protetto da utente.
4. **Facoltativo, verso l'ospite:** mostrare «Il vostro tavolo» nel link personale dopo la conferma. Richiede che `/api/nucleo` legga `Tavolo` e che i dati siano definitivi.

Domande aperte che condizionano il progetto: i bambini occupano un posto? i nuclei si dividono tra tavoli? chi può modificare l'assegnazione (solo l’autore, o anche gli sposi)? serve vedere i vincoli («non vicino a…»)?

**Figura 7, evoluzione.** Tre livelli sovrapposti: oggi (Airtable manuale), poi (vista interna), poi (editor trascina e rilascia), con la dicitura «da progettare».

## 9. Sicurezza e privacy

- Il token Airtable è un segreto di Pages, con permessi `data.records:read` e `data.records:write` limitati alla sola base. Mai nel repo né nel codice del browser.
- Le funzioni espongono il minimo: da `/api/nucleo` escono solo cognome, numero componenti e la risposta della famiglia. Mai elenchi di altri invitati.
- Il codice di 6 caratteri è una credenziale debole per scelta (budget zero, rischio basso): chi lo indovina può leggere o cambiare la risposta di una famiglia. Nessun limite di tentativi è implementato. **Da valutare**, ad esempio con le regole di rate limit di Cloudflare.
- Anti-bot: campo trappola invisibile. Nessun CAPTCHA.
- Dati personali raccolti: nomi, allergie, messaggi. Restano in Airtable; nel codice non ci sono cookie né analitica. Unico uso di `localStorage`: il pannello `?prova` delle varianti (chiavi `invito-prova-<variante>` e `invito-prova-ui-open`), che non è per gli ospiti.

## 10. Hosting, deploy e qualità

- Repo: `github.com/utente/invito-showcase`. Lavoro per branch e PR, fusione fatta dall’autore.
- Sito pubblicato su `https://invito-showcase.pages.dev/` (risposta verificata il 29/10/2026). Le funzioni rispondono sullo stesso dominio.
- Controlli: test end to end Playwright su 5 profili (iPhone, iPhone piccolo, Android, riduci movimento, desktop), test unitari delle funzioni, soglie Lighthouse (prestazioni ≥ 0,90, accessibilità ≥ 0,95, peso ≤ 700 KB), controllo che i valori di stile stiano solo nei token.
- Chiusura della pagina (F31, predefinita; voce «Chiusura» di `?prova`: «ulivo» · «attuale» = i due alberelli della scena `saluto` di `journey-scene.js`): il footer ha sigillo da 84 px, saluto, data, due rami d'ulivo (`public/cornice/ramo-ulivo-1/2.webp`, già nel kit F28) e tre petali (`petalo-1..3.webp`). `main.js` carica `src/closing.js` solo quando il footer è a 200 px dallo schermo (IntersectionObserver); il modulo imposta `src` dei rami, crea i petali e li anima con una sola timeline GSAP (transform e opacity, ciclo 26,5 s, registrata con `registerSway`: in pausa fuori schermo, nel budget conta 1 dentro la riserva di scroll: picco invariato). Corsie dei petali ricalcolate sui nomi a ogni resize. Con riduci-movimento i petali restano fermi. Ogni misura e tempo sta nel blocco «F31» di `tokens.css`; il footer ritaglia (`overflow: clip`) rami e petali, e la fascia sotto il footer (`--float-clearance`) resta per il pulsante flottante.
- Tester `?prova` (F32, `src/variants.js` + `src/styles/variants.css`; si carica solo con `?prova`, il bundle degli ospiti non cambia): foglio in basso con sezioni per tipo di modifica, «Confronta» (alterna scelta e predefinita senza muovere la pagina, con etichetta flottante di 2 s), tasto A/B da `?a=chiave:valore,...&b=...`, linea a puntini sul bordo destro con le sezioni della pagina. Il predefinito di ogni variante è il valore di `data-<chiave>` su `<html>` in `index.html`. **Per aggiungere una variante al tester** basta una voce in `VARIANTS`: `{ key, group, sections, label, hint, options, apply? }` (`group` = id in `GROUPS`: aspetto · struttura · movimento · elementi; `sections` = id in `SECTIONS` che la variante tocca, `ALL` per tutta la pagina; `hint` = una frase su cosa cambia; `noCompare: true` se non si può alternare al volo), più le regole `:root[data-<chiave>='<valore>']` in `tokens.css` e il valore di partenza su `<html>`. Per una nuova sezione della pagina: una riga in `SECTIONS` (id, etichetta, selettori). Gli ordini di sezioni e gruppi stanno solo lì. Strato: lo stesso del menu e di «Conferma presenza» (`--stack-float`); il velo che chiude col tocco è un gradino sotto (`--stack-variants-scrim`) e non oscura la pagina.
- Cornice desktop (INV-DESK-001..005): sfondo di peonie sfocato e iframe dell’invito. La prova floreale del hero F25 è stata ritirata in Fase 3 con Scheda e Pezzi C.
- Blocchi dei luoghi nella scena mappa (F33): `.map-label` è una griglia a due colonne (`.map-label-text` a sinistra, `.map-links` a destra, larghezza `--map-label-links-width`); `.map-canvas` è un container (`map-scene`) e sotto 296 px di scena (container query in `tokens.css`) diventa una colonna con i due pulsanti affiancati. Chiesa in alto sotto il menu, villa in basso sotto l'illustrazione; con «Pulsanti mappe» A restano solo nome e orario. `map-scene.js` aggiunge a fine discesa un recupero di pan (`box.lift`) perché il blocco della villa entri sempre nello schermo.
- **Scena dei luoghi (F37): `data-luoghi` su `<html>`**: `f33p` (alternativa) = scena a 7 pezzi `.map-scene` con i pin; `f33` = la stessa con testi e pulsanti a due colonne; `s1b` (predefinita dalla Fase 4) = S1b Retina nella scheda; `libera` = S1b senza scheda (`.luoghi-card` senza bordo né fondo, a tutta larghezza). `map-scene.js` avvia i pezzi con `f33`/`f33p`; `luoghi-s1b.js` si arma con tutto tranne `f33` (a ogni `luoghi:change` si disarma e si riarma). Con `f33p` il modulo crea `.map-pins` dentro `.map-canvas` (grande quanto l'illustrazione, `--map-art-bleed`), vi clona le due `a.luogo-pill` di S1b (posizioni `--map-pin-*`), e le schede `.luoghi-schede` (ora fuori dalle due scene, dopo `.map-scene`; visibili come elenco senza JS, nascoste solo con `f33`) diventano la stessa finestra di F36. La comparsa dei tasti segue lo scroll: `map-scene.js` scrive `--reveal-chiesa/-villa` sulla tela, il CSS li legge con `clamp` (`--map-pin-after`, `--map-pin-gain`). L'alone dietro gli edifici sono `.map-canvas::before/::after` (`--map-halo-*`), fuori dal gruppo isolato dei pezzi.
- Scena dei luoghi S1b (F36, predefinita dalla Fase 4): `section.luoghi-s1b` (nascosta da `data-luoghi='f33'|'f33p'`) contiene `.luoghi-card` (scheda avorio, container `luoghi`) con `.luoghi-art` (ratio 1000/2100 e illustrazione all’88% nella scheda): 8 `img.luoghi-piece` in `/scene/percorso-s1b/` (stessa posizione in % e `mix-blend-mode: plus-lighter` in un gruppo isolato della scena F19, così la somma dei pezzi è il disegno), due `a.luogo-pill` (pin tondo + etichetta, posizione in % in `--luogo-{chiesa,villa}-{x,y}`) e, dopo la scena (F37: fuori dalla sezione), `.luoghi-schede` con le due `article.luogo-info` (indirizzo e link Google/Apple con gli stessi `data-map`, URL e attributi di prima). `src/luoghi-s1b.js` (caricato da `map-scene.js` con `import()`): scarica i pezzi quando la scena è vicina (`--map-nearby`, dal primo scroll); ogni pezzo entra con GSAP (`getMotionLib`, `trackTween`, token `--luoghi-*`) quando il suo bordo alto sale oltre `--luoghi-reveal-margin`, in coda e in ordine di discesa; le pillole entrano dopo chiesa e villa, poi un respiro (`registerSway`, ogni `--luoghi-pulse-gap-*`); con riduci-movimento nessuna classe `is-armed`: scena composta e ferma. Le schede, con JS, passano in `.luogo-layer` (figlio di `body`, `--stack-luogo`, sopra il menu) e diventano dialog modali (`main.inert`, Tab ciclico, Esc, tocco fuori, ritorno del focus alla pillola, preferito per primo). Il pannello `?prova` → «Luoghi» (`luoghi:change`) passa tra le quattro voci. Ricostruzione dei pezzi: `python3 -I tools/map_layers.py s1b assets/ref/f36/S1b-scena-completa.png public/scene/percorso-s1b --check cartella` (ritaglio dello sfondo per distanza dal colore di fondo connessa ai bordi, pareti della villa protette da un poligono, gaussiana 1,2 px; confini per watershed sui vuoti tra le chiome, pesi sfumati che sommano a 1).
- Menu a sigillo (F33): con `data-menu='sigillo'` il tondo non si ritira mai (né `data-retired` né `data-avoid`), resta fermo e toccabile in ogni sezione; il modulo RSVP e la scheda «Avete già risposto» lasciano libera la sua fascia (`--menu-clearance`). Il cerchio predefinito si ritira come prima.
- Budget zero: nessun servizio a pagamento previsto (il piano effettivo di Cloudflare e Airtable non è stato verificato qui).
- Limiti nel codice: lo stato viene aggiornato per al massimo **10 invitati per nucleo** (`rsvp.js`), la ricerca della risposta guarda al massimo 50 invitati e 50 righe RSVP (`_lib/airtable.js`). Oltre, le persone in più non cambiano stato.

## 11. Cose da verificare prima di considerare il documento definitivo

1. `STATO-PROGETTO.md` §5 e §9 dicono ancora che Cloudflare Pages non è collegato, ma il sito risponde online. Va aggiornato.
2. Non è provato dall'esterno che `AIRTABLE_TOKEN` sia impostato e che una risposta reale arrivi in Airtable: `/api/album` risponde anche quando Airtable fallisce, e `/api/nucleo` con un codice finto dà 404 in entrambi i casi. Serve la prova reale di RSVP (una risposta di test, poi cancellata).
3. Il campo `Token` della tabella Nuclei ha come descrizione «link pubblico /invito/[token]», retaggio della vecchia app Next.js: il link vero è `/?i=CODICE`.
4. I valori delle opzioni di `Gruppo` e `RSVP Status` non sono stati letti: elencarli prima di disegnare gli stati.

## Menu: oggi navigazione, domani azioni rapide (F29)
Il menu a tondo è un elemento flottante allo stesso livello del pulsante «Conferma presenza» (`--stack-float`), sopra qualunque contenuto; da aperto sale sopra scrim e foglio.
Le voci stanno tutte nell'array `MENU` di `src/nav.js` (etichetta, id di destinazione): oggi sono salti di pagina, domani il foglio diventerà un telecomando di azioni rapide (anche l'album condiviso).
Per aggiungere una voce basta una riga in `MENU`; se la voce è un'azione e non un salto, si estende la tupla con una funzione, senza toccare il foglio.

## Modulo RSVP: card in pagina che entra nella busta (F35)
**Predefinito: card in pagina** (cambio di direzione dell’autore, 30/10). Sotto «Ci sarete?», la frase e «RSVP entro il 22 marzo 2027» sta la card del modulo (`#rsvp-stage` dentro la sezione): avorio pieno, bordo di 1 px, raggio 1,25 rem, ombra morbida, padding 1,25 rem, nel flusso della pagina (`role="group"` col nome del titolo, niente velo, niente `aria-modal`). Dentro: etichette Raleway 15 px, campi e tasti da 48 px, Sì/No affiancati, contatori tondi, «Aggiungi allergie o un messaggio» apre i due campi, «Invia» in alto a destra. Il pulsante flottante «Conferma presenza» scorre alla card e le dà il focus (`nav.js`).
- **Invio**: l'intera card si rimpicciolisce (`--rsvp-fold-scale`, origine in alto) e sfuma, esce dal flusso (la sezione si stringe) mentre la busta `.rsvp-envelope` (animazione F17, attivata da `data-sealed`) compare, si chiude con il sigillo S S e mostra «Grazie, la vostra risposta è arrivata»; poi «Modificare ancora la risposta» (solo con codice riconosciuto). Con riduci-movimento la busta compare già chiusa. Lo stato è la classe `is-sealed` su `#rsvp-stage`, messa da `main.js`.
- **Tre forme, voce «Modulo» del pannello `?prova` (o `?prova&modulo=float|pagina`)**: «Card in pagina · scelta», «Finestra flottante» (la stessa card in un livello `position: fixed` in fondo al `body`, `--stack-modulo`, modale: velo, `inert` sul resto, focus trap, Esc e tocco fuori con conferma se ci sono dati, focus di ritorno al pulsante, apertura dal link `?i=`; la gestisce `src/rsvp-float.js`), «Attuale · modulo lungo» (come prima di F35, il vecchio CSS di `modulo.css`). `setMode` sposta nodi (stage, busta, «Modificare ancora», «Invia») tra le tre disposizioni.
- **Codice**: `src/main.js` conserva tutta la logica (validazione, payload, invio, F18; eventi `rsvp:seal`, `rsvp:unseal`, `rsvp:prefilled`, `rsvp:opening`, `rsvp:request-open`, `rsvp:will-open`). `src/styles/modulo-float.css` (importato da `main.css`) ha lo stile della card e della finestra (`.is-float`, `.is-card`). `rsvp-float.js` è lazy (apertura della finestra, «Aggiungi allergie» e `setMode`).
- **Testi**: tutti in `src/copy.js` (`COPY`, chiavi `data-copy` nel markup con lo stesso testo di ripiego; `tests/unit/copy.test.mjs` controlla che non divergano). I testi nuovi sono segnati `NUOVO`.
- **Invio a un tocco (F37)**: con `?i=CODICE` e nucleo riconosciuto (`canUpdate`), nessuna risposta già data e nessun campo toccato, `#rsvp-stage[data-quick=on]` nasconde «Invia»; il clic **da puntatore** (`pointerdown` entro 1 s: da tastiera no, le frecce tra le due scelte non devono inviare) su «Sì»/«No» chiama `form.requestSubmit()`, quindi passa per la stessa `validate()` e lo stesso `POST`. La conferma («Fatto! Abbiamo segnato N persone.», `#rsvp-status`, aria-live) e «Modifica» (`#rsvp-quick-edit`) restano `--rsvp-quick-dwell` (1,6 s) tra l'invio riuscito e la chiusura nella busta; «Modifica» ferma la busta, riapre il modulo compilato e il secondo invio è un `PATCH` della stessa riga. Errore: `data-quick=off`, torna «Invia» come «Riprovate l’invio». `tests/rsvp-un-tocco.spec.js`.
- `functions/api/rsvp.js` e `nucleo.js` non cambiano: payload identico (`name`, `attendance`, `people`, `children`, `allergies`, `notes`, `website`, `token`).
