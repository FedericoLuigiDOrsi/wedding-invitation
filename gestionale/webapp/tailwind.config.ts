import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        olive: '#8B9E6A',
        salmon: '#EE9070',
        rose: '#D4788A',
        butter: '#EDD88A',
        linen: '#FDFAF5',
        moka: '#7A4A3A',
      },
      fontFamily: {
        serif: ['EB Garamond', 'Georgia', 'serif'],
        sans: ['Jost', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
