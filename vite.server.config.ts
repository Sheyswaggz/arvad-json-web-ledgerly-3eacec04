import { defineConfig } from "vite";

export default defineConfig({
  build: {
    ssr: true,
    outDir: "dist/server",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: "src/shell/server/main.ts",
        "demo-worker": "src/shell/server/demo/worker.ts",
        migrate: "src/shell/server/migrate.ts",
        "create-owner": "src/shell/server/create-owner.ts",
      },
      // Chunks sit beside the entries, so a module's paths relative to its own file (the migrations, the client)
      // resolve the same whether the bundler inlines it or splits it out.
      output: { entryFileNames: "[name].js", chunkFileNames: "[name]-[hash].js" },
    },
  },
});
