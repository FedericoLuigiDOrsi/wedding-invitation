# Airtable Schema — Matrimonio Demo

**Base ID:** `appXXXXXXXXXXXXXX`  
**Ultima verifica live:** 2026-04-22 via Metadata API  

> **REGOLA**: Non usare mai nomi di campo nelle chiamate REST/API.
> Usare sempre gli ID definiti in `admin/lib/airtable-schema.ts`.
> Questo file è documentazione; il codice si basa solo sullo schema TypeScript.

---

## Tabelle

| Costante codice   | Nome Airtable     | Table ID             | Uso                          |
|-------------------|-------------------|----------------------|------------------------------|
| `RSVP`            | RSVP              | `tblDemo0000000001`  | Risposte form pubblico       |
| `APP_CONFIG`      | App Config        | `tblDemo0000000002`  | Flag dinamici (album, ecc.)  |
| `INVITATI`        | Invitati          | `tblDemo0000000003`  | Lista ospiti                 |
| `NUCLEI`          | Nuclei            | `tblDemo0000000004`  | Nuclei familiari/bomboniere  |
| `TAVOLI`          | Tavoli            | `tblDemo0000000005`  | Disposizione tavoli          |
| `FORNITORI`       | Fornitori         | `tblDemo0000000006`  | Fornitori e pagamenti        |
| `SHOPPING_ITEMS`  | Shopping Items    | `tblDemo0000000007`  | Lista acquisti               |
| `BUDGET_CATEGORIE`| Budget Categorie  | `tblDemo0000000008`  | Categorie di budget          |
| `DELIVERABLES`    | Deliverables      | `tblDemo0000000009`  | Deliverable progetto         |
| `SPESE`           | Spese             | `tblDemo0000000010`  | Log spese                    |

---

## Campi per tabella

### RSVP (`tblDemo0000000001`)
Usata dalla webapp pubblica per raccogliere le risposte degli invitati.

| Costante               | Field ID             | Nome Airtable   | Tipo           |
|------------------------|----------------------|-----------------|----------------|
| `RSVP.NOME`            | `fldDemo0000000011`  | Nome            | singleLineText |
| `RSVP.COGNOME`         | `fldDemo0000000012`  | Cognome         | singleLineText |
| `RSVP.PARTECIPA`       | `fldDemo0000000013`  | Partecipa       | checkbox       |
| `RSVP.N_PERSONE`       | `fldDemo0000000014`  | N° Persone      | number         |
| `RSVP.ALLERGIE`        | `fldDemo0000000015`  | Allergie        | multilineText  |
| `RSVP.MESSAGGIO`       | `fldDemo0000000016`  | Messaggio       | multilineText  |
| `RSVP.DATA_RISPOSTA`   | `fldDemo0000000017`  | Data risposta   | dateTime       |
| `RSVP.INVITATI`        | `fldDemo0000000018`  | Invitati        | link→Invitati  |
| `RSVP.NUCLEO`          | `fldDemo0000000900`  | Nucleo          | link→Nuclei (scritto dal sito a ogni risposta, dal 08/12/2026) |
| `RSVP.BAMBINI`         | `fldDemo0000000019`  | Bambini         | number         |
| `RSVP.PARTECIPANTI`    | `fldDemo0000000020`  | Partecipanti    | multilineText (link aperto: una riga per persona, `Nome | Cognome | adulto/bambino | allergie`) |
| `RSVP.OSPITI_DI`       | `fldDemo0000000021`  | Ospiti di       | singleSelect `sposo` / `sposa` / `entrambi` |
| `RSVP.TELEFONO`        | `fldDemo0000000901`  | Telefono        | phoneNumber    |
| `RSVP.ORIGINE`         | `fldDemo0000000022`  | Origine         | singleSelect `personale` / `aperto` |
| `RSVP.STATO_REVISIONE` | `fldDemo0000000023`  | Stato revisione | singleSelect `da_approvare` / `approvato` / `scartato` (sala d'attesa dell'admin) |

---

### App Config (`tblDemo0000000002`)
Configurazione dinamica key-value per la webapp pubblica.

| Costante                   | Field ID             | Nome Airtable  | Tipo           |
|----------------------------|----------------------|----------------|----------------|
| `APP_CONFIG.KEY`           | `fldDemo0000000024`  | Key            | singleLineText |
| `APP_CONFIG.VALUE`         | `fldDemo0000000902`  | Value          | singleLineText |
| `APP_CONFIG.DESCRIZIONE`   | `fldDemo0000000025`  | Descrizione    | multilineText  |
| `APP_CONFIG.AGGIORNATO_IL` | `fldDemo0000000026`  | Aggiornato il  | dateTime       |

Chiavi note: `album_unlocked` (boolean string), `album_url` (URL Google Drive), `messaggio_invito` (testo del messaggio WhatsApp della sezione Inviti dell'admin).

`messaggio_invito`: il segnaposto `{link}` viene sostituito con il link personale del nucleo (`https://invito-showcase.pages.dev/?i=<TOKEN>`). Modificabile in Airtable, vale dall'invio successivo; se la riga manca l'admin usa un testo di ripiego identico (`MESSAGGIO_INVITO_DEFAULT` in `admin/lib/inviti.ts`).

---

### Invitati (`tblDemo0000000003`)
Lista completa degli ospiti con stato RSVP, gruppo, tavolo, nucleo.

| Costante                  | Field ID             | Nome Airtable | Tipo            |
|---------------------------|----------------------|---------------|-----------------|
| `INVITATI.NOME`           | `fldDemo0000000027`  | Nome          | singleLineText  |
| `INVITATI.COGNOME`        | `fldDemo0000000028`  | Cognome       | singleLineText  |
| `INVITATI.GRUPPO`         | `fldDemo0000000029`  | Gruppo        | singleSelect    |
| `INVITATI.RSVP_STATUS`    | `fldDemo0000000030`  | RSVP Status   | singleSelect    |
| `INVITATI.N_PERSONE`      | `fldDemo0000000031`  | N Persone     | number          |
| `INVITATI.ALLERGIE`       | `fldDemo0000000032`  | Allergie      | multilineText   |
| `INVITATI.NOTE`           | `fldDemo0000000033`  | Note          | multilineText   |
| `INVITATI.RSVP_LINK`      | `fldDemo0000000903`  | RSVP Link     | link→RSVP       |
| `INVITATI.NUCLEO`         | `fldDemo0000000034`  | Nucleo        | link→Nuclei     |
| `INVITATI.TAVOLO`         | `fldDemo0000000904`  | Tavolo        | link→Tavoli     |

Valori `GRUPPO`: `famiglia Cognome | famiglia Cognome | amici | lavoro | altro`  
Valori `RSVP_STATUS`: `confermato | in_attesa | declinato`

---

### Nuclei (`tblDemo0000000004`)
Nuclei familiari per la gestione delle bomboniere.

| Costante                        | Field ID             | Nome Airtable       | Tipo           |
|---------------------------------|----------------------|---------------------|----------------|
| `NUCLEI.COGNOME_RIFERIMENTO`    | `fldDemo0000000035`  | Cognome Riferimento | singleLineText |
| `NUCLEI.N_COMPONENTI`           | `fldDemo0000000036`  | N Componenti        | number         |
| `NUCLEI.N_BOMBONIERE`           | `fldDemo0000000037`  | N Bomboniere        | number         |
| `NUCLEI.TIPO_BOMBONIERA`        | `fldDemo0000000038`  | Tipo Bomboniera     | singleLineText |
| `NUCLEI.NOTE`                   | `fldDemo0000000039`  | Note                | multilineText  |
| `NUCLEI.INVITATI`               | `fldDemo0000000040`  | Invitati            | link→Invitati  |
| `NUCLEI.TOKEN`                  | `fldDemo0000000905`  | Token                | singleLineText |
| `NUCLEI.INVITO_INVIATO_IL`      | `fldDemo0000000041`  | Invito inviato il    | dateTime (Europe/Rome) |
| `NUCLEI.INVIATO_DA`             | `fldDemo0000000042`  | Inviato da           | singleLineText |
| `NUCLEI.PERSONE`                | `fldDemo0000000906`  | Persone              | rollup SUM(Invitati → N Persone) |
| `NUCLEI.RISPOSTE`               | `fldDemo0000000907`  | Risposte             | link→RSVP (inverso di RSVP.Nucleo) |
| `NUCLEI.LINGUA`                 | `fldDemo0000000908`  | Lingua               | singleSelect IT/EN/ES |

Regole di conteggio (decisioni A1 e B1 del 08/12/2026):
- Le persone di un nucleo sono «Persone», la somma calcolata degli invitati. «N Componenti» vale solo per un nucleo senza invitati.
- Le persone confermate vengono dall'ultima risposta del nucleo: «sì» conta «N° Persone» della risposta, «no» conta tutto il nucleo. Senza risposta valgono gli stati messi a mano sugli invitati.
- I totali di Inviti, Dashboard e Invitati contano solo i nuclei con Token (gli sposi no).
- Un invitato sta in un solo nucleo. Un nucleo con invito mandato o risposta arrivata non si elimina.

Chiave del link personale (`?i=TOKEN`, 6 caratteri A-Z 0-9): la genera l'admin quando crea un nucleo (i nuclei vecchi da `scripts/backfill-nuclei-tokens.mjs`), mai modificare a mano.

`Invito inviato il` e `Inviato da` sono scritti dalla sezione **Inviti** dell'admin (`/inviti`, API `PATCH /api/inviti`) quando si preme «Invia su WhatsApp» / «Reinvia»; `Invito inviato il` vuoto significa «da invitare». L'app non può sapere se il messaggio è stato davvero spedito, per questo c'è «Segna come non inviato». L'elenco esclude i nuclei senza Token (es. «Sposi Cognome / Cognome») e il nucleo di prova «Collaudo F18».

---

### Tavoli (`tblDemo0000000005`)

| Costante          | Field ID             | Nome Airtable | Tipo           |
|-------------------|----------------------|---------------|----------------|
| `TAVOLI.NOME`     | `fldDemo0000000043`  | Nome          | singleLineText |
| `TAVOLI.CAPIENZA` | `fldDemo0000000044`  | Capienza      | number         |
| `TAVOLI.NOTE`     | `fldDemo0000000045`  | Note          | multilineText  |
| `TAVOLI.INVITATI` | `fldDemo0000000046`  | Invitati      | link→Invitati  |
| `TAVOLI.POS_X`    | `fldDemo0000000047`  | Pos X         | number (% sala)|
| `TAVOLI.POS_Y`    | `fldDemo0000000048`  | Pos Y         | number (% sala)|
| `TAVOLI.FORMA`    | `fldDemo0000000909`  | Forma         | singleSelect   |

Valori `FORMA`: `tondo | rettangolare` (vuoto = tondo). Posizione e forma le scrive la sezione Tavoli dell'admin.

---

### Fornitori (`tblDemo0000000006`)

| Costante                         | Field ID             | Nome Airtable       | Tipo            |
|----------------------------------|----------------------|---------------------|-----------------|
| `FORNITORI.NOME`                 | `fldDemo0000000910`  | Nome                | singleLineText  |
| `FORNITORI.CATEGORIA`            | `fldDemo0000000049`  | Categoria           | singleSelect    |
| `FORNITORI.CONTATTO`             | `fldDemo0000000050`  | Contatto            | singleLineText  |
| `FORNITORI.SERVIZIO`             | `fldDemo0000000051`  | Servizio            | singleLineText  |
| `FORNITORI.PREVENTIVO`           | `fldDemo0000000052`  | Preventivo          | currency        |
| `FORNITORI.ACCONTO_PAGATO`       | `fldDemo0000000053`  | Acconto Pagato      | currency        |
| `FORNITORI.DATA_ACCONTO`         | `fldDemo0000000054`  | Data Acconto        | date            |
| `FORNITORI.DATA_SCADENZA_SALDO`  | `fldDemo0000000055`  | Data Scadenza Saldo | date            |
| `FORNITORI.STATO_PAGAMENTO`      | `fldDemo0000000056`  | Stato Pagamento     | singleSelect    |
| `FORNITORI.NOTE`                 | `fldDemo0000000057`  | Note                | multilineText   |
| `FORNITORI.BUDGET_CATEGORIA`     | `fldDemo0000000058`  | Budget Categoria    | link→Budget Cat.|
| `FORNITORI.SHOPPING_ITEMS`       | `fldDemo0000000059`  | Shopping Items      | link→Shopping   |
| `FORNITORI.SPESE`                | `fldDemo0000000060`  | Spese               | link→Spese      |

Valori `STATO_PAGAMENTO`: `da_pagare | acconto_versato | saldato`

---

### Shopping Items (`tblDemo0000000007`)

| Costante                              | Field ID             | Nome Airtable          | Tipo           |
|---------------------------------------|----------------------|------------------------|----------------|
| `SHOPPING_ITEMS.NOME`                 | `fldDemo0000000061`  | Nome                   | singleLineText |
| `SHOPPING_ITEMS.CATEGORIA`            | `fldDemo0000000062`  | Categoria              | singleSelect   |
| `SHOPPING_ITEMS.QUANTITA`             | `fldDemo0000000063`  | Quantità               | number         |
| `SHOPPING_ITEMS.STATO`                | `fldDemo0000000064`  | Stato                  | singleSelect   |
| `SHOPPING_ITEMS.DATA_CONSEGNA_PREVISTA`| `fldDemo0000000065` | Data Consegna Prevista | date           |
| `SHOPPING_ITEMS.COSTO`                | `fldDemo0000000066`  | Costo                  | currency       |
| `SHOPPING_ITEMS.PREZZO_UNITARIO`      | `fldDemo0000000067`  | Prezzo Unitario        | currency       |
| `SHOPPING_ITEMS.DA_PERSONALIZZARE`    | `fldDemo0000000068`  | Da Personalizzare      | checkbox       |
| `SHOPPING_ITEMS.NOTE`                 | `fldDemo0000000069`  | Note                   | multilineText  |
| `SHOPPING_ITEMS.FORNITORE`            | `fldDemo0000000070`  | Fornitore              | link→Fornitori |
| `SHOPPING_ITEMS.SPESE`                | `fldDemo0000000071`  | Spese                  | link→Spese     |

Valori `STATO`: `da_ordinare | ordinato | in_lavorazione | pronto | consegnato`

---

### Budget Categorie (`tblDemo0000000008`)

| Costante                          | Field ID             | Nome Airtable  | Tipo           |
|-----------------------------------|----------------------|----------------|----------------|
| `BUDGET_CATEGORIE.NOME`           | `fldDemo0000000072`  | Nome           | singleLineText |
| `BUDGET_CATEGORIE.BUDGET_ALLOCATO`| `fldDemo0000000073`  | Budget Allocato| currency       |
| `BUDGET_CATEGORIE.COLORE`         | `fldDemo0000000074`  | Colore         | singleLineText |
| `BUDGET_CATEGORIE.FORNITORI`      | `fldDemo0000000075`  | Fornitori      | link→Fornitori |

---

### Deliverables (`tblDemo0000000009`)

| Costante                      | Field ID             | Nome Airtable | Tipo           |
|-------------------------------|----------------------|---------------|----------------|
| `DELIVERABLES.NOME`           | `fldDemo0000000911`  | Nome          | singleLineText |
| `DELIVERABLES.CATEGORIA`      | `fldDemo0000000076`  | Categoria     | singleSelect   |
| `DELIVERABLES.STATUS`         | `fldDemo0000000077`  | Status        | singleSelect   |
| `DELIVERABLES.PRIORITA`       | `fldDemo0000000078`  | Priorità      | number         |
| `DELIVERABLES.NOTE`           | `fldDemo0000000079`  | Note          | multilineText  |
| `DELIVERABLES.DESCRIZIONE`    | `fldDemo0000000080`  | Descrizione   | multilineText  |
| `DELIVERABLES.DATA_SCADENZA`  | `fldDemo0000000081`  | Data Scadenza | date           |

Valori `STATUS`: `ideazione | design | sviluppo | produzione | completato`  
Valori `CATEGORIA`: `digitale | stampa | decor | admin`  
`PRIORITA`: 1 (alta) → 5 (bassa)

---

### Spese (`tblDemo0000000010`)

| Costante                   | Field ID             | Nome Airtable  | Tipo            |
|----------------------------|----------------------|----------------|-----------------|
| `SPESE.DESCRIZIONE`        | `fldDemo0000000082`  | Descrizione    | singleLineText  |
| `SPESE.IMPORTO`            | `fldDemo0000000083`  | Importo        | currency        |
| `SPESE.QUANTITA`           | `fldDemo0000000084`  | Quantita       | number          |
| `SPESE.PREZZO_UNITARIO`    | `fldDemo0000000085`  | Prezzo Unitario| currency        |
| `SPESE.DATA`               | `fldDemo0000000086`  | Data           | date            |
| `SPESE.STATO`              | `fldDemo0000000912`  | Stato          | singleSelect    |
| `SPESE.CATEGORIA`          | `fldDemo0000000087`  | Categoria      | singleSelect    |
| `SPESE.NOTE`               | `fldDemo0000000088`  | Note           | multilineText   |
| `SPESE.FORNITORE`          | `fldDemo0000000089`  | Fornitore      | link→Fornitori  |
| `SPESE.ACQUISTO`           | `fldDemo0000000090`  | Acquisto       | link→Shopping   |

Valori `STATO`: `da_pagare | pagato`

---

## Note tecniche

### Come vengono usati gli ID
L'admin (`admin/lib/airtable.ts`) chiama la REST API con `returnFieldsByFieldId=true`.
Questo fa sì che Airtable restituisca i campi come `{"fldDemo0000000027": "Mario"}` invece di `{"Nome": "Mario"}`.
Il codice accede sempre ai campi tramite gli ID definiti in questo schema.

### Come aggiornare questo file
Se aggiungi un campo in Airtable:
1. Apri la base `appXXXXXXXXXXXXXX`
2. Vai in Airtable → table → campo → copia l'ID (fld...)
3. Aggiungi il campo a `admin/lib/airtable-schema.ts`
4. Aggiorna questa documentazione
5. Commit

Oppure riesegui la verifica live:
```bash
curl -H "Authorization: Bearer $AIRTABLE_TOKEN" \
  "https://api.airtable.com/v0/meta/bases/appXXXXXXXXXXXXXX/tables" \
  | python3 -c "import json,sys; [print(t['name'], t['id']) for t in json.load(sys.stdin)['tables']]"
```
