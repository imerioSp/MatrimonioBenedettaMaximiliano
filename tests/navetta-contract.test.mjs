/**
 * Contratto navetta (backend): le opzioni del form devono essere accettate.
 * Verifica anche campo omesso e compatibilità con valori legacy già salvati.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateRsvp } from '../vercel/lib/validate.js';

function basePayload(overrides = {}) {
  return {
    guestName: 'Mario Rossi',
    email: 'mario.rossi@example.com',
    attendance: 'Sì, ci sarò',
    adultsCount: 2,
    childrenCount: 0,
    childrenAges: '',
    dietary: 'Menu classico (nessuna esigenza particolare)',
    allergies: '',
    car: '',
    navetta: '',
    notes: '',
    ...overrides
  };
}

describe('Navetta: contratto opzioni form/backend', () => {
  it('accetta campo navetta omesso', () => {
    const res = validateRsvp(basePayload({ navetta: '' }));
    assert.equal(res.ok, true);
    assert.equal(res.record.navetta, '');
  });

  for (const value of ['Sì - da Via Saragat', 'Sì - altra fermata', 'No']) {
    it(`accetta l'opzione corrente: ${value}`, () => {
      const res = validateRsvp(basePayload({ navetta: value }));
      assert.equal(res.ok, true, res.error);
      assert.equal(res.record.navetta, value);
    });
  }

  for (const value of ['Sì, ho bisogno della navetta', 'No, non ho bisogno della navetta']) {
    it(`mantiene compatibilità con valore legacy: ${value}`, () => {
      const res = validateRsvp(basePayload({ navetta: value }));
      assert.equal(res.ok, true, res.error);
      assert.equal(res.record.navetta, value);
    });
  }

  it('rifiuta un valore navetta non valido', () => {
    const res = validateRsvp(basePayload({ navetta: 'Forse' }));
    assert.equal(res.ok, false);
    assert.match(res.error, /navetta/i);
  });
});
