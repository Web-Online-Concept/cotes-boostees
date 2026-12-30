module.exports = {
  reactStrictMode: true,
  async redirects() {
    return ['/abonnement', '/retour-paiement', '/cgv', '/contact', '/contact-confirmation', '/admin/abonnes'].map(source => ({ source, destination: '/', permanent: false }));
  },
}
