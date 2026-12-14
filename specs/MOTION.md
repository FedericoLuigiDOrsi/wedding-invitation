# MOTION — manifest animazioni (v0.1)

Valori = punto di partenza, **da tarare al gate umano 1**. Engine: GSAP. Solo transform/opacity.

## MOT-ENV-01 — apertura busta (intro)
Implementata in `src/intro.js` (F02). Timeline GSAP unica creata al tocco, valori in `tokens.css` (`--intro-*`). Solo transform e opacity (e clip-path fisso sulle metà del sigillo).
```yaml
id: MOT-ENV-01
engine: gsap
targets: { seal: '.intro-seal', seal_halves: '.is-left, .is-right', seal_fragments: '.is-chip-a|b|c', flap: '.intro-flap', flap_open: '.intro-flap-open', letter: '.intro-letter', envelope: '.intro-envelope', overlay: '.intro' }
trigger: { type: user-activation, target: seal (e busta), inputs: [touch, pointer, Enter, Space], once: true }
before_tap: busta chiusa (chiusa.webp), due peonie del hero ferme ai due angoli (solo dissolvenza d'ingresso), sigillo che respira (scale 1→1.045, 1.3 s, loop), nome del nucleo (dissolvenza 0,4 s) appena arriva la risposta veloce, solo prima del tocco
steps (secondi dal tocco):
  - { at: 0.00, what: "sigillo si preme (scale 0.92, 0.16 s); poi le due metà (stessa immagine, clip-path diagonale) si separano, ruotano di 8° e svaniscono; 3 frammenti volano via", duration: 0.65 }
  - { at: 0.45, what: "chiusa.webp → pezzi (0.12 s); il lembo ruota fino al bordo (0.3 s) e patta-aperta.webp lo ribalta (0.5 s), interno salvia", ease: power2 }
  - { at: 1.25, what: "la lettera sale dalla tasca di 92% della sua altezza", duration: 0.85 }
  - { at: 2.10, what: "la lettera liscia (biglietto-liscio.webp, colore --color-paper) cresce fino a coprire lo schermo, senza sfumare; la busta scivola in basso e svanisce", duration: 1.45 }
  - { at: 3.26, what: "la lettera copre lo schermo (80% della crescita): l'overlay si dissolve in 0,2 s e, nello stesso istante, parte l'entrata GSAP del hero; le peonie dell'intro sono già dove sono quelle del hero", duration: 0.2 }
total: circa 3,5 s (era 4,0)
interruption: { skip: «Salta ai dettagli» rimuove l'overlay subito (kill timeline), repeated_activation: ignorata }
reduced_motion: nessuna intro, home subito
no_js: nessuna intro (l'overlay lo crea lo script)
```
**Cosa cambia rispetto alla v0.1:** niente frammenti pre-ritagliati ma clip-path sulla stessa immagine del sigillo; un solo lembo che ruota (patta → patta-aperta), niente lembo inferiore; niente «composizioni floreali» a fine lettera (il hero ha già le sue peonie e parte subito dopo); focus su `h1#nomi` al posto di «focus-on-names»; `__inviteTest.seekIntro` non realizzato (i test usano tempi reali).
Regole: decide lo script in `index.html` (prima volta per dispositivo, `?intro` / `?intro=0`, mai con riduci-movimento); se `src/intro.js` non parte il velo cade da solo dopo 1,3 s; se `chiusa.webp` non arriva in 1,3 s si passa alla home; se gli altri pezzi o GSAP mancano al tocco, dissolvenza breve.

## MOT-HEAD-01 — sigillo che diventa logo
Dopo il primo scroll di ~60 px il sigillo si riduce e si posa in alto a sinistra (transform + opacity, 400 ms, ease-reveal); a destra compare il pulsante menu (v2). Reduced motion: già in posizione.

## MOT-SECT-01 — comparsa sezioni
Una volta sola, quando ≥ 35% della sezione è visibile (margine in basso −10%): opacity 0→1 e translateY 16px→0, 600 ms, ease-reveal. Nessun pin, nessuno scrub sulle parti vitali. Reduced motion: nessun movimento.

## MOT-DRAW-01 — fiori/divisori che si disegnano
SVG a soli tratti (`fill:none`, stroke dal token). Si disegnano una volta all'ingresso in vista, 1,2–1,6 s con stagger 120 ms. Reduced motion: già disegnati. Fallback se DrawSVG non è disponibile: `stroke-dashoffset` in CSS.

## MOT-MAP-01 — mappa e percorso (fase 4)
Il percorso tra chiesa e ricevimento si disegna con lo scroll; i segnaposto entrano con scale 0.8→1. Reduced motion: percorso completo.

## Regole comuni
- Massimo di elementi animati contemporaneamente: da misurare nel vertical slice; preferire pochi e grandi.
- Nessuna API o plugin GSAP che non sia nei docs ufficiali della versione pinnata.
