import test from 'node:test'
import assert from 'node:assert/strict'
import { tavoloDi, occupati, seduti, daSistemare, avvisi, sedie, misura, posizioni, posizioneNuovo, larghezzaSala, testoSpostamento } from '../lib/tavoli.ts'

const ospite = (id, rsvp, tavoli = [], nucleo = null, n = 1, cognome = id) =>
  ({ id, nome: id, cognome, gruppo: 'altro', rsvp_status: rsvp, n_persone: n, allergie: null, note: null, rsvp_link_ids: [], nucleo_ids: nucleo ? [nucleo] : [], tavolo_ids: tavoli })
const tavolo = (id, capienza, extra = {}) => ({ id, nome: `Tavolo ${id.slice(1)}`, capienza, note: null, pos_x: null, pos_y: null, forma: 'tondo', ...extra })

test('occupati counts n_persone, at least 1 each, and skips declined guests', () => {
  const ospiti = [ospite('a', 'confermato', ['t1'], null, 2), ospite('b', 'confermato', ['t1'], null, 0), ospite('c', 'in_attesa', ['t1']), ospite('d', 'declinato', ['t1'])]
  assert.equal(occupati('t1', ospiti), 4)
})

test('a guest linked to two tables sits at the first one and is flagged', () => {
  const g = ospite('a', 'confermato', ['t1', 't2'])
  assert.equal(tavoloDi(g), 't1')
  assert.equal(tavoloDi(ospite('b', 'confermato')), null)
  assert.ok(avvisi([tavolo('t1', 8), tavolo('t2', 8)], [g]).piuTavoli.has('a'))
})

test('daSistemare lists unseated non-declined guests, confirmed first', () => {
  const ospiti = [ospite('b', 'in_attesa', [], null, 1, 'Bianchi'), ospite('r', 'confermato', [], null, 1, 'Rossi'), ospite('d', 'declinato', [], null, 1, 'Anonimo'), ospite('s', 'confermato', ['t1'], null, 1, 'CognomeA')]
  assert.deepEqual(daSistemare(ospiti).map(g => g.cognome), ['Rossi', 'Bianchi'])
})

test('seduti includes declined guests last so they can be removed', () => {
  const ospiti = [ospite('d', 'declinato', ['t1'], null, 1, 'Anonimo'), ospite('r', 'confermato', ['t1'], null, 1, 'Rossi')]
  assert.deepEqual(seduti('t1', ospiti).map(g => g.id), ['r', 'd'])
})

test('avvisi: over capacity, split families, declined still seated', () => {
  const tavoli = [tavolo('t2', 8), tavolo('t3', 8), tavolo('t4', 4)]
  const ospiti = [
    ...['a', 'b', 'c', 'd', 'e'].map(id => ospite(id, 'confermato', ['t4'])),
    ospite('r1', 'confermato', ['t2'], 'n2'), ospite('r2', 'confermato', ['t3'], 'n2'),
    ospite('c1', 'confermato', ['t2'], 'n4'), ospite('c2', 'confermato', [], 'n4'),
    ospite('x', 'declinato', ['t3']),
  ]
  const a = avvisi(tavoli, ospiti)
  assert.deepEqual([...a.tavoliOltre], ['t4'])
  assert.deepEqual([...a.nucleiDivisi], ['n2'])
  assert.deepEqual([...a.ospitiDivisi].sort(), ['r1', 'r2'])
  assert.deepEqual([...a.declinatiSeduti], ['x'])
})

test('sedie: round tables start at the top, extra seats are marked', () => {
  const s = sedie('tondo', 8, 3)
  assert.equal(s.length, 8)
  assert.ok(s.every(x => !x.oltre))
  assert.ok(Math.abs(s[0].x) < 0.01 && Math.abs(s[0].y + 74) < 0.01)
  assert.deepEqual(sedie('tondo', 4, 5).map(x => x.oltre), [false, false, false, false, true])
  const r = sedie('rettangolare', 8, 0)
  assert.equal(r.filter(x => x.y < 0).length, 4)
  assert.equal(r.filter(x => x.y > 0).length, 4)
})

test('misura grows round tables past 12 seats and rectangles with their sides', () => {
  assert.equal(misura('tondo', 8).w, 112)
  assert.equal(misura('tondo', 16).w, 144)
  assert.deepEqual(misura('rettangolare', 10), { w: 170, h: 62 })
})

test('posizioni keeps saved positions and spreads the others inside the room', () => {
  const salvato = tavolo('t1', 8, { pos_x: 30, pos_y: 40 })
  const venti = Array.from({ length: 20 }, (_, i) => tavolo(`x${String(i).padStart(2, '0')}`, 8))
  const pos = posizioni([salvato, ...venti])
  assert.deepEqual(pos.t1, { x: 30, y: 40 })
  const celle = new Set()
  for (const t of venti) {
    const { x, y } = pos[t.id]
    assert.ok(x > 5 && x < 95 && y > 5 && y < 95, `${t.id} fuori sala: ${x},${y}`)
    celle.add(`${x},${y}`)
  }
  assert.equal(celle.size, 20)
})

test('a new table never lands on a table that was never moved', () => {
  const vecchi = [tavolo('tB', 8), tavolo('tD', 8)]
  const nuovo = { ...tavolo('tC', 8), ...posizioneNuovo(vecchi) }
  const pos = posizioni([vecchi[0], nuovo, vecchi[1]])
  const chiavi = Object.values(pos).map(p => `${p.x},${p.y}`)
  assert.equal(new Set(chiavi).size, 3)
})

test('larghezzaSala grows with the number of tables', () => {
  assert.equal(larghezzaSala(4), 820)
  assert.ok(larghezzaSala(20) >= 1200, String(larghezzaSala(20)))
})

test('testoSpostamento names the move and appends the warnings', () => {
  const tavoli = [tavolo('t1', 8), tavolo('t4', 4)]
  const laura = ospite('l', 'confermato', ['t1'], 'n4', 1, 'CognomeA')
  laura.nome = 'PersonaA'
  const dopo = [laura, ospite('r', 'confermato', ['t4'], 'n4', 1, 'CognomeA'), ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(id => ospite(id, 'confermato', ['t1']))]
  const nuclei = [{ id: 'n4', cognome_riferimento: 'CognomeA', n_componenti: 2, n_bomboniere: 1, tipo_bomboniera: null, note: null, invitati_ids: [] }]
  assert.deepEqual(testoSpostamento(laura, tavoli[0], dopo, nuclei),
    { testo: 'PersonaA CognomeA → Tavolo 1. Tavolo 1 ha 9 persone su 8 posti. CognomeA ora è su 2 tavoli', avviso: true })
  assert.deepEqual(testoSpostamento(laura, null, [], nuclei), { testo: 'PersonaA CognomeA → da sistemare', avviso: false })
})
