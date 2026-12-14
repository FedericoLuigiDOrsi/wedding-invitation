import test from 'node:test'
import assert from 'node:assert/strict'
import { nucleoDi, membri, senzaNucleo, personeNucleo, eliminabile, nomeNuovoNucleo, testoSpostamentoNucleo } from '../lib/nuclei.ts'

const ospite = (id, rsvp, nuclei = [], n = 1, cognome = id) =>
  ({ id, nome: id, cognome, gruppo: 'altro', rsvp_status: rsvp, n_persone: n, allergie: null, note: null, rsvp_link_ids: [], nucleo_ids: nuclei, tavolo_ids: [] })
const nucleo = (id, cognome, extra = {}) =>
  ({ id, cognome_riferimento: cognome, n_componenti: 1, n_bomboniere: 1, tipo_bomboniera: null, note: null, invitati_ids: [], persone: 0, token: null, invitato: false, ...extra })

const laura = { ...ospite('l', 'confermato', [], 1, 'CognomeA'), nome: 'PersonaA' }

test('membri e senzaNucleo: un nucleo per persona, il primo vale, i nuclei sconosciuti contano come nessuno', () => {
  const ospiti = [
    ospite('d', 'confermato', ['n1', 'n2'], 1, 'Dini'),
    ospite('c', 'confermato', ['n9'], 1, 'FamigliaE'),
    ospite('a', 'confermato', ['n1'], 1, 'Anonimo'),
    ospite('b', 'in_attesa', [], 1, 'Bassi'),
  ]
  const nuclei = [nucleo('n1', 'Anonimo'), nucleo('n2', 'Dini')]
  assert.equal(nucleoDi(ospiti[0]), 'n1')
  assert.equal(nucleoDi(ospiti[3]), null)
  assert.deepEqual(membri('n1', ospiti).map(g => g.id), ['a', 'd'])
  assert.deepEqual(membri('n2', ospiti), [])
  assert.deepEqual(senzaNucleo(ospiti, nuclei).map(g => g.id), ['b', 'c'])
})

test('personeNucleo somma n_persone, almeno 1 a testa, declinati compresi', () => {
  const ospiti = [ospite('a', 'confermato', ['n1'], 2), ospite('b', 'confermato', ['n1'], 0), ospite('c', 'declinato', ['n1']), ospite('x', 'confermato', ['n2'], 5)]
  assert.equal(personeNucleo('n1', ospiti), 4)
})

test('eliminabile solo se vuoto e non invitato', () => {
  const ospiti = [ospite('a', 'confermato', ['n2'])]
  assert.equal(eliminabile(nucleo('n1', 'Rossi'), ospiti), true)
  assert.equal(eliminabile(nucleo('n2', 'Bianchi'), ospiti), false)
  assert.equal(eliminabile(nucleo('n3', 'Verdi', { invitato: true }), ospiti), false)
})

test('nomeNuovoNucleo usa cognome e nome', () => {
  assert.equal(nomeNuovoNucleo(laura), 'CognomeA PersonaA')
})

test('testoSpostamentoNucleo nomina lo spostamento e avvisa sui link già inviati', () => {
  const rossi = nucleo('n1', 'Rossi')
  const rossiInvitato = nucleo('n1', 'Rossi', { invitato: true })
  const bianchiInvitato = nucleo('n2', 'Bianchi', { invitato: true })
  assert.deepEqual(testoSpostamentoNucleo(laura, null, rossi), { testo: 'PersonaA CognomeA → Rossi', avviso: false })
  assert.deepEqual(testoSpostamentoNucleo(laura, rossiInvitato, null),
    { testo: 'PersonaA CognomeA → senza nucleo. Il link di Rossi non includerà più PersonaA', avviso: true })
  assert.deepEqual(testoSpostamentoNucleo(laura, rossiInvitato, bianchiInvitato), {
    testo: 'PersonaA CognomeA → Bianchi. Il link di Rossi non includerà più PersonaA. Il link di Bianchi ora include anche PersonaA',
    avviso: true,
  })
})
