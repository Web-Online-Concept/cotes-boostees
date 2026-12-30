import Link from 'next/link';
import Texte from '../components/Texte';

const mail = <a href="mailto:web.online.concept@gmail.com">web.online.concept@gmail.com</a>;

export default function MentionsLegales() {
  return (
    <Texte titre="Mentions légales" chemin="/mentions-legales" description="Éditeur, hébergement et conditions d'utilisation de Cotes-Boostées.com."
      sections={[
        ['Éditeur du site', <>Le site www.cotes-boostees.com est édité par Web Online Concept, auto-entreprise, domiciliée rue Paul Estival, 31200 Toulouse. Contact : {mail}.</>, 'Numéro SIRET (RCS) : 510 583 800.', 'Directeur de la publication : Florent R.'],
        ['Hébergement', "Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.", "Le code source est hébergé par GitHub Inc., 88 Colin P Kelly Jr St, San Francisco, CA 94107, États-Unis.", 'Le nom de domaine est enregistré chez GoDaddy, 14455 N Hayden Rd, Scottsdale, AZ 85260, États-Unis.'],
        ['Objet du site', "Ce site publie, à titre informatif, les résultats de cotes boostées proposées par des bookmakers français, avec le calcul des gains et des pertes avec 10 € par pari sauf exception. Il ne vend rien, ne propose aucun abonnement et ne prend aucun pari."],
        ['Responsabilité', "Les informations publiées ne constituent ni un conseil ni une incitation à parier. Les résultats passés ne préjugent pas des résultats futurs. Les paris sportifs comportent un risque de perte totale des mises et relèvent de la seule responsabilité de chacun. Ils sont interdits aux moins de 18 ans.", "Le site n'est affilié à aucun bookmaker. Les marques et logos cités appartiennent à leurs propriétaires."],
        ['Propriété intellectuelle', "Les textes, le logo et la présentation du site sont protégés par le droit de la propriété intellectuelle. Toute reproduction sans autorisation préalable est interdite."],
        ['Données personnelles', <>Voir la <Link href="/politique-confidentialite">politique de confidentialité</Link>.</>],
        ['Litiges', 'Tout différend lié à l\'utilisation du site est soumis au droit français et aux tribunaux compétents de Toulouse (31).'],
      ]} />
  );
}
