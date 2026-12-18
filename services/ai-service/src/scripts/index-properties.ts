import { createIndexer } from "../infrastructure/di/indexing.container.js";

try {
  console.log("Indexing published properties...");
  console.log(await createIndexer().execute());
} catch (error) {
  console.error("Property indexing failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
}
