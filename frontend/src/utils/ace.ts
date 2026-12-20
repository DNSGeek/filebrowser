// Ace's src-noconflict extensions (ext-language_tools, ext-modelist,
// ext-themelist) are scripts that call the global `ace` as soon as they run.
// When they share a chunk with ace, the bundler may run them first, which
// fails with "ace is not defined". Components that use them are therefore
// loaded through this helper, which evaluates ace before importing them.
export const withAce = <T>(load: () => Promise<T>): Promise<T> =>
  import("ace-builds").then(load);
