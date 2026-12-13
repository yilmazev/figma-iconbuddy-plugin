import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type UserConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"
import { viteStaticCopy } from "vite-plugin-static-copy"
import svgr from "vite-plugin-svgr"

const uiConfig: UserConfig = {
  plugins: [
    react(),
    svgr(),
    tailwindcss(),
    viteSingleFile(),
    viteStaticCopy({ targets: [{ src: "manifest.json", dest: "." }] })
  ],
  base: "",
  build: {
    outDir: "dist",
    emptyOutDir: true
  },
  server: { port: 5173 }
}

export default defineConfig(uiConfig)