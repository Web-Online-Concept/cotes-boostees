import test from 'node:test';
import assert from 'node:assert/strict';
import { analyserMessage, dateParis, trouverResultat } from '../lib/analyse.js';
import { bilan } from '../lib/calculs.js';

const r = (caption) => { const { bookmaker, statut } = analyserMessage({ caption }); return [bookmaker, statut]; };
test('messages du canal', () => {
  assert.deepEqual(r('https://www.betclic.fr/basketball-sbasketball/elite-2-c2071/null-null-m1308645206786048'), ['Betclic', null]);
  assert.deepEqual(r('https://www.unibet.fr/cotes-boostees?outcomeIds=762182760\n✅'), ['Unibet', 'Gagne']);
  assert.deepEqual(r('Betclic\n✅'), ['Betclic', 'Gagne']);
  assert.deepEqual(r('PSEL ❌'), ['Parions Sport', 'Perdu']);
  assert.deepEqual(r('Winamax ♻️'), ['Winamax', 'Rembourse']);
  assert.deepEqual(r('✔️ gagné'), [null, 'Gagne']);
  assert.deepEqual(r('https://www.enligne.parionssport.fdj.fr/x'), ['Parions Sport', null]);
});
test('pas de faux résultat', () => {
  assert.equal(trouverResultat('Remboursé si non titulaire').statut, null);
  assert.equal(trouverResultat('✅ belle value ce soir').statut, null);
  assert.deepEqual(trouverResultat('✅\n❌'), { statut: null, conflit: true });
});
test('mise différente de 10 €', () => {
  const m = (caption) => { const { mise, statut } = analyserMessage({ caption }); return [mise, statut]; };
  assert.deepEqual(m('PMU\nMise 15€\n✅'), [15, 'Gagne']);
  assert.deepEqual(m('PMU 15€ ✅'), [15, 'Gagne']);
  assert.deepEqual(m('PMU mise : 7,50 € ❌'), [7.5, 'Perdu']);
  assert.deepEqual(m('mise 20 ✅'), [20, 'Gagne']);
  assert.deepEqual(m('15 €'), [15, null]);
  assert.deepEqual(m('Unibet\nMise max 20€\n✅'), [null, 'Gagne']);
  assert.deepEqual(m('Betclic\n✅'), [null, 'Gagne']);
  assert.deepEqual(m('Newcastle 3 buts'), [null, null]);
});
test('date de Paris', () => assert.equal(dateParis(Date.UTC(2026, 11, 31, 23, 30) / 1000), '2027-01-01'));
test('gains sur 10 €', () => {
  const p = (statut, cote, date = '2027-01-02') => ({ statut, cote, mise: 10, date, numero: 'CB 001', bookmaker: 'Betclic' });
  const b = bilan([p('Gagne', 2.5), p('Perdu', 2), p('Rembourse', 3), p('En Attente', 4)]);
  assert.equal(b.net, 5); assert.equal(b.mises, 30); assert.equal(b.reussite, 50); assert.equal(b.enCours, 1);
});
