import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/cs2-life-sim/",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
