export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: '#1a1a1a', surface: '#242424', raised: '#333333', line: '#383838',
        ink: '#f3efec', muted: '#a3a3a3', accent: '#ef5350',
      },
      fontFamily: { sans: ['Poppins', 'system-ui', 'sans-serif'] },
    },
  },
};
