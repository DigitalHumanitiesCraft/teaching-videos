// The look of Digital Humanities Craft, see dhcraft.js. Colours and fonts come from brand-assets/web/design.md. IBM Plex Mono
// stands for the typed letter and the code alike, because it descends from the types of a typewriter.
export const look = {
  ground: ['#b9c0be', '#a9b0ae'], ink: '#1e2749', quiet: '#576078', accent: '#8a4fa3', plate: '#fdfcf8',
  title: 'Sora, sans-serif', titleWeight: 600, text: '"Instrument Sans", sans-serif', mono: '"IBM Plex Mono", monospace',
  fonts: [['Sora', '/studio/fonts/sora-latin-600-normal.woff2', '600'], ['Instrument Sans', '/studio/fonts/instrument-sans-latin-400-normal.woff2', '400'], ['Instrument Sans', '/studio/fonts/instrument-sans-latin-600-normal.woff2', '600'],
    ...['400', '500', '600'].map((w) => ['IBM Plex Mono', `/studio/fonts/ibm-plex-mono-latin-${w}-normal.woff2`, w])],
  radius: 10, shadow: 'rgba(22,29,56,.34)',
  paper: { ambient: 0.62, power: 0.86, relief: 1.7, warm: [1.1, 1.0, 0.88], cool: [0.9, 0.96, 1.06] },
};
