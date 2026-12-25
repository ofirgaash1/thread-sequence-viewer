import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import {
  copySequenceZipsTo,
  generateSequenceManifest,
  sequencesRoot,
} from "./scripts/generateSequenceManifest.mjs";

/** How long public/sequences must be unchanged before the dev server updates the manifest. */
const QUIET_MS = 2000;

function sequencesManifestPlugin(): Plugin {
  const regenerate = () => generateSequenceManifest();

  return {
    name: "sequences-manifest",
    buildStart: regenerate,
    closeBundle() {
      copySequenceZipsTo(path.resolve("docs", "sequences"));
    },
    configureServer(server) {
      regenerate();
      server.watcher.add(sequencesRoot);
      // Peel Studio writes an artwork's zip, then the manifest entry with its name and date. So a new or deleted zip
      // is handled only once the folder has been quiet for a while, by which time the entry is on disk.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const updateWhenQuiet = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          try {
            regenerate();
          } catch (error) {
            server.config.logger.error(`sequences/manifest.json left as it is: ${error}`);
          }
        }, QUIET_MS);
      };
      server.watcher.on("all", (event, file) => {
        if (!file.startsWith(sequencesRoot)) return;
        const zipListChanged = file.toLowerCase().endsWith(".zip") && (event === "add" || event === "unlink");
        if (zipListChanged || timer) updateWhenQuiet();
      });
    },
  };
}

export default defineConfig({
  base: "/thread-sequence-viewer/",
  build: {
    outDir: "docs",
  },
  plugins: [sequencesManifestPlugin(), react()],
});
