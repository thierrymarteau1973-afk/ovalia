/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#09090B',
          900: '#0E0E10',
          850: '#141418',
          800: '#18181B',
          750: '#1F1F23',
          700: '#26262C',
        },
        electric: {
          400: '#38BDF8',
          500: '#00A8FF',
          600: '#0082CC',
        },
        oval: {
          yellow: '#FFD600',
          gold: '#F5C400',
        },
      },
      boxShadow: {
        electric: '0 0 24px -4px rgba(0, 168, 255, 0.45)',
        yellow: '0 0 24px -4px rgba(255, 214, 0, 0.40)',
        twitch: '0 6px 24px rgba(0, 0, 0, 0.55)',
      },
      keyframes: {
        ticker: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        flapDown: {
          '0%': { transform: 'rotateX(0deg)' },
          '50%': { transform: 'rotateX(-90deg)' },
          '100%': { transform: 'rotateX(0deg)' },
        },
      },
      animation: {
        ticker: 'ticker 55s linear infinite',
        'flap-down': 'flapDown 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
