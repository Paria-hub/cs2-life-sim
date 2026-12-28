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
          "patch-notes": ["./src/data/patchNotes.ts"],
          "rosters-data": ["./src/data/rostersByEra.ts", "./src/data/rostersByEraExtra.ts"],
          "team-history": ["./src/data/teamHistory.ts", "./src/data/teamPixelLogos.ts"],
          "game-data": ["./src/data/gameData.ts", "./src/data/extraData.ts", "./src/data/eventsData.ts", "./src/data/tournamentsData.ts", "./src/data/eventCalendar.ts"],
          "career-engines": [
            "./src/engine/proCareerEngine.ts",
            "./src/engine/grandSlamAndCareerProEngine.ts",
            "./src/engine/mentorsAndCraftEngine.ts",
            "./src/engine/standInDerbyPinsEngine.ts",
            "./src/engine/chemistryAndAttitudeEngine.ts",
            "./src/engine/signatureAndAwardsEngine.ts",
            "./src/engine/captainAndTryoutEngine.ts",
            "./src/engine/mercatoEngine.ts",
            "./src/engine/matchRoomEngine.ts",
            "./src/engine/majorBracketEngine.ts",
            "./src/engine/worldSim.ts",
            "./src/engine/bountiesPickemAudioEngine.ts",
            "./src/engine/coachLiveAndGearEngine.ts",
            "./src/engine/regionalAndNewgenEngine.ts",
            "./src/engine/realismMissionsExportEngine.ts",
            "./src/engine/matchRoom2Engine.ts",
            "./src/engine/careerArcsEngine.ts",
            "./src/engine/trainingMinigamesEngine.ts",
            "./src/engine/em26InsightsEngine.ts",
            "./src/engine/r110InsightsEngine.ts",
            "./src/engine/inboxEngine.ts"
          ],
          "i18n-pack": ["./src/i18n/index.ts", "./src/i18n/uiText.ts", "./src/i18n/creatorText.ts", "./src/i18n/matchScenariosText.ts"],
          "save-and-auth": ["./src/engine/auth.ts", "./src/engine/supabaseStats.ts"]
        }
      }
    }
  }
});
