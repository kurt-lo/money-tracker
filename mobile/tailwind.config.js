/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#10302A',
        muted: '#3F5C55',
        accent: '#0B6B54',
        glass: 'rgba(255, 255, 255, 0.58)',
        'glass-edge': 'rgba(255, 255, 255, 0.95)',
      },
      // Android needs one font file per weight, so weights are separate families.
      fontFamily: {
        body: ['Onest_400Regular'],
        medium: ['Onest_500Medium'],
        semibold: ['Onest_600SemiBold'],
        bold: ['Onest_700Bold'],
      },
    },
  },
  plugins: [],
};
