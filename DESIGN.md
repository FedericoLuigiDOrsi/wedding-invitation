---
name: invito-ak
version: 0.1-draft
status: colori campionati dal cartaceo, tipografia in attesa del file originale
colors:
  paper:        "#FBF8F3"   # carta, quasi bianco caldo (da affinare)
  terracotta:   "#E5841C"   # nomi e orari sul cartaceo (campionato)
  peach:        "#F4DCB4"   # data gigante 22 05 27 (campionato)
  sage:         "#9C9C74"   # secondi nomi corsivo (campionato)
  sage-seal:    "#868B77"   # sigillo ceralacca (campionato dalla foto)
  ink-warm:     "#7C5C4C"   # testo informativo scuro (campionato)
  rose-antique: "#A05E61"   # nastro raso, tono medio (campionato dalla foto)
  rose-light:   "#C57E83"   # nastro raso, luce (campionato dalla foto)
  gold:         "#B7A572"   # monogramma A K (campionato, pochi pixel: indicativo)
  peony-blush:  "#E8B9A8"   # petali peonie (STIMA)
  peony-mauve:  "#B08A94"   # peonie scure (STIMA)
typography:
  display:   { family: "TODO: font maiuscolo svasato dei nomi nel cartaceo", status: OPEN }
  script:    { family: "TODO: corsivo calligrafico dei secondi nomi", status: OPEN, fallback: "Allura, Pinyon Script, Parisienne (OFL)" }
  body:      { family: "TODO: maiuscoletto spaziato per i dettagli", status: OPEN, fallback: "Montserrat o Josefin Sans (OFL)" }
motion:
  ease-reveal:   "cubic-bezier(0.22, 1, 0.36, 1)"
  ease-envelope: "cubic-bezier(0.65, 0, 0.35, 1)"
---

# Direzione estetica: "fusione" (decisione 12/10/2026)

**Busta e lettera = identiche al cartaceo** (acquerello, sigillo salvia con A K oro, nastro rosa antico, carta velina).
**Dopo la lettera**: carta crema, line-art salvia al tratto che si disegna, accenti terracotta. Le ispirazioni rosse/bordeaux/blu vanno **ricolorate** nella palette del cartaceo.

## Oggetti firma
- **Il sigillo A K** (foto reale ritagliata, PNG trasparente): bersaglio del tocco, logo in alto a sinistra dopo l'intro, icona della pagina.
- **Peonie ad acquerello** (pesca, blush, malva) con foglie salvia, agli angoli e ai lati dei nomi.
- **Data "22 / 05 / 27"** in cifre grandi color pesca, in verticale in alto a destra (come sul cartaceo).

## Tipografia (regole, font da decidere)
- Nomi principali: maiuscolo, senza grazie, leggermente svasato, color terracotta; cognomi (bellini / moreau) in corsivo calligrafico salvia, più piccoli, sotto il nome.
- Informazioni: maiuscoletto con tracking ampio (~0.16em), colore ink-warm.
- Script solo per parole brevi; mai per frasi lunghe (illeggibile da telefono).
- Scala (F20): etichette maiuscole minimo 12 px, testi di servizio 13 px; maiuscolo con due sole spaziature (`--tracking-label` 0.14em per le etichette brevi, `--tracking-details` 0.08em per le righe lunghe); script piccolo in un solo corpo (`--font-script-note`, 24 px) per etichette del modulo e note.

## Non fare
- Niente gradienti non definiti qui. Niente emoji o icone di librerie al posto della line-art fornita.
- Niente nuove sezioni, badge, navigazione flottante oltre a quanto in SPEC.
- Niente rosso/bordeaux/blu: non esistono nel cartaceo.
- Niente colori o font fuori da questo file.

## Riferimenti
`assets/ref/02-cartaceo-buste-sigillo.webp` (sigillo, nastro, velina) · `03-cartaceo-invito.png` (layout e palette) · `01-bozza-quaderno.jpg` (flusso) · `05-inspo-mappa-toile-verde.webp` (mappa illustrata con sentiero, da ricolorare).

## Target visivo scelto (16/10/2026)
`assets/ref/MOCKUP-SCELTO-2026-10-16.webp` — mockup generato con ChatGPT e scelto da Federico. È il riferimento per l'aspetto: peonie ad acquerello agli angoli, sigillo A K sul nastro rosa antico in alto a sinistra, cifre "22 05 27" pesca, nomi in terracotta, countdown in terracotta, mappa illustrata a penna (chiesa e ricevimento collegati da un sentiero), titolo "Ci sarete?" in corsivo terracotta, divisore a ramo, pulsanti a contorno sottile. **Mancano nel mockup**: blocco data, programma, indirizzi e doppio pulsante mappe, campi del modulo con etichette e stati, footer, menu (v2). Le illustrazioni di chiesa e ricevimento del mockup sono generiche (non i veri edifici).
