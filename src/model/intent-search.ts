// Finding things in a person's own words, as GLIDE's "What do you want to do?"
// does (its dev/ui/tipSearch.js): each thing has keywords (words and phrases,
// symbols included) and a title. A search matches whole words, never part of
// one ("how" is not "howto"), except the word still being typed ("touchp…");
// a plural is its singular ("layers", "layer"); the filler people type around
// what they mean ("how to …", "my keyboard") is left out; a symbol (€, ä)
// counts on its own. Best first: a keyword counts more than a word of the
// title, a whole phrase more again, and a thing far behind the best is left
// out. Pure.

const FILLER = new Set([
  "a", "an", "the", "my", "me", "i", "it", "its", "this", "that", "is", "are", "be", "can", "do", "does", "how", "to",
  "what", "where", "which", "want", "need", "in", "on", "of", "for", "with", "and", "or", "from", "into", "by", "at",
  "use", "using", "make", "get", "let", "so",
  // "keyboard" fits nearly every search here, so it tells things apart least.
  "keyboard", "keyboards",
]);
const KEYWORD = 2;
const TITLE = 1;
const PREFIX = 1;

const singular = (word: string): string => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);

/** A text's search words: lower case, filler and single letters left out, singular. */
export function searchWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[-_]/g, " ")
    .split(/[\s,.;:!?()[\]{}"'“”‘’/\\|…]+/)
    .filter((word) => word && !FILLER.has(word) && !/^[a-z]$/.test(word))
    .map(singular);
}

export interface Searchable {
  keywords: readonly string[];
  title: string;
}

function scoreOf(item: Searchable, asked: readonly string[], typing: string): number {
  const phrases = item.keywords.map(searchWords).filter((phrase) => phrase.length > 0);
  const keywordWords = new Set(phrases.flat());
  const titleWords = new Set(searchWords(item.title));
  let score = 0;
  for (const word of asked) score += keywordWords.has(word) ? KEYWORD : titleWords.has(word) ? TITLE : 0;
  for (const phrase of phrases) if (phrase.length > 1 && phrase.every((word) => asked.includes(word))) score += phrase.length;
  if (typing.length >= 3 && !keywordWords.has(typing) && !titleWords.has(typing) && [...keywordWords, ...titleWords].some((word) => word.startsWith(typing))) {
    score += PREFIX;
  }
  return score;
}

/** The items that match a search, best first; none for an empty search. */
export function searchByIntent<T extends Searchable>(items: readonly T[], query: string): T[] {
  const asked = [...new Set(searchWords(query))];
  if (asked.length === 0) return [];
  const typing = /\s$/.test(query) ? "" : asked[asked.length - 1];
  const scored = items.map((item) => ({ item, score: scoreOf(item, asked, typing) })).filter(({ score }) => score > 0);
  const best = Math.max(0, ...scored.map(({ score }) => score));
  return scored
    .filter(({ score }) => score * 2 >= best)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}
