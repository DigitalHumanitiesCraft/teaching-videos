// A film may exist in several languages with one scene. speech.txt is its first language, speech.<lang>.txt another one with the
// same line names. `--lang=de` chooses it, and the results go to out/<film>-de/.
export const LANG = new URLSearchParams(location.search).get('lang') || '';
/** A text in the picture, in the language of the film. */
export const tr = (en, de) => (LANG === 'de' ? de : en);
