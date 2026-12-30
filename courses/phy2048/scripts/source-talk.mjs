/**
 * What a student reads teaches the physics. What a textbook prints, how it rounds and whether an answer
 * still grades are notes for the author. They belong in PROVENANCE.md and in the bank's cases.
 */
const TALK = [
  /\b(the|text)\s?book(’s|')?s? (prints|rounds|uses|takes|writes|leaves|gives|states|adds|answers?|examples?|figures?|solves|models?|calls|says)\b/i,
  /\b(the )?(text)?book prints\b/i,
  /\bbook(’s|'s) (?!pull\b|weight\b)/i,
  /\bprint(s|ed)\b/i,
  /\bthe section (prints|says|states|calls|describes|gives|uses|does|writes)\b/i,
  /\b(still|both|also|not) grades?\b/i,
  /\bSection 1\d\.\d\b/,
];
/** The first phrase in `text` that talks about the source, or ''. */
export const sourceTalk = (text) => TALK.map((re) => String(text ?? '').match(re)?.[0]).find(Boolean) || '';
