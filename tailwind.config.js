/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // Fuente del sistema: en iPhone, iPad y Mac es SF Pro (la de iOS); en otros, Geist
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'Geist', 'system-ui', 'sans-serif'],
        display: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', 'Geist', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Paleta del sistema de iOS (modo claro). Cada familia de Tailwind usa su color de
        // sistema en el tono 500 y deriva los claros/oscuros: así todo el sistema usa colores de iOS.
        brand: {50: '#ebf4ff', 100: '#d6eaff', 200: '#add4ff', 300: '#7abaff', 400: '#3d9aff', 500: '#007aff', 600: '#006be0', 700: '#005abd', 800: '#004999', 900: '#003b7a', 950: '#002957'},
        blue: {50: '#ebf4ff', 100: '#d6eaff', 200: '#add4ff', 300: '#7abaff', 400: '#3d9aff', 500: '#007aff', 600: '#006be0', 700: '#005abd', 800: '#004999', 900: '#003b7a', 950: '#002957'},
        sky: {50: '#eff8fd', 100: '#def2fb', 200: '#bde5f7', 300: '#94d4f2', 400: '#63c1ec', 500: '#32ade6', 600: '#2c98ca', 700: '#2580aa', 800: '#1e688a', 900: '#18536e', 950: '#113b4e'},
        amber: {50: '#fff7eb', 100: '#ffeed6', 200: '#ffddad', 300: '#ffc87a', 400: '#ffae3d', 500: '#ff9500', 600: '#e08300', 700: '#bd6e00', 800: '#995900', 900: '#7a4800', 950: '#573300'},
        orange: {50: '#fff7eb', 100: '#ffeed6', 200: '#ffddad', 300: '#ffc87a', 400: '#ffae3d', 500: '#ff9500', 600: '#e08300', 700: '#bd6e00', 800: '#995900', 900: '#7a4800', 950: '#573300'},
        yellow: {50: '#fffbeb', 100: '#fff7d6', 200: '#ffefad', 300: '#ffe47a', 400: '#ffd83d', 500: '#ffcc00', 600: '#e0b400', 700: '#bd9700', 800: '#997a00', 900: '#7a6200', 950: '#574500'},
        emerald: {50: '#effbf2', 100: '#dff6e4', 200: '#beedca', 300: '#95e2a9', 400: '#65d481', 500: '#34c759', 600: '#2eaf4e', 700: '#269342', 800: '#1f7735', 900: '#19602b', 950: '#12441e'},
        green: {50: '#effbf2', 100: '#dff6e4', 200: '#beedca', 300: '#95e2a9', 400: '#65d481', 500: '#34c759', 600: '#2eaf4e', 700: '#269342', 800: '#1f7735', 900: '#19602b', 950: '#12441e'},
        teal: {50: '#eef9fb', 100: '#def2f6', 200: '#bde6ed', 300: '#93d6e2', 400: '#62c3d4', 500: '#30b0c7', 600: '#2a9baf', 700: '#248293', 800: '#1d6a77', 900: '#175460', 950: '#103c44'},
        red: {50: '#ffefee', 100: '#ffe0de', 200: '#ffc0bd', 300: '#ff9993', 400: '#ff6a62', 500: '#ff3b30', 600: '#e0342a', 700: '#bd2c24', 800: '#99231d', 900: '#7a1c17', 950: '#571410'},
        rose: {50: '#ffeef1', 100: '#ffdde4', 200: '#ffbcc9', 300: '#ff92a7', 400: '#ff5f7e', 500: '#ff2d55', 600: '#e0284b', 700: '#bd213f', 800: '#991b33', 900: '#7a1629', 950: '#570f1d'},
        indigo: {50: '#f2f1fc', 100: '#e4e4f8', 200: '#cac9f2', 300: '#a8a7ea', 400: '#807fe0', 500: '#5856d6', 600: '#4d4cbc', 700: '#41409e', 800: '#353480', 900: '#2a2967', 950: '#1e1d49'},
        purple: {50: '#f9f1fc', 100: '#f2e3fa', 200: '#e5c8f4', 300: '#d5a5ee', 400: '#c27ce6', 500: '#af52de', 600: '#9a48c3', 700: '#823da4', 800: '#693185', 900: '#54276b', 950: '#3c1c4b'},
        slate: {50: '#f2f2f7', 100: '#e5e5ea', 200: '#d1d1d6', 300: '#c7c7cc', 400: '#aeaeb2', 500: '#8e8e93', 600: '#636366', 700: '#48484a', 800: '#3a3a3c', 900: '#1c1c1e', 950: '#0b0b0c'},
        gray: {50: '#f2f2f7', 100: '#e5e5ea', 200: '#d1d1d6', 300: '#c7c7cc', 400: '#aeaeb2', 500: '#8e8e93', 600: '#636366', 700: '#48484a', 800: '#3a3a3c', 900: '#1c1c1e', 950: '#0b0b0c'},
        zinc: {50: '#f2f2f7', 100: '#e5e5ea', 200: '#d1d1d6', 300: '#c7c7cc', 400: '#aeaeb2', 500: '#8e8e93', 600: '#636366', 700: '#48484a', 800: '#3a3a3c', 900: '#1c1c1e', 950: '#0b0b0c'},
        neutral: {50: '#f2f2f7', 100: '#e5e5ea', 200: '#d1d1d6', 300: '#c7c7cc', 400: '#aeaeb2', 500: '#8e8e93', 600: '#636366', 700: '#48484a', 800: '#3a3a3c', 900: '#1c1c1e', 950: '#0b0b0c'},
        // Dorado de acento: solo para detalles
        accent: '#e0a526',
        // Azul de acción de iOS (systemBlue)
        tint: { DEFAULT: '#007aff', hover: '#0062cc', soft: 'rgb(0 122 255 / 0.1)' },
        // Fondo agrupado claro de iOS (systemGroupedBackground)
        paper: '#f2f2f7',
        // Colores del sistema de iOS (modo claro) para íconos y estados
        ios: {
          blue: '#007aff',
          green: '#34c759',
          orange: '#ff9500',
          red: '#ff3b30',
          teal: '#30b0c7',
          indigo: '#5856d6',
          pink: '#ff2d55',
          brown: '#a2845e',
          yellow: '#ffcc00',
          purple: '#af52de',
          cyan: '#32ade6',
          mint: '#00c7be',
          gray: '#8e8e93',
          fill: 'rgb(118 118 128 / 0.12)',
          separator: 'rgb(60 60 67 / 0.18)',
          label2: 'rgb(60 60 67 / 0.6)',
        },
      },
      // Esquinas amplias como en iOS (tarjetas de 20–26 px, controles de 10–14 px)
      borderRadius: {
        sm: '6px',
        DEFAULT: '8px',
        md: '10px',
        lg: '14px',
        xl: '18px',
        '2xl': '22px',
        '3xl': '26px',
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
