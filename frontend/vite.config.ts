import path from "node:path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import legacy from "@vitejs/plugin-legacy";
import { compression } from "vite-plugin-compression2";

const plugins = [
  vue(),
  VueI18nPlugin({
    include: [path.resolve(import.meta.dirname, "./src/i18n/**/*.json")],
  }),
  legacy({
    // defaults already drop IE support
    targets: ["defaults"],
  }),
  compression({ include: /\.js$/, deleteOriginalAssets: false }),
];

const resolve = {
  alias: {
    // vue: "@vue/compat",
    "@/": `${path.resolve(import.meta.dirname, "src")}/`,
  },
};

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  if (command === "serve") {
    return {
      plugins,
      resolve,
      server: {
        proxy: {
          "/api/command": {
            target: "ws://127.0.0.1:8080",
            ws: true,
          },
          "/api": "http://127.0.0.1:8080",
        },
      },
    };
  } else {
    // command === 'build'
    return {
      plugins,
      resolve,
      base: "",
      build: {
        // The only chunks above Vite's default 500 kB are VideoPlayer (video.js
        // alone is ~520 kB, loaded only when a video is opened) and the legacy
        // build's transpiled entry (~550 kB). The modern entry is ~480 kB.
        // Keep this close to those so a real regression still warns.
        chunkSizeWarningLimit: 720,
        rolldownOptions: {
          input: {
            index: path.resolve(import.meta.dirname, "./public/index.html"),
          },
          output: {
            codeSplitting: {
              groups: [
                // bundle dayjs files in a single chunk
                // this avoids having small files for each locale
                { name: "dayjs", test: /dayjs\// },
                // i18n locales are not grouped: each one is its own chunk,
                // loaded on demand by setLocale() in src/i18n/index.ts
              ],
            },
          },
        },
      },
      experimental: {
        renderBuiltUrl(filename, { hostType }) {
          if (hostType === "js") {
            return { runtime: `window.__prependStaticUrl("${filename}")` };
          } else if (hostType === "html") {
            return `[{[ .StaticURL ]}]/${filename}`;
          } else {
            return { relative: true };
          }
        },
      },
    };
  }
});
