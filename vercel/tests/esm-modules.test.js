import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const libDir = join(dirname(fileURLToPath(import.meta.url)), "..", "lib");

// vercel/package.json ha "type": "module": ogni modulo di lib deve caricarsi
// come ESM, senza require. Questo test blocca regressioni tipo
// "require is not defined in ES module scope" (storage.js incluso).
describe("moduli ESM", () => {
  const files = readdirSync(libDir).filter((name) => name.endsWith(".js")).sort();

  it("trova i moduli della libreria", () => {
    assert.ok(files.includes("storage.js"));
  });

  for (const file of files) {
    it(`carica ${file} come ESM`, async () => {
      const mod = await import(pathToFileURL(join(libDir, file)).href);
      assert.equal(typeof mod, "object");
    });
  }
});
