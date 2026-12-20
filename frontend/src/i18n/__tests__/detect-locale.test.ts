import { describe, expect, it } from "vitest";
import { localeFromTag } from "../index";

describe("localeFromTag", () => {
  it.each([
    // exact match on the full tag
    ["pt-BR", "pt-br"],
    ["zh-TW", "zh-tw"],
    ["nl-BE", "nl-be"],
    ["sv-SE", "sv-se"],
    // language subtag
    ["de-AT", "de"],
    ["en-US", "en"],
    ["el-GR", "el"],
    ["nl-NL", "nl"],
    ["ca-ES", "ca"],
    ["fa-IR", "fa"],
    ["fa", "fa"],
    // aliases
    ["sv", "sv-se"],
    ["sv-FI", "sv-se"],
    ["nb-NO", "no"],
    ["nn", "no"],
    ["no", "no"],
    ["pt", "pt-pt"],
    ["pt-PT", "pt-pt"],
    ["pt-AO", "pt-pt"],
    ["zh", "zh-cn"],
    ["zh-CN", "zh-cn"],
    ["zh-HK", "zh-cn"],
    // underscore separators and unknown languages
    ["pt_BR", "pt-br"],
    ["xx-YY", "en"],
    ["", "en"],
  ])("%s -> %s", (tag, expected) => {
    expect(localeFromTag(tag)).toBe(expected);
  });
});
