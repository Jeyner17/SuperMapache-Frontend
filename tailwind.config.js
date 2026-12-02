// Los colores de marca salen de variables CSS (ver src/shared/utils/branding.js)
// para que el administrador pueda cambiarlos desde Configuración.
const brandScale = (name) =>
  Object.fromEntries(
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((shade) => [
      shade,
      `rgb(var(--color-${name}-${shade}) / <alpha-value>)`,
    ]),
  );

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: brandScale('primary'),
        secondary: brandScale('secondary'),
        dark: {
          bg: '#1a1d2e',
          card: '#252937',
          hover: '#2d3142',
          border: '#3d4152',
          text: '#e4e7eb',
        },
        light: {
          bg: '#f8f9fa',
          card: '#ffffff',
          hover: '#f1f3f5',
          border: '#e9ecef',
          text: '#212529',
        },
      },
    },
  },
  plugins: [],
}
