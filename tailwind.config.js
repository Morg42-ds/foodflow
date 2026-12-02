/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sage: {
          50:  '#f4f7f4',
          100: '#e6ede7',
          200: '#cddcd0',
          300: '#a8c4ad',
          400: '#7da687',
          500: '#5a8a66',
          600: '#4a7c59',
          700: '#3a6145',
          800: '#304e39',
          900: '#284030',
        },
        cream: {
          50:  '#faf9f6',
          100: '#f5f2ec',
          200: '#ede7db',
          300: '#e0d6c3',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
