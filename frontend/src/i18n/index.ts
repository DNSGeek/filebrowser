import dayjs from "dayjs";
import { createI18n } from "vue-i18n";

// dayjs locale for each app locale. Keyed by the app locale (the i18n file
// name), which is not always the dayjs name: sv-se -> sv, no -> nb, pt-pt -> pt.
const dayjsLocales: Record<string, () => Promise<{ default: ILocale }>> = {
  ar: () => import("dayjs/locale/ar"),
  bg: () => import("dayjs/locale/bg"),
  ca: () => import("dayjs/locale/ca"),
  cs: () => import("dayjs/locale/cs"),
  de: () => import("dayjs/locale/de"),
  el: () => import("dayjs/locale/el"),
  en: () => import("dayjs/locale/en"),
  es: () => import("dayjs/locale/es"),
  fa: () => import("dayjs/locale/fa"),
  fr: () => import("dayjs/locale/fr"),
  he: () => import("dayjs/locale/he"),
  hr: () => import("dayjs/locale/hr"),
  hu: () => import("dayjs/locale/hu"),
  is: () => import("dayjs/locale/is"),
  it: () => import("dayjs/locale/it"),
  ja: () => import("dayjs/locale/ja"),
  ko: () => import("dayjs/locale/ko"),
  lv: () => import("dayjs/locale/lv"),
  no: () => import("dayjs/locale/nb"),
  nl: () => import("dayjs/locale/nl"),
  "nl-be": () => import("dayjs/locale/nl-be"),
  pl: () => import("dayjs/locale/pl"),
  "pt-pt": () => import("dayjs/locale/pt"),
  "pt-br": () => import("dayjs/locale/pt-br"),
  ro: () => import("dayjs/locale/ro"),
  ru: () => import("dayjs/locale/ru"),
  sk: () => import("dayjs/locale/sk"),
  "sv-se": () => import("dayjs/locale/sv"),
  tr: () => import("dayjs/locale/tr"),
  uk: () => import("dayjs/locale/uk"),
  vi: () => import("dayjs/locale/vi"),
  "zh-cn": () => import("dayjs/locale/zh-cn"),
  "zh-tw": () => import("dayjs/locale/zh-tw"),
};

// English is bundled because it is the fallback locale. Every other locale is
// split into its own chunk and loaded on demand by setLocale(). The
// unplugin-vue-i18n `include` option still precompiles these JSON files.
import en from "./en.json";

// other locales may lag behind en.json; missing keys fall back to English
type LocaleMessages = typeof en;

const localeLoaders = import.meta.glob<{ default: LocaleMessages }>([
  "./*.json",
  "!./en.json",
]);

// Browser languages that map to a locale with another name.
const localeAliases: Record<string, string> = {
  sv: "sv-se",
  nb: "no",
  nn: "no",
  pt: "pt-pt",
  zh: "zh-cn",
};

const supportedLocales = new Set([
  "en",
  ...Object.keys(localeLoaders).map((path) =>
    path.replace(/^\.\/(.*)\.json$/, "$1")
  ),
]);

// Maps an RFC 5646 language tag to a supported locale: the full tag first
// ("pt-br", "nl-be"), then its language ("de-at" -> "de"), each directly or
// through localeAliases. Anything else is English.
export function localeFromTag(tag: string): string {
  const full = tag.toLowerCase().replace(/_/g, "-");
  const language = full.split("-")[0];
  for (const candidate of [full, language]) {
    if (supportedLocales.has(candidate)) return candidate;
    const alias = localeAliases[candidate];
    if (alias && supportedLocales.has(alias)) return alias;
  }
  return "en";
}

export function detectLocale() {
  // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/language
  return localeFromTag(navigator.language);
}

// TODO: was this really necessary?
// function removeEmpty(obj: Record<string, any>): void {
//   Object.keys(obj)
//     .filter((k) => obj[k] !== null && obj[k] !== undefined && obj[k] !== "") // Remove undef. and null and empty.string.
//     .reduce(
//       (newObj, k) =>
//         typeof obj[k] === "object"
//           ? Object.assign(newObj, { [k]: removeEmpty(obj[k]) }) // Recurse.
//           : Object.assign(newObj, { [k]: obj[k] }), // Copy value.
//       {}
//     );
// }

export const rtlLanguages = ["he", "ar", "fa"];

export const i18n = createI18n({
  // starts in English; main.ts waits for the detected or user locale before
  // mounting, so the UI does not flash English first
  locale: "en",
  fallbackLocale: "en",
  messages: { en } as Record<string, LocaleMessages>,
  // expose i18n.global for outside components
  legacy: true,
});

export const isRtl = (locale?: string) => {
  // see below
  // @ts-expect-error incorrect type when legacy
  return rtlLanguages.includes(locale || i18n.global.locale.value);
};

// Returns the dayjs locale name to use, or "en" if there is none.
async function loadDayjsLocale(locale: string): Promise<string> {
  const loader = dayjsLocales[locale];
  if (!loader) return "en";
  return (await loader()).default.name;
}

async function loadLocaleMessages(locale: string) {
  if (i18n.global.availableLocales.includes(locale)) return;
  const loader = localeLoaders[`./${locale}.json`];
  // unknown locale: leave it to fallbackLocale, as before
  if (!loader) return;
  const messages = await loader();
  i18n.global.setLocaleMessage(locale, messages.default);
}

let pendingLocale: Promise<void> = Promise.resolve();
let requestedLocale = "";

export function setLocale(locale: string): Promise<void> {
  requestedLocale = locale;
  pendingLocale = Promise.all([
    loadLocaleMessages(locale),
    loadDayjsLocale(locale),
  ])
    .catch((e): [void, string] => {
      // e.g. a chunk that failed to download; keep the fallback locale
      console.error(`Failed to load locale "${locale}"`, e);
      return [undefined, "en"];
    })
    .then(([, dayjsLocale]) => {
      // a later setLocale() call won the race; let it apply its own locale
      if (locale !== requestedLocale) return;
      dayjs.locale(dayjsLocale);
      // according to doc u only need .value if legacy: false but they lied
      // https://vue-i18n.intlify.dev/guide/essentials/scope.html#local-scope-1
      // @ts-expect-error incorrect type when legacy
      i18n.global.locale.value = locale;
    });
  return pendingLocale;
}

// Resolves once the most recent setLocale() call has been applied.
export function localeReady(): Promise<void> {
  return pendingLocale;
}

setLocale(detectLocale());

export function setHtmlLocale(locale: string) {
  const html = document.documentElement;
  html.lang = locale;
  if (isRtl(locale)) html.dir = "rtl";
  else html.dir = "ltr";
}

export default i18n;
