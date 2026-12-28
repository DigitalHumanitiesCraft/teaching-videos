// First film of the series „Web Development“. It needs no knowledge of the web and shows no tool but a browser.
import { LEAD_IN, CREDITS, AI, title, credits } from '/studio/dhcraft.js';
import { tr } from '/studio/lang.js';
import { page } from './scene.js';

// The makers of this example. In a film of your own, delete this and import MAKERS from /studio/dhcraft.js, which takes them from brand.js.
const MAKERS = [['Video', 'Christopher Pollin, Digital Humanities Craft', tr('made with Claude Opus 5.6 in Claude Code', 'erstellt mit Claude Opus 5.6 in Claude Code')], [tr('Voice', 'Stimme'), tr('AI clone of Christopher Pollin’s voice', 'KI-Klon der Stimme von Christopher Pollin'), tr('made with ElevenLabs', 'erstellt mit ElevenLabs')], [tr('Licence', 'Lizenz'), 'CC BY 4.0']];

export const film = {
  type: 'tutorial', style: 'dhcraft', recorded: false, lead: LEAD_IN, ai: AI,
  build: ({ L, total }) => {
    const end = total + CREDITS, { images, prepare, draw } = page({ L });
    return { end, images: { ...images }, prepare, credits: total - 0.6, scenes: [{ from: 0, to: end, draw(t, kit) {
      draw(t, kit); title(t, kit, { series: tr('Web Development 1', 'Webentwicklung 1'), text: tr('A Page in HTML', 'Eine Seite in HTML') });
      credits(t, kit, total - 0.6, [[tr('Letter', 'Brief'), tr('Stefan Zweig to Anna Meingast, 4 January 1935', 'Stefan Zweig an Anna Meingast, 4. Jänner 1935'), 'Stefan Zweig Digital, Literaturarchiv Salzburg, CC BY 4.0'], ...MAKERS]);
    } }] };
  },
};
