/**
 * The copy rules for every app screen, as data and one checker. tests/apps-copy.test.tsx runs
 * this over every registered screen and fixture. Text inside an element marked
 * data-reasoning="true" (the models' own words, replays only) is exempt.
 */

/** Words never used in app copy. Matched as whole words, case-insensitive, with simple endings. */
export const BANNED_WORDS: readonly string[] = [
  "arena", "battlefield", "lobby", "table", "seat", "human", "bot", "battle", "elo", "rating",
  "rank", "leaderboard", "climb", "live", "locked", "refresh", "clock",
];

/**
 * Removed sentences from the founder's 6 December 2026 round-two notes, and the placeholders the
 * notes reject. A screen that contains any of these fails. Fragments are matched case-insensitively
 * after collapsing whitespace and straightening quotes.
 */
export const DENIED_LINES: readonly string[] = [
  "Nothing here says which model is stronger",
  "Nobody has measured",
  "The only record that counts is yours",
  "Take as long as you like",
  "You can look back through the moves while you wait",
  "A claimed win does not count on your record",
  "It is not a loss",
  "Nothing is recorded for your side",
  "You know what you were thinking",
  "Nothing was recorded for this stretch of the game",
  "The tall marks on the strip below show where",
  "Playing at a steady pace",
  "This is not how long the model took",
  "These are counts of your own games",
  "They do not place you or the models in any order",
  "They are what it said, not the truth about the position",
  "read what they said they were thinking",
  "Nothing else is wrong",
  "The same steps make you an account",
  "costs real money",
  "Check for a missing @ or a stray space",
  "Nothing has changed. Try again",
  "open in your browser and bring you straight back",
  "We never ask for a phone number",
  "This account asks for them every time",
  "Good for 10 minutes",
  "It sends itself when the sixth digit lands",
  "They change every 30 seconds",
  "One page, then",
  "We made this one up",
  "Anyone can open your replays",
  "Only people who follow you",
  "You can change this per game",
  "Nothing is chosen for you",
  "Nothing for you to do until it answers",
  "Then read its excuses",
  "The position is from a real game",
  "it had an explanation for every move",
  "The model opens if you swap",
  "One game at a time; it stays open for seven days",
  "Every move the model makes needs a connection",
  "This is your record, not a measure of the model",
  "No excuses on file",
  "The games you played stay here, replays included",
  "The game server sleeps between games",
  "this costs you nothing",
  "This one is on us",
  "Board turned round",
  "Tap a marked square",
  "Tap the piece again to put it down",
  "Let go on a marked square",
  "The pawn has reached the far side",
  "One tap chooses and plays",
  "Keep waiting, or leave and come back",
  "The game stays open for seven days",
  "Deal with it",
  "The board takes no moves until you go back",
  "Nothing has been sent",
  "The position on the board is the last one confirmed",
  "Sign in again and you will be back on this position",
  "Writing up the result",
  "There is no taking it back",
  "Stays open for seven days",
  "Counts as a loss",
  "Tap a move to look at that position",
  "The game itself does not change",
  "It explained every step of the ending",
  "Nobody will hold it against you",
  "so the game was stopped",
  "usually within a minute",
  "We ask this once",
  "You can change your mind in Settings",
  "Tap a move to go there",
  "A quote mark means the model explained that move",
  "moved and said nothing",
  "Step forward to begin",
  "Replays you have already opened still work",
  "They are always ready",
  "It is a little unsettling",
  "The app itself deletes nothing",
  "Until you pick a theme",
  "Every theme uses the same pieces",
  "We ask once, after your first finished game",
  "Until then your phone has not been asked",
  "Alerts sent to your phone are not switched on yet",
  "We will not ask again",
  "the first screen always shows when it is your move",
  "it will be listed here",
  "A second code every time you sign in",
  "It reads the position and picks a move",
  "Slower turns",
];

export type CopyViolation = {
  readonly rule: "banned-word" | "em-dash" | "exclamation" | "placeholder" | "emoji" | "denied-line";
  readonly match: string;
  readonly text: string;
};

const bannedPattern = new RegExp(`\\b(?:${BANNED_WORDS.join("|")})(?:s|es|ed|ing|er|ers)?\\b`, "giu");
const emojiPattern = /(?![\u00A9\u00AE\u2122])\p{Extended_Pictographic}/u;
const normalise = (value: string) => value.replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"').replace(/\s+/gu, " ").trim().toLowerCase();
const deniedNormalised = DENIED_LINES.map(normalise);

/** Checks one piece of visible copy. Returns every violation found. */
export function findCopyViolations(text: string): CopyViolation[] {
  const out: CopyViolation[] = [];
  for (const match of text.matchAll(bannedPattern)) out.push({ rule: "banned-word", match: match[0], text });
  if (text.includes("\u2014")) out.push({ rule: "em-dash", match: "\u2014", text });
  if (text.includes("!")) out.push({ rule: "exclamation", match: "!", text });
  const bracket = text.match(/\[[^\]]*\]/u);
  if (bracket) out.push({ rule: "placeholder", match: bracket[0], text });
  const emoji = text.match(emojiPattern);
  if (emoji) out.push({ rule: "emoji", match: emoji[0], text });
  const plain = normalise(text);
  deniedNormalised.forEach((line, index) => {
    if (plain.includes(line)) out.push({ rule: "denied-line", match: DENIED_LINES[index] ?? line, text });
  });
  return out;
}

const voidElements = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const copyAttributes = ["aria-label", "aria-valuetext", "aria-description", "title", "alt", "placeholder", "value"];
const decode = (value: string) => value
  .replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&quot;/gu, '"').replace(/&#x27;|&#39;/gu, "'")
  .replace(/&#(\d+);/gu, (_, code: string) => String.fromCodePoint(Number(code))).replace(/&amp;/gu, "&");

/**
 * Collects the visible copy of server-rendered markup: text nodes and the attributes people hear
 * (aria-label, title, alt, placeholder, aria-valuetext). Skips everything inside
 * data-reasoning="true", <style> and <script>.
 */
export function collectCopy(html: string): string[] {
  const out: string[] = [];
  const stack: { readonly tag: string; readonly skip: boolean }[] = [];
  const skipping = () => stack.some((entry) => entry.skip);
  for (const token of html.split(/(<[^>]+>)/u)) {
    if (!token) continue;
    if (token.startsWith("</")) {
      const tag = token.slice(2, -1).trim().toLowerCase();
      for (let index = stack.length - 1; index >= 0; index -= 1) {
        if (stack[index]?.tag === tag) { stack.length = index; break; }
      }
      continue;
    }
    if (token.startsWith("<!")) continue;
    if (token.startsWith("<")) {
      const tag = (token.match(/^<([a-zA-Z0-9-]+)/u)?.[1] ?? "").toLowerCase();
      const skip = /\sdata-reasoning="true"/u.test(token) || tag === "style" || tag === "script";
      if (!skipping() && !skip) {
        for (const attribute of copyAttributes) {
          const value = token.match(new RegExp(`\\s${attribute}="([^"]*)"`, "u"))?.[1];
          if (value && !(attribute === "value" && !/^<(?:button|option)/u.test(token))) out.push(decode(value));
        }
      }
      if (!voidElements.has(tag) && !token.endsWith("/>")) stack.push({ tag, skip });
      continue;
    }
    if (!skipping()) {
      const text = decode(token).trim();
      if (text) out.push(text);
    }
  }
  return out;
}

/** Checks server-rendered markup against the copy rules. */
export function findMarkupViolations(html: string): CopyViolation[] {
  const pieces = collectCopy(html);
  const violations = pieces.flatMap(findCopyViolations);
  // Sentences can be split across elements; check the joined text for denied lines as well.
  const joined = pieces.join(" ");
  for (const violation of findCopyViolations(joined)) {
    if (violation.rule === "denied-line" && !violations.some((seen) => seen.match === violation.match)) violations.push(violation);
  }
  return violations;
}
