const colors = require('./src/components/colors.json');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: { ...colors.text, ...colors.surface },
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
