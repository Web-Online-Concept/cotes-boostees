import { useEffect, useRef, useState } from 'react';
import { euros, jour, pourcent } from '../lib/calculs';
import { Apparait } from './Mouvement';

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const nomMois = (m) => MOIS[Number(m.slice(5)) - 1];

function useLargeur() {
  const ref = useRef(null);
  const [l, setL] = useState(800);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setL(Math.max(280, e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, l];
}

function graduations(min, max) {
  const brut = (max - min || 10) / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 5, 10].map(k => k * p).find(k => k >= brut);
  // un leger passage sous zero ne merite pas une graduation entiere
  const debut = min < 0 && -min < pas * 0.12 ? 0 : Math.floor(min / pas) * pas, liste = [];
  for (let v = debut; v < max + pas; v += pas) liste.push(Math.round(v * 100) / 100);
  return liste;
}

export function Courbe({ points }) {
  const [ref, L] = useLargeur();
  const [i, setI] = useState(null);
  const H = L < 600 ? 260 : 360, G = 56, D = 14, HT = 16, B = 30;
  const serie = [{ solde: 0 }, ...points];
  const t = graduations(Math.min(...serie.map(p => p.solde)), Math.max(...serie.map(p => p.solde)));
  const x = (k) => G + (k / Math.max(serie.length - 1, 1)) * (L - G - D);
  const y = (v) => HT + (1 - (v - t[0]) / (t.at(-1) - t[0])) * (H - HT - B);
  const d = serie.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.solde).toFixed(1)}`).join('');
  const viser = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * L;
    const k = Math.round(((px - G) / (L - G - D)) * (serie.length - 1));
    setI(Math.min(Math.max(k, 1), serie.length - 1));
  };
  const clavier = (e) => {
    const pas = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!pas) return;
    e.preventDefault();
    setI(v => Math.min(Math.max((v ?? serie.length - 1) + pas, 1), serie.length - 1));
  };
  const reperes = serie.reduce((l, p, k) => {
    if (p.date && (!l.length || l.at(-1).m !== p.date.slice(0, 7)) && (!l.length || x(k) - x(l.at(-1).k) > 44)) l.push({ m: p.date.slice(0, 7), k });
    return l;
  }, []);
  const p = i !== null && serie[i];
  return (
    <Apparait>
      <div ref={ref} className="relative">
        <svg width={L} height={H} role="img" tabIndex={0} onKeyDown={clavier} onPointerMove={viser} onPointerDown={viser} onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
          aria-label={`Évolution du solde, de 0 à ${euros(serie.at(-1).solde)} après ${points.length} cotes boostées`} style={{ touchAction: 'pan-y', display: 'block' }}>
          <defs><linearGradient id="fond-courbe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f74ff" stopOpacity=".32" /><stop offset="1" stopColor="#3f74ff" stopOpacity="0" /></linearGradient></defs>
          {t.map(v => (
            <g key={v}>
              <line x1={G} x2={L - D} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#7f8bc9' : '#2b3677'} />
              <text x={G - 10} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#aeb7e2">{v.toLocaleString('fr-FR')} €</text>
            </g>
          ))}
          {reperes.map(r => <text key={r.m} x={x(r.k)} y={H - 8} fontSize="13" fill="#aeb7e2">{nomMois(r.m)}</text>)}
          <path d={`${d}L${x(serie.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#fond-courbe)" />
          <path d={d} pathLength="1" className="trace" fill="none" stroke="#5b88ff" strokeWidth="2.5" strokeLinejoin="round" />
          {!p && <circle cx={x(serie.length - 1)} cy={y(serie.at(-1).solde)} r="6" fill="#ffe600" stroke="#131a45" strokeWidth="2" />}
          {p && <><line x1={x(i)} x2={x(i)} y1={HT} y2={H - B} stroke="#f4f6ff" strokeOpacity=".5" /><circle cx={x(i)} cy={y(p.solde)} r="6" fill="#ffe600" stroke="#131a45" strokeWidth="2" /></>}
        </svg>
        {p && (
          <div className="absolute top-2 pointer-events-none bg-nuit border border-trait rounded-md px-3 py-2 text-sm whitespace-nowrap" style={x(i) > L / 2 ? { right: L - x(i) + 14 } : { left: x(i) + 14 }}>
            <div className="text-doux">{p.numero} · {jour(p.date)}</div>
            <div className="text-lg font-semibold chiffres">{euros(p.solde)}</div>
            <div className="text-doux chiffres">Ce pari : {euros(p.gain)}</div>
          </div>
        )}
      </div>
    </Apparait>
  );
}

export function BarresMois({ mois }) {
  const max = Math.max(...mois.map(m => m.net), 0), min = Math.min(...mois.map(m => m.net), 0);
  const etendue = max - min || 1;
  const haut = (max / etendue) * 100;
  return (
    <Apparait>
      <div className="overflow-x-auto pb-2">
        <ul className="flex gap-2 sm:gap-3" style={{ minWidth: mois.length * 58 }}>
          {mois.map((m, k) => (
            <li key={m.nom} className="flex-1 max-w-28 lg:max-w-none text-center group" title={`${m.gagnes} gagnés, ${m.perdus} perdus, ${m.rembourses} remboursés`}>
              <div className="relative h-56 my-7">
                <div className="absolute inset-x-[-6px] h-px bg-[#7f8bc9]" style={{ top: `${haut}%` }} />
                <div className="absolute inset-x-1 mx-auto max-w-10" style={m.net >= 0 ? { bottom: `${100 - haut}%`, height: `${(m.net / etendue) * 100}%` } : { top: `${haut}%`, height: `${(-m.net / etendue) * 100}%` }}>
                  <div className={`pousse h-full min-h-[2px] group-hover:brightness-125 ${m.net >= 0 ? 'bg-gain rounded-t origin-bottom' : 'bg-perte rounded-b origin-top'}`} style={{ '--retard': `${k * 0.07}s` }} />
                  <span className={`absolute left-1/2 -translate-x-1/2 text-sm font-semibold chiffres whitespace-nowrap ${m.net >= 0 ? '-top-6' : '-bottom-6'}`}>{m.net > 0 ? '+' : m.net < 0 ? '−' : ''}{Math.round(Math.abs(m.net))} €</span>
                </div>
              </div>
              <div className="text-sm text-doux">{nomMois(m.nom)}</div>
            </li>
          ))}
        </ul>
      </div>
    </Apparait>
  );
}

export function TableauBilan({ lignes, premier, nom = (l) => l.nom }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left chiffres">
        <thead className="text-sm text-doux border-b border-trait">
          <tr>{[premier, 'CB', 'Gagnés', 'Perdus', 'Remb.', 'Réussite', 'ROI', 'Gain net'].map((h, k) => <th key={h} className={`font-semibold px-3 py-3 whitespace-nowrap ${k ? 'text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {lignes.map(l => (
            <tr key={l.nom} className="border-b border-trait/60 last:border-0 hover:bg-releve transition-colors">
              <td className="px-3 py-3 font-semibold whitespace-nowrap">{nom(l)}</td>
              {[l.total, l.gagnes, l.perdus, l.rembourses, pourcent(l.reussite), pourcent(l.roi, true)].map((v, k) => <td key={k} className="px-3 py-3 text-right whitespace-nowrap">{v}</td>)}
              <td className={`px-3 py-3 text-right font-semibold whitespace-nowrap ${l.net > 0 ? 'text-gain' : l.net < 0 ? 'text-perte' : ''}`}>{euros(l.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const moisComplet = (l) => new Date(`${l.nom}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long' });
