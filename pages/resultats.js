import { useEffect, useState } from 'react';
import Layout, { EnTete } from '../components/Layout';
import ListeCB from '../components/ListeCB';
import { Attente, Erreur, SaisonVide } from '../components/Etat';
import BandeauCanal from '../components/Canal';
import useSaison from '../components/useSaison';
import { saisonCourante } from '../lib/calculs';

export default function Page() {
  const [annee, setAnnee] = useState(null);
  useEffect(() => setAnnee(saisonCourante()), []);
  const { paris, charge, erreur } = useSaison(annee, { direct: true });
  const vide = !paris.length;
  return (
    <Layout page="resultats" chemin="/resultats" titre="Résultats des cotes boostées | Cotes-Boostées.com" description="Toutes les cotes boostées de la saison, mises à jour depuis le canal.">
      <EnTete titre={<>Résultats <span className="text-eclair">{annee}</span></>}>Toutes les cotes boostées de la saison, mises à jour depuis le canal.</EnTete>
      {!charge ? <Attente /> : (
        <div className="max-w-7xl mx-auto px-4">
          {erreur ? <Erreur /> : vide ? <SaisonVide annee={annee} /> : <ListeCB paris={paris} />}
        </div>
      )}
      <BandeauCanal />
    </Layout>
  );
}
