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
        danger: '#9B2C1F',
        glass: 'rgba(255, 255, 255, 0.58)',
        bar: 'rgba(244, 252, 249, 0.94)',
        'glass-edge': 'rgba(255, 255, 255, 0.95)',
      },
      // Android needs one font file per weight, so weights are separate families.
      // The names avoid font-bold and similar, which also set a weight and make Android drop the font.
      fontFamily: {
        body: ['Onest_400Regular'],
        'body-medium': ['Onest_500Medium'],
        'body-semibold': ['Onest_600SemiBold'],
        'body-bold': ['Onest_700Bold'],
      },
    },
  },
  plugins: [],
};
