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
          "react-vendor": ["react", "react-dom"],
          "rosters-data": ["./src/data/rostersByEra.ts", "./src/data/rostersByEraExtra.ts"],
          "team-history": ["./src/data/teamHistory.ts", "./src/data/teamPixelLogos.ts"],
          "game-data": ["./src/data/gameData.ts", "./src/data/extraData.ts", "./src/data/eventsData.ts", "./src/data/tournamentsData.ts"],
          "i18n-pack": ["./src/i18n/index.ts", "./src/i18n/uiText.ts", "./src/i18n/creatorText.ts"]
        }
      }
    }
  }
});
