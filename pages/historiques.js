import { useEffect, useState } from 'react';
import Layout, { EnTete } from '../components/Layout';
import Bilan from '../components/Bilan';
import ListeCB from '../components/ListeCB';
import { Attente, Erreur } from '../components/Etat';
import BandeauCanal from '../components/Canal';
import useSaison from '../components/useSaison';
import { saisonCourante } from '../lib/calculs';

export default function Historiques() {
  const [courante, setCourante] = useState(null);
  const [saisons, setSaisons] = useState([]);
  const [annee, setAnnee] = useState(null);
  useEffect(() => {
    const liste = [];
    for (let a = saisonCourante() - 1; a >= 2026; a--) liste.push(a);
    setCourante(saisonCourante());
    setSaisons(liste);
    setAnnee(liste[0]);
  }, []);
  const { paris, charge, erreur } = useSaison(annee);
  // La saison en cours s'ajoute des sa premiere CB
  const enCours = useSaison(courante);
  const choix = enCours.paris.length ? [courante, ...saisons] : saisons;

  return (
    <Layout page="historiques" chemin="/historiques" titre="Historiques des saisons | Cotes-Boostées.com"
      description="Toutes les saisons de cotes boostées : bilan complet, gains et pertes, détail de chaque pari.">
      <EnTete titre="Historiques">Toutes les saisons, avec leur bilan et chaque pari en détail.</EnTete>
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-wrap items-stretch gap-3 mb-10" role="group" aria-label="Choisir une saison">
          {choix.map(a => (
            <button key={a} onClick={() => setAnnee(a)} aria-pressed={a === annee}
              className={`titre text-4xl lg:text-5xl px-6 py-3 -skew-x-6 border transition-colors ${a === annee ? 'bg-eclair text-nuit border-eclair' : 'bg-panneau border-trait hover:border-eclair'}`}>{a}{a === courante && <span className="block font-sans not-italic normal-case tracking-normal text-sm font-semibold mt-1">en cours</span>}</button>
          ))}
        </div>
      </div>
      {!charge ? <Attente /> : (
        <div className="max-w-7xl mx-auto px-4">
          {erreur ? <Erreur /> : !paris.length ? <p className="panneau p-8 text-center text-doux">Aucun résultat enregistré pour cette saison.</p> : (
            <>
              <Bilan key={annee} paris={paris} />
              <h2 className="titre text-4xl mt-14 mb-5">Tous les paris {annee}</h2>
              <ListeCB key={`l${annee}`} paris={paris} />
            </>
          )}
        </div>
      )}
      <BandeauCanal />
    </Layout>
  );
}
