# Wedding Manager — direzione del design

Un’agenda editoriale condivisa per Arturo e Kira: calda, leggibile e operativa.

## Fondazione

- Next.js 14, React 18, Tailwind 3, Base UI; nessuna migrazione.
- Fondo avorio #F8F6F1, sidebar #F0EDE6, testo #2A1F1A, secondario #78695F.
- Accento terracotta #AD5138; salvia riservata a informazioni positive. Rosso e ambra comunicano stati, non decorazione.
- Lora per titoli e data; DM Sans per navigazione, numeri e moduli. Font locali con licenze in public/fonts.
- Layout fino a 1200 px, sidebar da 248 px; dashboard con riepilogo e colonna data/azioni.
- Mobile: cinque comandi stabili. Le sezioni meno frequenti sono in Altro.
- Movimento breve, focus visibile, supporto a movimento ridotto. Densità funzionale, senza animazioni ornamentali.

## Componenti

Le sezioni usano `.page-content` e `.page-title`. La navigazione condivisa è definita in `components/layout/navigation.ts`.
`Modal` usa Dialog Base UI per focus trap, semantica e portale. Popup Select a livello 70, dialog a 61, navigazione mobile a 50.
I risultati della ricerca portano alla sezione già filtrata tramite `q`. Le azioni di creazione usano `new=1`.

## Divieti

| Evitare | Preferire |
|---|---|
| Scritte corsive piccole per dati e azioni | Sans leggibile e titoli serif |
| Salmone chiaro con testo bianco | Terracotta con contrasto maggiore |
| Tutte le sezioni nella barra mobile scorrevole | Tre sezioni principali, Cerca e Altro |
| Dati simulati nell’interfaccia di produzione | Dati reali oppure stato di errore/vuoto esplicito |
| Percentuali arbitrarie di “organizzazione” | Quantità e stati verificabili |
| Badge RSVP che cambiano stato al tocco | Scelta esplicita della risposta |
| Modali scritti a mano senza focus trap | Primitiva Dialog condivisa |

## Raffinamento con la gestione Inviti

Minimalismo operativo: superfici piatte, raggi 7–12 px, riepiloghi tipografici e un solo accento. Le tabelle di lavoro si trasformano in righe impilate su mobile. Phosphor è l’unica famiglia di icone; nessuna emoji nei componenti. Nessuna animazione continua di stato.

Inviti e Invitati restano due oggetti diversi: gli inviti sono per nucleo, le presenze per persona. In Inviti le colonne Invio e Risposta sono distinte. Aprire WhatsApp non registra un invio: il messaggio è una bozza e l’organizzatore conferma manualmente al ritorno. Il mittente è un’attribuzione operativa, non una verifica d’identità. I link personali rimangono nel dettaglio, senza esporre token in ogni riga.

La barra mobile privilegia Home, Inviti e Invitati; Cerca e Altro restano sempre presenti.

Skill applicate: minimalist-ui (sobrietà e densità), design-taste-frontend (gerarchie e responsive), redesign-existing-projects (conservazione stack e flussi), anti-ai-design (controllo di coerenza), dumbify (testi e azioni esplicite). Nessun effetto ornamentale o cambiamento di font: l’estetica avorio/terracotta, Lora e DM Sans rimane il riferimento.
