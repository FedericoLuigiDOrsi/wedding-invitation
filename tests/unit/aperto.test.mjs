import test from 'node:test';
import assert from 'node:assert/strict';
import { rsvpMode } from '../../src/aperto.js';

test('INV-RSVP-009 · rsvpMode: aperto vince su tutto', () => {
  assert.equal(rsvpMode({ isProd: true, isMock: false, validInvite: true, aperto: true }), 'aperto');
  assert.equal(rsvpMode({ isProd: false, isMock: true, validInvite: false, aperto: true }), 'aperto');
});
test('INV-RSVP-009 · rsvpMode: codice valido → personale', () => {
  assert.equal(rsvpMode({ isProd: true, isMock: false, validInvite: true, aperto: false }), 'personale');
});
test('INV-RSVP-009 · rsvpMode: produzione, endpoint vero, nessun codice → nocode', () => {
  assert.equal(rsvpMode({ isProd: true, isMock: false, validInvite: false, aperto: false }), 'nocode');
});
test('INV-RSVP-009 · rsvpMode: non produzione o mock, nessun codice → generico', () => {
  assert.equal(rsvpMode({ isProd: false, isMock: false, validInvite: false, aperto: false }), 'generico');
  assert.equal(rsvpMode({ isProd: true, isMock: true, validInvite: false, aperto: false }), 'generico');
});
