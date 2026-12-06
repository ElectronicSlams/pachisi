/**
 * The one provider-initials rule, used by every fallback mark (identity ProviderMark, the watching
 * participant plate and the playing lab mark), so a provider reads the same everywhere.
 * "OpenAI" gives "OA", "Google / DeepMind" gives "GO", "Anthropic" gives "AN".
 */
export function providerInitials(providerName: string): string {
  const word = providerName.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/u)[0] ?? "";
  if (!word) return "?";
  const first = word[0] ?? "";
  const rest = word.slice(1);
  const marked = rest.match(/[\p{Lu}\p{N}]/u)?.[0];
  return (first + (marked ?? rest[0] ?? "")).toUpperCase();
}
