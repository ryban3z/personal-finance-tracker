/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          0: '#F7F6F3',
          1: '#FFFFFF',
          2: '#F0EFEB',
          3: '#E6E5E0',
        },
        accent: {
          gold: '#8C6415',
          'gold-light': '#D4A853',
          sage: '#2D7D3F',
          rose: '#C04040',
        },
        ink: {
          1: '#1A1A1E',
          2: '#4B4B55',
          3: '#76767F',
          4: '#A3A3AB',
        },
        rule: '#DEDDD8',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'fade-in': 'fade-in 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};
