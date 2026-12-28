// How a film looks. Every style has the same fields, so a film can change its look without a change to its content.
export const styles = {
  archiv: {
    ground: ['#17212b', '#0b1016'], ink: '#f6efe0', quiet: '#a9b4bd', accent: '#f2a93b', onAccent: '#1b140a', plate: '#121a22',
    title: '"Palatino Linotype", Georgia, serif', titleWeight: 400, text: '"Segoe UI Variable Display", "Segoe UI", sans-serif',
    radius: 18, shadow: 'rgba(0,0,0,.6)', dim: '#0b1016', vignette: 0.45,
    paper: { ambient: 0.16, power: 1.0, relief: 3.2, warm: [1.14, 0.96, 0.76], cool: [0.62, 0.76, 1.1] },
  },
  // The look of Digital Humanities Craft, see dhcraft.js. Colours and fonts come from brand-assets/web/design.md. IBM Plex Mono
  // stands for the typed letter and the code alike, because it descends from the types of a typewriter.
  dhcraft: {
    full: true, ground: ['#b9c0be', '#a9b0ae'], ink: '#1e2749', quiet: '#576078', accent: '#8a4fa3', onAccent: '#ffffff', plate: '#fdfcf8',
    title: 'Sora, sans-serif', titleWeight: 600, text: '"Instrument Sans", sans-serif', mono: '"IBM Plex Mono", monospace',
    fonts: [['Sora', '/studio/fonts/sora-latin-600-normal.woff2', '600'], ['Instrument Sans', '/studio/fonts/instrument-sans-latin-400-normal.woff2', '400'], ['Instrument Sans', '/studio/fonts/instrument-sans-latin-600-normal.woff2', '600'],
      ...['400', '500', '600'].map((w) => ['IBM Plex Mono', `/studio/fonts/ibm-plex-mono-latin-${w}-normal.woff2`, w])],
    radius: 10, shadow: 'rgba(22,29,56,.34)', dim: '#fdfcf8', vignette: 0,
    paper: { ambient: 0.62, power: 0.86, relief: 1.7, warm: [1.1, 1.0, 0.88], cool: [0.9, 0.96, 1.06] },
  },
  klar: {
    ground: ['#f7f9fb', '#e3eaf0'], ink: '#12283a', quiet: '#536879', accent: '#d9480f', onAccent: '#ffffff', plate: '#ffffff',
    title: '"Segoe UI Variable Display", "Segoe UI", sans-serif', titleWeight: 600, text: '"Segoe UI Variable Display", "Segoe UI", sans-serif',
    radius: 10, shadow: 'rgba(25,50,75,.28)', dim: '#f2f6f9', vignette: 0,
    paper: { ambient: 0.62, power: 0.42, relief: 1.6, warm: [1.04, 1.0, 0.94], cool: [0.96, 0.99, 1.04] },
  },
};
