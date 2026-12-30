module.exports = {
  content: ['./pages/**/*.js', './components/**/*.js'],
  theme: {
    extend: {
      colors: {
        nuit: '#0a0f2e', panneau: '#131a45', releve: '#1c2560', trait: '#2b3677',
        bleu: '#3f74ff', rouge: '#ff2e4c', eclair: '#ffe600',
        clair: '#f4f6ff', doux: '#aeb7e2', gain: '#35e08d', perte: '#ff7a8b', neutre: '#9db8ff',
      },
      fontFamily: { titre: ['"Barlow Condensed"', 'sans-serif'], sans: ['Barlow', 'sans-serif'] },
    },
  },
  plugins: [],
}
