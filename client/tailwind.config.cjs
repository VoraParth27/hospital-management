/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    screens: {
      xs: '420px',
      ...require('tailwindcss/defaultTheme').screens,
    },
    extend: {
      colors: {
        // KrushnamCare logo palette
        brand: {
          navy:  '#12337a',
          blue:  '#1d4f9f',
          sky:   '#e8f0fb',
          green: '#3b8a3a',
          leaf:  '#e9f5e8',
          gold:  '#c9a24b',
          cream: '#fbf7ee',
        },
        primary: {
          50:  '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63',
        },
      },
      fontFamily: {
        sans:    ['Plus Jakarta Sans', 'sans-serif'],
        display: ['Sora', 'sans-serif'],
      },
      animation: {
        'fade-in':    'fadeIn 0.5s ease-in-out',
        'slide-up':   'slideUp 0.6s ease-out',
        'float':      'float 3s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:    { from: { opacity: 0 },                              to: { opacity: 1 }                              },
        slideUp:   { from: { opacity: 0, transform: 'translateY(30px)'},to: { opacity: 1, transform: 'translateY(0)' } },
        float:     { '0%,100%': { transform: 'translateY(0)' },        '50%': { transform: 'translateY(-10px)' }       },
        pulseSoft: { '0%,100%': { opacity: 1 },                        '50%': { opacity: 0.7 }                         },
      },
    },
  },
  plugins: [],
};