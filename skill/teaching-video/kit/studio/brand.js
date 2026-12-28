// Who makes the films. Fill this in before your first own film. It is the only file to change for your name and logo.
// Colours and fonts are those of Digital Humanities Craft. You may keep them, or add a look of your own in styles.js.
import { tr } from './lang.js'; // tr(English, German) for films in two languages
/** Address of the logo, for example '/images/logo.png' in this folder, or null for none. PNG, JPG or WebP, an SVG cannot be drawn. */
export const MARK = null;
/** Line below the logo in the credits. */
export const SITE = 'example.org';
/** Rows of the credits, [what, ...who]. The row „Voice“ is left out while a film has no voice. */
export const MAKERS = [['Video', 'Your name', 'made with your AI model and tool'], [tr('Voice', 'Stimme'), tr('AI clone of your voice', 'KI-Klon deiner Stimme'), 'made with your voice tool'], [tr('Licence', 'Lizenz'), 'CC BY 4.0']];
/** For a film with music: its row in the credits, and what the licence in the last row then leaves out. */
export const MUSIC = { row: [tr('Music', 'Musik'), 'Who made the music', 'and its licence'], except: tr('except the music', 'ausgenommen die Musik') };
