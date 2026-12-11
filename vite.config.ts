import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { themeScript } from "./packages/ds/src/lib/system.js";

/**
 * The kit's appearance script must run before first paint, and the CSP allows no inline script:
 * it ships as a same-origin file loaded first in <head>.
 */
function appearanceScript(): Plugin {
  let fileName = "";
  return {
    name: "appearance-script",
    apply: "build",
    generateBundle() {
      fileName = this.getFileName(
        this.emitFile({ type: "asset", name: "appearance.js", source: themeScript }),
      );
    },
    transformIndexHtml: {
      order: "post",
      // After the charset and viewport meta tags, before every stylesheet: the mode is set before first paint.
      handler: (html) => {
        if (!html.includes("<title>"))
          throw new Error("index.html needs a <title> to place the appearance script");
        return html.replace("<title>", `<script src="/${fileName}"></script>\n    <title>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      disableLogging: true,
      quoteStyle: "double",
      semicolons: true,
      // The compiler's routes and the operator's (src/custom/routes), as in tsr.config.json.
      virtualRouteConfig: {
        type: "root",
        file: "__root.tsx",
        children: [
          { type: "physical", directory: ".", pathPrefix: "" },
          { type: "physical", directory: "../custom/routes", pathPrefix: "" },
        ],
      },
    }),
    react(),
    appearanceScript(),
  ],
  resolve: {
    alias: {
      "@app/ds/icons": fileURLToPath(new URL("./packages/ds/src/icons/index.ts", import.meta.url)),
      "@app/ds/social": fileURLToPath(
        new URL("./packages/ds/src/icons/social.ts", import.meta.url),
      ),
      // Kit components the app's modules name: `@app/kit/<id>` is src/kit/<id>/.
      "@app/kit": fileURLToPath(new URL("./src/kit", import.meta.url)),
      "@app/ds": fileURLToPath(new URL("./packages/ds/src/index.ts", import.meta.url)),
    },
  },
  build: { outDir: "dist/client", emptyOutDir: true },
});
