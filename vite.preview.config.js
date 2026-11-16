import { defineConfig, mergeConfig } from "vite";
import { fileURLToPath, URL } from "node:url";
import base from "./vite.config.js";
const local = (path) => fileURLToPath(new URL(path, import.meta.url));
export default mergeConfig(
  base,
  defineConfig({
    cacheDir: "node_modules/.vite-dashboard-preview",
    plugins: [
      {
        name: "isolated-dashboard-preview",
        enforce: "pre",
        resolveId(source) {
          if (/(?:^|\/)lib\/profilePresets(?:\.js)?$/.test(source))
            return local("./src/preview/profilePresets.js");
          if (
            /(?:^|\/)redesign\/lib\/store(?:\.js)?$/.test(source) ||
            /^\.\.\/(?:\.\.\/)*lib\/store(?:\.js)?$/.test(source) ||
            source === "../../lib/store" ||
            source === "../../../lib/store"
          )
            return local("./src/preview/store.jsx");
          if (/(?:^|\/)shared\/firebase(?:\.js)?$/.test(source))
            return local("./src/preview/firebase.js");
          if (/(?:^|\/)help\/context\/HelpAuth(?:\.jsx)?$/.test(source))
            return local("./src/preview/helpAuth.jsx");
        },
        transformIndexHtml: {
          order: "pre",
          handler(html) {
            return html.replace("/src/main.jsx", "/src/preview/main.jsx");
          },
        },
      },
    ],
  }),
);
