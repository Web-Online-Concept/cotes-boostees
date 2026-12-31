import Texte from '../components/Texte';

const mail = <a href="mailto:web.online.concept@gmail.com">web.online.concept@gmail.com</a>;

export default function Confidentialite() {
  return (
    <Texte titre="Confidentialité" chemin="/politique-confidentialite" description="Politique de confidentialité de Cotes-Boostées.com."
      sections={[
        ['Un site en lecture seule', "La consultation du site ne demande ni compte, ni inscription, ni paiement. Aucun formulaire ne collecte de données sur les visiteurs."],
        ['Cookies', "Aucun cookie publicitaire ou de mesure d'audience n'est déposé. Un seul cookie technique existe : il sert à la connexion de l'administrateur."],
        ['Données techniques', "Notre hébergeur, Vercel Inc., traite les données de connexion nécessaires au fonctionnement et à la sécurité du site, comme l'adresse IP."],
        ['Publication des cotes', "Les cotes boostées sont envoyées par les membres dans un groupe Telegram privé. Le site en enregistre le bookmaker, le match, le pari, la cote, la mise et le résultat. L'identité des membres n'est ni enregistrée ni affichée. Les messages sont lus par un service d'intelligence artificielle fourni par Anthropic."],
        ['Anciens abonnés', <>Le service d'abonnement est terminé. Toute personne qui s'était inscrite peut demander l'accès à ses données ou leur suppression à {mail}.</>],
        ['Vos droits', <>Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement et d'opposition, à exercer à {mail}. Vous pouvez aussi saisir la CNIL (cnil.fr).</>],
      ]} />
  );
}
