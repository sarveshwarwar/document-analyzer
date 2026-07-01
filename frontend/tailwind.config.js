/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        notion: {
          bg: '#ffffff',
          'bg-dark': '#191919',
          sidebar: '#f7f7f5',
          'sidebar-dark': '#202020',
          text: '#37352f',
          'text-dark': '#e6e6e6',
          accent: '#2eaadc',
          border: '#e9e9e7',
          'border-dark': '#2f2f2f',
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
