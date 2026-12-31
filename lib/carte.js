// Fabrique l'image d'une CB (1200 x 1000) : fond du bookmaker + contenu + tampon du resultat.
import { ImageResponse } from 'next/og';
import { createElement } from 'react';
import { readFile } from 'fs/promises';
import path from 'path';
import { TRACES } from './sports';

const h = (style, ...enfants) => createElement('div', { style: { display: 'flex', ...style } }, ...enfants);
// Fonds et couleur de l'etiquette de chaque bookmaker. Tout autre bookmaker utilise "autre".
const BOOKS = {
  Winamax: ['winamax', '#d8101f', ['stade', 'tunnel', 'impact']],
  Betclic: ['betclic', '#e3001b', ['vitesse', 'alveoles', 'onde']],
  Unibet: ['unibet', '#1f8a1c', ['tunnel', 'onde', 'alveoles']],
  'Parions Sport': ['parions-sport', '#0a4fd0', ['stade', 'vitesse', 'alveoles']],
  Bet365: ['bet365', '#046a43', ['impact', 'onde', 'tunnel']],
  PMU: ['pmu', '#00796c', ['stade', 'vitesse', 'impact']],
};
const AUTRE = ['autre', '#2336d8', ['stade', 'impact', 'onde']];
const book = (nom) => BOOKS[nom] || AUTRE;

// Tire un fond au hasard, different du precedent pour ce bookmaker
export function choisirFond(bookmaker, precedent) {
  const [dossier, , ambiances] = book(bookmaker);
  const choix = ambiances.map(a => `${dossier}-${a}`).filter(f => f !== precedent);
  return choix[Math.floor(Math.random() * choix.length)];
}
const euro = (n) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\s/g, ' ');
const RESULTATS = { Gagne: ['GAGNÉ', '#1fd67c'], Perdu: ['PERDU', '#ff3b55'], Rembourse: ['REMBOURSÉ', '#8fb4ff'] };

let ressources;
function charger() {
  const f = (p) => readFile(path.join(process.cwd(), p));
  ressources ||= Promise.all([
    f('lib/polices/titre-base.ttf'), f('lib/polices/titre-etendu.ttf'), f('lib/polices/texte-base.ttf'), f('lib/polices/texte-etendu.ttf'), f('public/images/logo_cb_400.png'),
  ]);
  return ressources;
}

const taille = (texte, paliers) => paliers.find(([max]) => texte.length <= max)[1];

export async function fabriquerCarte({ numero, date, bookmaker, match, pari, coteBase, cote, mise = 10, statut, fond, sport }) {
  const [tc, tcx, tx, txx, logo] = await charger();
  const image = await readFile(path.join(process.cwd(), 'public/fonds', `${fond}.jpg`));
  const uri = (b, t) => `data:image/${t};base64,${Buffer.from(b).toString('base64')}`;
  const [libelle, teinte] = RESULTATS[statut] || [];
  const gain = statut === 'Gagne' ? mise * cote - mise : statut === 'Perdu' ? -mise : 0;
  const titre = { fontFamily: 'Titre, TitreEtendu', textTransform: 'uppercase', lineHeight: 1 };
  const k = libelle ? 0.7 : 1; // cotes reduites pour laisser la place au resultat
  const ombre = '0 4px 18px rgba(0,0,0,.95)';

  const picto = (cote, couleur, style = {}) => createElement('svg', { width: cote, height: cote, viewBox: '0 0 24 24', style }, ...TRACES[sport].map((d, i) => createElement('path', { key: i, d, fill: couleur })));

  const arbre = h({ width: 1200, height: 1000, position: 'relative', color: '#fff', fontFamily: 'Texte, TexteEtendu' },
    createElement('img', { src: uri(image, 'jpeg'), width: 1200, height: 1000, style: { position: 'absolute', left: 0, top: 0 } }),
    h({ position: 'absolute', left: 0, top: 0, width: 1200, height: 1000, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,.05) 18%, rgba(0,0,0,.4) 36%, rgba(0,0,0,.3) 78%, rgba(0,0,0,.92) 100%)' }),
    // sport : grand pictogramme en filigrane, puis etiquette sous le logo
    ...(TRACES[sport] ? [picto(640, 'rgba(255,255,255,.13)', { position: 'absolute', right: -130, top: 250, transform: 'rotate(-12deg)' }),
      h({ position: 'absolute', left: 0, right: 0, top: 216, justifyContent: 'center' },
        h({ ...titre, alignItems: 'center', fontSize: 40, padding: '8px 26px 10px', background: 'rgba(5,8,20,.82)', border: '3px solid #ffe600', transform: 'skewX(-10deg)' }, picto(42, '#ffe600', { marginRight: 14 }), sport))] : []),
    // haut : bookmaker, logo, numero
    h({ position: 'absolute', left: 0, right: 0, top: 48, justifyContent: 'space-between', alignItems: 'center', padding: '0 56px' },
      h({ width: 390 }, h({ ...titre, fontSize: taille(bookmaker, [[13, 52], [18, 42], [24, 34], [999, 26]]), background: book(bookmaker)[1], padding: '14px 32px 18px', transform: 'skewX(-10deg)' }, bookmaker)),
      createElement('img', { src: uri(logo, 'png'), width: 217, height: 155 }),
      h({ width: 390, justifyContent: 'flex-end' }, h({ ...titre, fontSize: 52, background: '#ffe600', color: '#0a0f2e', padding: '14px 32px 18px', transform: 'skewX(-10deg)' }, numero))),
    // match et pari
    h({ position: 'absolute', left: 60, right: 60, top: TRACES[sport] ? (libelle ? 280 : 292) : 265, height: TRACES[sport] ? 315 : 330, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' },
      h({ ...titre, fontSize: taille(match, [[18, 124], [24, 104], [32, 84], [44, 68], [999, 54]]), textShadow: ombre, justifyContent: 'center', textAlign: 'center', whiteSpace: 'pre-wrap' }, match.length > 28 ? match.replace(' - ', ' -\n') : match),
      h({ width: 130, height: 8, background: '#ffe600', transform: 'skewX(-30deg)', margin: '30px 0 24px' }),
      h({ fontSize: taille(pari, [[38, 52], [70, 46], [110, 38], [999, 31]]), lineHeight: 1.22, textWrap: 'balance', textShadow: ombre, justifyContent: 'center', textAlign: 'center', maxWidth: 1000 }, pari)),
    // cotes, avec le resultat a cote une fois le match termine
    h({ position: 'absolute', left: 50, right: 50, top: libelle ? 645 : 615, height: 220, justifyContent: 'center', alignItems: 'center' },
      ...(coteBase ? [
        h({ position: 'relative', alignItems: 'center', justifyContent: 'center', width: 250 * k, height: 128 * k, background: 'rgba(10,4,8,.88)', border: '3px solid rgba(255,255,255,.28)', transform: 'skewX(-10deg)' },
          h({ ...titre, fontSize: 84 * k, color: 'rgba(255,255,255,.72)' }, euro(coteBase)),
          h({ position: 'absolute', left: 32 * k, top: 58 * k, width: 180 * k, height: 8, background: '#ff2e4c', transform: 'rotate(-9deg)' })),
        createElement('svg', { width: 130 * k, height: 70 * k, viewBox: '0 0 130 70', style: { margin: `0 ${22 * k}px` } },
          ...[0, 1, 2].map(i => createElement('path', { key: i, d: `M${12 + i * 40} 8 l28 27 l-28 27`, fill: 'none', stroke: '#ffe600', strokeWidth: 12, strokeOpacity: 0.4 + i * 0.3 }))),
      ] : []),
      h({ ...titre, alignItems: 'center', justifyContent: 'center', height: 186 * k, padding: `0 ${58 * k}px ${10 * k}px`, fontSize: 172 * k, color: '#0a0f2e', background: '#ffe600', transform: 'skewX(-10deg)', boxShadow: '0 0 70px rgba(255,230,0,.45)' }, euro(cote)),
      ...(libelle ? [h({ ...titre, flexDirection: 'column', alignItems: 'center', marginLeft: 48, background: 'rgba(5,8,20,.94)', border: `10px solid ${teinte}`, color: teinte, padding: '14px 40px 22px', transform: 'rotate(-5deg)', boxShadow: '0 16px 50px rgba(0,0,0,.8)' },
        h({ fontSize: statut === 'Rembourse' ? 78 : 104 }, libelle), h({ fontSize: 66, color: '#fff', marginTop: 8 }, statut === 'Rembourse' ? '0,00 €' : `${gain < 0 ? '−' : '+'}${euro(Math.abs(gain))} €`))] : [])),
    // bas
    h({ position: 'absolute', left: 60, right: 60, bottom: 44, justifyContent: 'space-between', alignItems: 'center', fontSize: 31 },
      h({ width: 330 }, date), h({ ...titre, fontSize: 40, color: '#ffe600' }, `Mise ${Number(mise).toLocaleString('fr-FR')} €`), h({ width: 330, justifyContent: 'flex-end' }, 'cotes-boostees.com')));

  const reponse = new ImageResponse(arbre, { width: 1200, height: 1000, fonts: [
    { name: 'Titre', data: tc, weight: 800, style: 'normal' }, { name: 'TitreEtendu', data: tcx, weight: 800, style: 'normal' },
    { name: 'Texte', data: tx, weight: 600, style: 'normal' }, { name: 'TexteEtendu', data: txx, weight: 600, style: 'normal' } ] });
  return Buffer.from(await reponse.arrayBuffer());
}
