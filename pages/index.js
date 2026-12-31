import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Flame, Zap } from 'lucide-react';
import Layout from '../components/Layout';
import Hero from '../components/Hero';
import Bandeau from '../components/Bandeau';
import Bookmaker from '../components/Bookmaker';
import Classement from '../components/Classement';
import Derniers from '../components/Derniers';
import { EcranCanal } from '../components/Canal';
import Defilement, { Ecran } from '../components/Ecrans';
import SceneCanal from '../components/SceneCanal';
import { BarresMois, Courbe } from '../components/Graphiques';
import { Apparait, Compteur } from '../components/Mouvement';
import useSaison from '../components/useSaison';
import { bilan, cote, euros, gainNet, pourcent, saisonCourante } from '../lib/calculs';

const nomMois = (m) => new Date(`${m}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long' });

function Titre({ children, lien, href }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-5 lg:mb-8">
      <h2 className="titre text-[clamp(2.3rem,11vw,3rem)] lg:text-7xl">{children}</h2>
      {href && <Link href={href} className="inline-flex items-center gap-2 max-lg:py-2 font-semibold text-eclair hover:gap-4 transition-all">{lien} <ArrowRight className="w-5 h-5" aria-hidden="true" /></Link>}
    </div>
  );
}

function Anneau({ taux, gagnes, perdus }) {
  return (
    <Apparait className="relative w-36 lg:w-52 shrink-0 lg:mx-auto">
      <svg viewBox="0 0 120 120" className="-rotate-90 block" role="img" aria-label={`${pourcent(taux)} de réussite`}>
        <circle cx="60" cy="60" r="50" fill="none" stroke="#ff7a8b" strokeOpacity=".35" strokeWidth="11" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#35e08d" strokeWidth="11" pathLength="100" className="anneau" style={{ '--v': taux }} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <b className="titre text-3xl lg:text-4xl"><Compteur valeur={taux} format={n => pourcent(n)} /></b>
        <span className="text-doux text-sm mt-1">de réussite</span>
      </div>
      <p className="text-center text-sm text-doux mt-4 whitespace-nowrap max-lg:hidden">{gagnes} gagnée{gagnes > 1 && 's'}, {perdus} perdue{perdus > 1 && 's'}</p>
    </Apparait>
  );
}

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
  const r = b.records;
  const stats = repli ? '/historiques' : '/stats';

  return (
    <Layout page="home" chemin="/" titre="Cotes-Boostées.com | Résultats des cotes boostées, gains et pertes"
      description="Suivi public des cotes boostées jouées par notre canal : résultats, gains et pertes avec 10 € par pari sauf exception, statistiques par mois et par bookmaker.">
      <Defilement cle={`${affichee}-${paris.length}-${b.total}`} />
      <div className="ecran ecran-hero"><Hero b={b} annee={affichee || ''} /><Bandeau paris={paris} /></div>

      {b.total > 0 && (
        <>
          <Ecran className="pt-14 lg:pt-24">
            <Titre lien="Toutes les statistiques" href={stats}>Le score {affichee}</Titre>
            <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-3 gap-5">
              <div className="panneau min-w-0 lg:col-span-2 p-4 sm:p-7">
                <div className="flex sm:flex-wrap items-end justify-between gap-x-4 sm:gap-x-8 gap-y-3 mb-5 px-1">
                  <div><p className="text-doux">Gain net<span className="max-sm:hidden"> depuis le début de la saison</span></p><p className={`titre text-[clamp(2.4rem,11.5vw,3.75rem)] lg:text-7xl mt-2 ${b.net < 0 ? 'text-perte' : 'text-gain'}`}><Compteur valeur={b.net} format={euros} /></p></div>
                  <div className="text-right"><p className="text-doux">ROI</p><p className="titre text-3xl sm:text-4xl mt-1"><Compteur valeur={b.roi} format={n => pourcent(n, true)} /></p></div>
                </div>
                <Courbe points={b.courbe} />
              </div>
              <div className="panneau min-w-0 p-5 lg:p-7 flex lg:flex-col items-center lg:items-stretch lg:justify-center gap-6 lg:gap-7">
                <Anneau taux={b.reussite} gagnes={b.gagnes} perdus={b.perdus} />
                <dl className="flex-1 lg:flex-none grid lg:grid-cols-2 gap-3 lg:gap-4 lg:border-t border-trait lg:pt-6">
                  <div><dt className="text-doux text-sm">Cotes jouées</dt><dd className="titre text-3xl mt-1"><Compteur valeur={b.total} /></dd></div>
                  <div className="lg:hidden"><dt className="text-doux text-sm">Gagnées / perdues</dt><dd className="titre text-3xl mt-1">{b.gagnes} / {b.perdus}</dd></div>
                  <div><dt className="text-doux text-sm">Total misé</dt><dd className="titre text-3xl mt-1"><Compteur valeur={b.mises} format={n => `${Math.round(n).toLocaleString('fr-FR')} €`} /></dd></div>
                </dl>
              </div>
            </div>
          </Ecran>

          <EcranCanal />

          {r && (
            <Ecran className="mt-14 lg:mt-24 py-12 lg:py-16" fond={<div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1a34ff] to-[#e6002e]" aria-hidden="true"><div className="trame absolute inset-0 opacity-50" /></div>}>
              <h2 className="titre text-[clamp(2.3rem,11vw,3rem)] lg:text-7xl mb-7 lg:mb-9">Les records {affichee}</h2>
                <div className="grid md:grid-cols-3 gap-6 md:gap-5">
                  {[
                    [Zap, 'Plus gros gain', <Compteur key="a" valeur={gainNet(r.top)} format={euros} />, <span key="d" className="inline-flex flex-wrap items-center gap-x-3 gap-y-2"><Bookmaker nom={r.top.bookmaker} /> cote {cote(r.top.cote)}</span>],
                    [Flame, 'Plus longue série', <Compteur key="b" valeur={r.serie} />, `cote${r.serie > 1 ? 's gagnées' : ' gagnée'} d'affilée`],
                    [CalendarDays, 'Meilleur mois', <Compteur key="c" valeur={r.mois.net} format={euros} />, `en ${nomMois(r.mois.nom)}, sur ${r.mois.total} cotes`],
                  ].map(([Icone, n, v, d], k) => (
                    <Apparait key={n} retard={k * 0.12} className="border-l-4 border-eclair pl-5">
                      <p className="flex items-center gap-2 font-semibold"><Icone className="w-5 h-5 text-eclair" aria-hidden="true" />{n}</p>
                      <p className="titre text-5xl lg:text-7xl text-eclair mt-2 lg:mt-3">{v}</p><div className="mt-2 lg:mt-3">{d}</div>
                    </Apparait>
                  ))}
                </div>
              {b.mois.length > 1 && <div className="panneau mt-8 lg:mt-10 min-w-0 p-5 sm:p-7"><p className="titre text-3xl">Mois par mois</p><BarresMois mois={b.mois} /></div>}
            </Ecran>
          )}

          <Ecran className="pt-14 lg:pt-24">
            <Titre>Le classement des bookmakers</Titre>
            <Classement bookmakers={b.bookmakers} />
          </Ecran>


          <Ecran className="pt-14 lg:pt-24">
            <Titre lien="Tous les résultats" href={repli ? '/historiques' : '/resultats'}>Derniers résultats</Titre>
            <Derniers paris={paris} />
          </Ecran>
        </>
      )}

      <Ecran className="pt-14 lg:pt-28" contenu="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        <div>
          <h2 className="titre text-[clamp(2.3rem,11vw,3rem)] lg:text-7xl">C'est quoi, une cote boostée&nbsp;?</h2>
          <p className="text-lg text-doux mt-5">Une promotion&nbsp;: le bookmaker augmente la cote d'un pari précis, pendant un temps court et avec une mise limitée. À mise égale, un pari gagné rapporte plus.</p>
          <p className="text-lg text-doux mt-3">Reste à savoir si, sur une année entière, ça paie. C'est ce que ce site mesure, pari après pari.</p>
          <Apparait className="mt-8 space-y-6">
            {[['Cote normale', '1,78', '+7,80 €', 55.7, 'bg-bleu'], ['Cote boostée', '2,40', '+14,00 €', 100, 'bg-eclair']].map(([n, c, g, l, f], k) => (
              <div key={n}>
                <div className="flex justify-between items-end mb-2"><span>{n} <b className="titre text-2xl ml-1">{c}</b></span><b className="titre text-4xl">{g}</b></div>
                <div className="h-4 bg-panneau -skew-x-[20deg] overflow-hidden"><div className={`h-full ${f} jauge`} style={{ '--l': `${l}%`, '--retard': `${0.2 + k * 0.4}s` }} /></div>
              </div>
            ))}
            <p className="text-sm text-doux">Pour 10&nbsp;€ joués sur l'exemple Chelsea - Arsenal, si le pari est gagné.</p>
          </Apparait>
        </div>
        <div className="relative flex justify-center py-6">
          <img src="/images/cb_accueil_02.png" alt="" loading="lazy" className="absolute w-52 lg:w-64 rounded-xl rotate-[9deg] right-0 top-0 opacity-60" />
          <img src="/images/cb_accueil_01.png" alt="" loading="lazy" className="absolute w-52 lg:w-64 rounded-xl -rotate-[9deg] left-0 bottom-0 opacity-60" />
          <img src="/images/cb_accueil_03.png" alt="Exemple de cote boostée sur Chelsea - Arsenal, passée de 1,78 à 2,40" width="300" height="250" loading="lazy" className="relative flotte w-[300px] rounded-xl border-2 border-eclair shadow-2xl" />
        </div>
      </Ecran>

      <Ecran className="pt-14 lg:pt-28">
        <Titre>Du canal au compteur</Titre>
        <SceneCanal />
      </Ecran>
    </Layout>
  );
}
