/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gundam: {
          blue: '#0066CC',
          red: '#CC0000',
          white: '#F5F5F5',
          dark: '#1a1a2e',
          gray: '#2d2d44',
          accent: '#00D4AA'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
