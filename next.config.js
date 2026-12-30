module.exports = {
  reactStrictMode: true,
  async redirects() {
    return ['/abonnement', '/retour-paiement'].map(source => ({ source, destination: '/', permanent: false }));
  },
}
