# Invito digitale A & K — regole del progetto

Sito statico, una pagina, mobile-first: invito al matrimonio di Arturo Bellini e Kira Moreau (22 maggio 2027).
Ospiti: ~120 famiglie, aprono il link da **WhatsApp su telefono**. Zero budget: nessun servizio o asset a pagamento.

## Per prima cosa
Leggi `specs/STATO-PROGETTO.md` (stato, decisioni, rami, cosa manca) e `specs/BACKLOG.md` (lavori aperti con ID). Aggiornali a fine sessione.

## Prima di toccare la UI, leggi
`DESIGN.md` (token e stile) → `specs/SPEC.md` (requisiti con ID) → `specs/MOTION.md` (animazioni) → `specs/ACCEPTANCE.md` (definizione di fatto).

## Stack (fisso)
Vite + HTML/CSS/JS (niente React) + **GSAP** come unica libreria di animazione. Font in locale (WOFF2), immagini WebP/AVIF, SVG per la line-art.
Nessuna nuova dipendenza senza proposta scritta. **Versioni pinnate**: ogni API GSAP usata deve esistere nei docs ufficiali.

## Regole
1. **Un solo scrittore.** Solo il Builder modifica file. Gli altri agenti producono findings, non patch.
2. Token solo da `src/styles/tokens.css`: niente colori, spazi, durate o easing scritti a mano altrove.
3. Mai modificare spec, test o baseline durante l'implementazione. Se un requisito è impossibile o contraddittorio: fermati e segnala.
4. Solo `transform` e `opacity` per animare. Niente smooth-scroll globale, niente sezioni pinnate con ScrollTrigger nelle parti vitali.
5. L'intro non blocca mai: pulsante "Salta ai dettagli" sempre presente; contenuto visibile anche se lo script fallisce (timeout 1,5 s).
6. `prefers-reduced-motion` ha una versione statica propria, testata.
7. Pulizia obbligatoria: ogni timeline/trigger ha revert/kill.
8. Un task alla volta; ogni task chiude citando gli ID dei requisiti e i controlli lanciati.
9. Gli screenshot di riferimento si aggiornano solo con ok esplicito dell’autore.
10. Niente segreti nel repo; l'RSVP non contiene credenziali lato client.

## Comandi (da attivare in fase 1)
`npm run build` · `npm run test:e2e` · `npm run test:visual` · `npm run test:lighthouse` · `npm run check:tokens`

## Fatto significa
Ogni requisito SHALL ha almeno un test mappato in `tests/traceability.json` e tutti passano; prova su iPhone vero a cura dell’autore prima dell'invio.

## Skill per il racconto a scorrimento
Prima di costruire o cambiare una scena a scorrimento (mappa, fiori che accompagnano lo scroll, capitoli) leggi `.agents/skills/scroll-world-storytelling/SKILL.md` (mappa narrativa + style bible prima del codice) `.agents/skills/gsap-framer-scroll-animation/SKILL.md` (solo le parti GSAP) e, per accessibilità/mobile/prestazioni/anti-pattern, `.agents/skills/scrollytelling/SKILL.md` (MIT dichiarata nel README). La mappa narrativa del progetto vive in `specs/NARRATIVA-SCROLL.md`.
