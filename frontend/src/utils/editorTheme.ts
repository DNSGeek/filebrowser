// Kept apart from utils/theme.ts: the ace theme list needs ace itself
// (~430 kB), and utils/theme.ts is part of the startup bundle. Only used by
// Editor.vue, which is loaded through withAce() (see utils/ace.ts).
import { themesByName } from "ace-builds/src-noconflict/ext-themelist";
import { getTheme } from "./theme";

export const getEditorTheme = (themeName: string) => {
  if (!themeName.startsWith("ace/theme/")) {
    themeName = `ace/theme/${themeName}`;
  }
  const themeKey = themeName.replace("ace/theme/", "");
  if (themesByName[themeKey] !== undefined) {
    return themeName;
  } else if (getTheme() === "dark") {
    return "ace/theme/twilight";
  } else {
    return "ace/theme/chrome";
  }
};
