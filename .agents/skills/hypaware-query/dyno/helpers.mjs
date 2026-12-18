const VALUE_FLAGS = new Set([
  "--from",
  "--to",
  "--limit",
  "--format",
  "--session-id",
  "--chain-id",
  "--remote",
  "--refresh",
  "--output",
]);

export function grepTerm(argv) {
  const start = argv[0] === "query" ? 2 : 1;
  for (let i = start; i < argv.length; i += 1) {
    if (VALUE_FLAGS.has(argv[i])) {
      i += 1;
      continue;
    }
    if (!argv[i].startsWith("-")) return argv[i];
  }
  return "";
}

export function matchesTerm(text, term, isRegex) {
  if (!term) return true;
  if (isRegex) {
    try {
      return new RegExp(term, "i").test(text);
    } catch {
      return false;
    }
  }
  return text.toLowerCase().includes(term.toLowerCase());
}
