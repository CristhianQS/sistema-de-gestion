/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // Texto: sans humanista, legible en formularios y tablas
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Títulos: serif institucional (universidad, no plantilla de startup)
        display: ['"Source Serif 4"', 'Georgia', 'ui-serif', 'serif'],
      },
      colors: {
        // Azul institucional UPeU Juliaca: #003366 = brand-900.
        // Rojo, verde y ámbar se reservan para estados (error, éxito, pendiente).
        brand: {
          50: '#eef3f8',
          100: '#d9e3ee',
          200: '#b3c6dc',
          300: '#8aa6c6',
          400: '#5b80a9',
          500: '#3a6492',
          600: '#22507f',
          700: '#144373',
          800: '#0b3a6a',
          900: '#003366',
          950: '#00213f',
        },
        // Dorado de acento: solo para detalles (línea del encabezado, elemento activo)
        accent: '#e0a526',
        // Fondo cálido de las páginas
        paper: '#f6f5f1',
      },
      // Esquinas discretas: nada de "píldoras" ni tarjetas infladas
      borderRadius: {
        sm: '2px',
        DEFAULT: '3px',
        md: '4px',
        lg: '5px',
        xl: '6px',
        '2xl': '6px',
        '3xl': '8px',
      },
      // Sombras mínimas: la separación la dan los bordes
      boxShadow: {
        sm: '0 1px 1px rgb(15 23 42 / 0.05)',
        DEFAULT: '0 1px 2px rgb(15 23 42 / 0.08)',
        md: '0 2px 4px rgb(15 23 42 / 0.08)',
        lg: '0 4px 10px rgb(15 23 42 / 0.10)',
        xl: '0 8px 20px rgb(15 23 42 / 0.12)',
        '2xl': '0 12px 28px rgb(15 23 42 / 0.16)',
      },
    },
  },
  plugins: [],
}
