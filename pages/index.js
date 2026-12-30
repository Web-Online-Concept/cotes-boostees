import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Layout from '../components/Layout';
import Hero from '../components/Hero';
import Bandeau from '../components/Bandeau';
import { Score } from '../components/Bilan';
import { Courbe } from '../components/Graphiques';
import { Apparait } from '../components/Mouvement';
import useSaison from '../components/useSaison';
import { bilan, saisonCourante } from '../lib/calculs';

const ETAPES = [
  ['Un membre publie', 'La capture de la cote boostée arrive sur le canal Telegram.'],
  ['Le site la lit', "Bookmaker, match, pari et cote sont relevés automatiquement sur l'image."],
  ['Le match se joue', 'À la fin, le membre ajoute le résultat\u00a0: gagné, perdu ou remboursé.'],
  ['Le solde bouge', 'Gain ou perte sur 10\u00a0€, et toutes les statistiques suivent.'],
];

export default function Accueil() {
  const [annee, setAnnee] = useState(null);
  useEffect(() => setAnnee(saisonCourante()), []);
  const actuelle = useSaison(annee, { direct: true });
  // Tant que la saison en cours n'a aucun resultat, on montre la precedente
  const repli = actuelle.charge && !actuelle.paris.some(p => p.statut !== 'En Attente');
  const passee = useSaison(repli && annee ? annee - 1 : null);
  const affichee = repli ? annee - 1 : annee;
  const paris = repli ? passee.paris : actuelle.paris;
  const b = useMemo(() => bilan(paris), [paris]);
  const vedettes = useMemo(() => paris.filter(p => p.cote), [paris]);

  return (
    <Layout page="home" chemin="/" titre="Cotes-Boostées.com | Résultats des cotes boostées, gains et pertes"
      description="Suivi public des cotes boostées jouées par notre canal : résultats, gains et pertes sur une mise fixe de 10 €, statistiques par mois et par bookmaker.">
      <Hero paris={vedettes} annee={affichee || ''} />
      <Bandeau paris={paris} />

      {b.total > 0 && (
        <section className="max-w-7xl mx-auto px-4 pt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
            <h2 className="titre text-5xl lg:text-7xl">Le score {affichee}</h2>
            <Link href={repli ? '/historiques' : '/stats'} className="inline-flex items-center gap-2 font-semibold text-eclair hover:gap-4 transition-all">Toutes les statistiques <ArrowRight className="w-5 h-5" /></Link>
          </div>
          <Score b={b} />
          <div className="panneau p-3 sm:p-6 mt-6"><Courbe points={b.courbe} /></div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 pt-24 grid lg:grid-cols-[1fr_1.1fr] gap-10 items-center">
        <Apparait>
          <h2 className="titre text-5xl lg:text-7xl">C'est quoi, une cote boostée ?</h2>
          <p className="text-lg text-doux mt-5 max-w-xl">Une promotion : le bookmaker augmente la cote d'un pari précis, pendant quelques heures et avec une mise limitée. À mise égale, un pari gagné rapporte plus.</p>
          <p className="text-lg text-doux mt-3 max-w-xl">Reste à savoir si, sur une année entière, ça paie. C'est ce que ce site mesure, pari après pari.</p>
        </Apparait>
        <Apparait retard={0.15} className="panneau p-6 lg:p-8">
          <p className="text-doux">Exemple avec 10 € sur un pari gagné</p>
          {[['Cote normale', '1,80', '+8 €', 53, 'bg-bleu'], ['Cote boostée', '2,50', '+15 €', 100, 'bg-eclair']].map(([n, c, g, l, f], k) => (
            <div key={n} className="mt-6">
              <div className="flex justify-between items-end mb-2"><span>{n} <b className="titre text-2xl ml-1">{c}</b></span><b className="titre text-4xl">{g}</b></div>
              <div className="h-4 bg-nuit -skew-x-[20deg] overflow-hidden"><div className={`h-full ${f} jauge`} style={{ '--l': `${l}%`, '--retard': `${0.2 + k * 0.4}s` }} /></div>
            </div>
          ))}
        </Apparait>
      </section>

      <section className="max-w-7xl mx-auto px-4 pt-24">
        <h2 className="titre text-5xl lg:text-7xl mb-8">Du canal au compteur</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ETAPES.map(([t, d], k) => (
            <Apparait as="li" key={t} retard={k * 0.12}>
              <div className="panneau carte h-full p-6">
                <span className="titre text-6xl text-rouge" aria-hidden="true">{k + 1}</span>
                <h3 className="titre text-2xl mt-4">{t}</h3>
                <p className="text-doux mt-2">{d}</p>
              </div>
            </Apparait>
          ))}
        </ol>
      </section>

      <section className="pt-24" aria-label="Bookmakers suivis">
        <h2 className="titre text-5xl lg:text-7xl mb-8 max-w-7xl mx-auto px-4">Les bookmakers suivis</h2>
        <div className="overflow-hidden">
          <div className="defile" style={{ '--duree': '38s' }}>
            {[0, 1, 2, 3].map(serie => (
              <div key={serie} className="flex" aria-hidden={serie > 0 || undefined}>
                {[1, 2, 3, 4, 5, 6].map(n => <img key={n} src={`/images/books_accueil_0${n}.png`} alt={serie ? '' : `Bookmaker suivi ${n}`} width="180" height="150" loading="lazy" className="w-44 h-auto mr-4 rounded-md" />)}
              </div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
