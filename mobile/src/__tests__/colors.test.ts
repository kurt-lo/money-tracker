import colors from '@/components/colors.json';

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (over: string, under: string, amount: number) => `#${parts(over)
  .map((v, i) => Math.round(v * amount + parts(under)[i] * (1 - amount)).toString(16).padStart(2, '0'))
  .join('')}`;
function light(hex: string) {
  const [r, g, b] = parts(hex)
    .map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const { text, surface, page, panel, button, add, card, backCards } = colors;
const backgrounds = [page.from, page.to, panel.from, panel.to, surface.night, surface.well, surface.control];

test('text is readable on every background it is used on', () => {
  for (const color of [text.ink, text.muted, text.accent, text.danger]) {
    for (const background of backgrounds) expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
  }
});

test('text is readable along the whole gradient of buttons and cards', () => {
  for (const at of [0, 0.25, 0.5, 0.75, 1]) {
    expect(contrast(text['on-button'], mix(button.to, button.from, at))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text['on-button'], mix(card.to, card.from, at))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text['on-add'], mix(add.to, add.from, at))).toBeGreaterThanOrEqual(4.5);
  }
  for (const back of backCards) expect(contrast(text['on-button'], back)).toBeGreaterThanOrEqual(4.5);
});

test('label colors stand out in bars, icons and letters', () => {
  // Icons sit on a faint tile of their own color, as in LabelIcon.
  const tile = (color: string) => mix(color, panel.from, 0.1);
  for (const color of Object.values(colors.labels)) {
    expect(contrast(color, surface.well)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, tile(color))).toBeGreaterThanOrEqual(3);
  }
  for (const color of [...colors.ownLabels, text.accent]) expect(contrast(color, tile(color))).toBeGreaterThanOrEqual(4.5);
});
