/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          green: {
            50: '#edfcf2',
            100: '#d4f8de',
            200: '#aaf0bf',
            300: '#71e39a',
            400: '#3bd072',
            500: '#1ab553',
            600: '#10923f',
            700: '#0e7435',
            800: '#0f5c2d',
            900: '#0e4c28',
            950: '#032b12',
          },
          orange: {
            50: '#fff5ed',
            100: '#ffe8d4',
            200: '#ffcda8',
            300: '#ffaa70',
            400: '#ff7838',
            500: '#fe5411',
            600: '#f03a07',
            700: '#c72a08',
            800: '#9e230e',
            900: '#7f2010',
            950: '#450b04',
          },
        },
      },
    },
  },
  plugins: [],
};
