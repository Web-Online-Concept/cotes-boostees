import Link from 'next/link';

export function Attente() {
  return <div className="max-w-7xl mx-auto px-4 py-16 space-y-4" role="status" aria-label="Chargement des résultats">
    {[1, 2, 3].map(i => <div key={i} className="panneau h-24 animate-pulse" />)}
  </div>;
}
export function Erreur() {
  return <p className="panneau p-8 text-center text-doux">Les résultats ne se chargent pas pour le moment. Recharge la page dans quelques instants.</p>;
}
export function SaisonVide({ annee }) {
  return (
    <div className="panneau p-8 lg:p-14 text-center">
      <p className="titre text-4xl lg:text-6xl">La saison {annee} attend sa <span className="text-eclair">première cote</span></p>
      <p className="text-doux text-lg mt-4 max-w-xl mx-auto">Dès qu'une cote boostée est publiée sur le canal, elle apparaît ici avec son résultat et son gain.</p>
      <Link href="/historiques" className="bouton mt-8">Voir les saisons passées</Link>
    </div>
  );
}
