import test from 'node:test'
import assert from 'node:assert/strict'
import { leggiPartecipanti, gruppoDa, pianoApprovazione, dividi, transizioneValida, annullaCreati } from '../lib/sala-attesa.ts'

const risposta = (over = {}) => ({
  id: 'rec1', partecipa: true, nome: 'Persona1', cognome: 'Russo',
  partecipanti: leggiPartecipanti('Persona1 | Russo | adulto | noci\nPersona2 | Russo | bambino'),
  ospiti_di: 'sposa', telefono: '+00 000 0000000', allergie: 'Persona1 Russo: noci', messaggio: '',
  data: '2026-12-09T10:00:00.000Z', stato: 'da_approvare', origine: 'aperto', ...over,
})

test('i partecipanti si leggono una riga per persona, senza andare in errore sulle righe incomplete', () => {
  assert.deepEqual(leggiPartecipanti('Persona1 | Russo | adulto | noci\n\n  \nPersona2 | Russo | bambino\n'), [
    { nome: 'Persona1', cognome: 'Russo', bambino: false, allergie: 'noci' },
    { nome: 'Persona2', cognome: 'Russo', bambino: true, allergie: '' },
  ])
  assert.deepEqual(leggiPartecipanti('PersonaD'), [{ nome: 'PersonaD', cognome: '', bambino: false, allergie: '' }])
  assert.deepEqual(leggiPartecipanti(''), [])
})

test('il gruppo viene da «ospiti di»: entrambi o vuoto vanno in altro', () => {
  assert.equal(gruppoDa('sposo'), "famiglia Cognome")
  assert.equal(gruppoDa('sposa'), 'famiglia Cognome')
  assert.equal(gruppoDa('entrambi'), 'altro')
  assert.equal(gruppoDa(null), 'altro')
})

test('approvare crea un nucleo col cognome della prima persona e un invitato per partecipante', () => {
  assert.deepEqual(pianoApprovazione(risposta()), {
    nucleo: { cognome_riferimento: 'Russo', n_componenti: 2, note: 'da link aperto · tel. +00 000 0000000' },
    invitati: [
      { nome: 'Persona1', cognome: 'Russo', gruppo: 'famiglia Cognome', allergie: 'noci', note: '' },
      { nome: 'Persona2', cognome: 'Russo', gruppo: 'famiglia Cognome', allergie: '', note: 'Bambino' },
    ],
  })
})

test('senza righe partecipanti si approva almeno chi ha scritto la risposta', () => {
  const piano = pianoApprovazione(risposta({ partecipanti: [], telefono: '', allergie: 'lattosio', ospiti_di: null }))
  assert.deepEqual(piano.nucleo, { cognome_riferimento: 'Russo', n_componenti: 1, note: 'da link aperto' })
  assert.deepEqual(piano.invitati, [{ nome: 'Persona1', cognome: 'Russo', gruppo: 'altro', allergie: 'lattosio', note: '' }])
})

test('in sala d\'attesa vanno solo le da_approvare; i «no» dal link aperto stanno a parte; le risposte vecchie in nessuna', () => {
  const righe = [
    risposta({ id: 'vecchia', stato: null, origine: null }),
    risposta({ id: 'personale', stato: null, origine: 'personale' }),
    risposta({ id: 'prima', data: '2026-12-01T10:00:00.000Z' }),
    risposta({ id: 'dopo', data: '2026-12-05T10:00:00.000Z' }),
    risposta({ id: 'approvata', stato: 'approvato' }),
    risposta({ id: 'scartata', stato: 'scartato' }),
    risposta({ id: 'no', partecipa: false, stato: null }),
  ]
  const { attesa, declinate } = dividi(righe)
  assert.deepEqual(attesa.map(r => r.id), ['dopo', 'prima'])
  assert.deepEqual(declinate.map(r => r.id), ['no'])
})

test('solo tre transizioni sono ammesse', () => {
  assert.equal(transizioneValida('da_approvare', 'approva'), true)
  assert.equal(transizioneValida('da_approvare', 'scarta'), true)
  assert.equal(transizioneValida('scartato', 'ripristina'), true)
  for (const [s, a] of [['approvato', 'approva'], ['scartato', 'approva'], ['approvato', 'scarta'], ['da_approvare', 'ripristina'], ['approvato', 'ripristina'], [null, 'approva'], ['da_approvare', 'boh']]) {
    assert.equal(transizioneValida(s, a), false, `${s} → ${a}`)
  }
})

test('se l\'approvazione si rompe a metà si cancella in ordine inverso, anche quando una cancellazione fallisce', async () => {
  const fatte = []
  const rimasti = await annullaCreati(
    [{ tabella: 'N', id: 'n1' }, { tabella: 'I', id: 'i1' }, { tabella: 'I', id: 'i2' }],
    async (t, id) => { fatte.push(id); if (id === 'i1') throw new Error('Airtable 500') },
  )
  assert.deepEqual(fatte, ['i2', 'i1', 'n1'])
  assert.deepEqual(rimasti, ['i1'])
})
