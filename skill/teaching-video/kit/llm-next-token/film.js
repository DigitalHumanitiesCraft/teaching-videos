// First film of the series „How LLMs Work“. One scene serves both languages.
import { LEAD_IN, CREDITS, AI, title, credits } from '/studio/dhcraft.js';
import { tr } from '/studio/lang.js';
import { scene } from './scene.js';

const SERIES = tr('How LLMs Work 1', 'Wie LLMs funktionieren 1'), TITLE = tr(['Predicting', 'the Next Token'], ['Das nächste Token', 'vorhersagen']);
// The makers of this example. In a film of your own, delete this and import MAKERS from /studio/dhcraft.js, which takes them from brand.js.
const MAKERS = [['Video', 'Christopher Pollin, Digital Humanities Craft', tr('made with Claude Opus 5.6 in Claude Code', 'erstellt mit Claude Opus 5.6 in Claude Code')], [tr('Voice', 'Stimme'), tr('AI clone of Christopher Pollin’s voice', 'KI-Klon der Stimme von Christopher Pollin'), tr('made with ElevenLabs', 'erstellt mit ElevenLabs')], [tr('Licence', 'Lizenz'), 'CC BY 4.0']];

export const film = {
  type: 'tutorial', style: 'dhcraft', recorded: false, lead: LEAD_IN, ai: AI,
  build: ({ L, total }) => {
    const end = total + CREDITS, { draw } = scene({ L });
    return { end, images: {}, credits: total - 0.6, scenes: [{ from: 0, to: end, draw(t, kit) {
      draw(t, kit);
      title(t, kit, { series: SERIES, text: TITLE[0] });
      title(t, { ...kit, images: {} }, { series: '', text: TITLE[1], y: 380 }); // the title is too wide for one line of the kit
      credits(t, kit, total - 0.6, [[tr('Message', 'Nachricht'), tr('Example written for this film', 'Beispiel für diesen Film'), tr('Tokens and numbers measured with Ternary Bonsai 2 27B', 'Tokens und Zahlen gemessen mit Ternary Bonsai 2 27B')], ...MAKERS]);
    } }] };
  },
};
