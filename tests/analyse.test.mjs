import test from 'node:test';
import assert from 'node:assert/strict';
import { dateParis, ressembleACB, trouverBookmaker, trouverLien, trouverMise } from '../lib/analyse.js';
import { bilan } from '../lib/calculs.js';

test('bookmaker', () => {
  assert.equal(trouverBookmaker('https://www.betclic.fr/basketball'), 'Betclic');
  assert.equal(trouverBookmaker('PSEL Lens - Lille'), 'Parions Sport');
  assert.equal(trouverBookmaker('Lens - Lille'), null);
});
test('mise', () => {
  assert.equal(trouverMise('PMU\nMise 15€'), 15);
  assert.equal(trouverMise('mise : 7,50 €'), 7.5);
  assert.equal(trouverMise('Mise max 20€'), null);
  assert.equal(trouverMise('+1,5 but, 1,50 → 2,00'), null);
});
test('discussion ou CB', () => {
  assert.equal(ressembleACB('Winamax, Marseille - Ajax, OM gagne, 1,50 → 2,00'), true);
  assert.equal(ressembleACB("t'as vu le match hier soir ? 3-0 !"), false);
  assert.equal(ressembleACB('rdv à 20h30 devant le stade'), false);
});
test('lien et date', () => {
  assert.equal(trouverLien('ici https://www.unibet.fr/x?a=1\n✅'), 'https://www.unibet.fr/x?a=1');
  assert.equal(dateParis(new Date(Date.UTC(2026, 11, 31, 23, 30))), '2027-01-01');
});
test('gains', () => {
  const p = (statut, cote, mise = 10) => ({ statut, cote, mise, date: '2027-01-02', numero: 'CB 001', bookmaker: 'Betclic' });
  const b = bilan([p('Gagne', 2.5), p('Perdu', 2), p('Rembourse', 3), p('En Attente', 4), p('Gagne', 2, 15)]);
  assert.equal(b.net, 20); assert.equal(b.mises, 45); assert.equal(b.enCours, 1);
});
