import { useEffect, useState } from 'react';
import Layout, { EnTete } from '../components/Layout';
import Bilan from '../components/Bilan';
import { Attente, Erreur, SaisonVide } from '../components/Etat';
import BandeauCanal from '../components/Canal';
import useSaison from '../components/useSaison';
import { saisonCourante } from '../lib/calculs';

export default function Page() {
  const [annee, setAnnee] = useState(null);
  useEffect(() => setAnnee(saisonCourante()), []);
  const { paris, charge, erreur } = useSaison(annee, { direct: true });
  const vide = !paris.some(p => p.statut !== 'En Attente');
  return (
    <Layout page="stats" chemin="/stats" titre="Statistiques des cotes boostées | Cotes-Boostées.com" description="Le bilan de la saison en cours, calculé avec 10 € par pari sauf exception.">
      <EnTete titre={<>Statistiques <span className="text-eclair">{annee}</span></>}>Le bilan de la saison en cours, calculé avec 10&nbsp;€ par pari sauf exception.</EnTete>
      {!charge ? <Attente /> : (
        <div className="max-w-7xl mx-auto px-4">
          {erreur ? <Erreur /> : vide ? <SaisonVide annee={annee} /> : <Bilan paris={paris} />}
        </div>
      )}
      <BandeauCanal />
    </Layout>
  );
}
