import { defineConfig, type UserConfig } from "vite"

const pluginMainConfig: UserConfig = {
  build: {
    lib: {
      entry: "src/plugin/code.ts",
      formats: ["es"],
      fileName: () => "code.js"
    },
    outDir: "dist",
    emptyOutDir: false,
    rollupOptions: {
      external: []
    }
  }
}

export default defineConfig(pluginMainConfig)