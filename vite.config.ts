import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/cs2-life-sim/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "rosters-data": ["./src/data/rostersByEra.ts", "./src/data/rostersByEraExtra.ts"],
          "team-history": ["./src/data/teamHistory.ts", "./src/data/teamPixelLogos.ts"]
        }
      }
    }
  }
});
