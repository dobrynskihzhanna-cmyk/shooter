import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = join(root, "public");
const outputDir = join(root, "dist-pages");

const requestedBase = process.env.PAGES_BASE_PATH || "/shooter/";
const cleanBase = requestedBase.replace(/^\/+|\/+$/g, "");
const basePath = cleanBase ? `/${cleanBase}/` : "/";

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(sourceDir, outputDir, { recursive: true });

const gameHtml = await readFile(join(sourceDir, "game.html"), "utf8");
const pagesHtml = gameHtml.replace(
  "<head>",
  `<head>\n  <base href="${basePath}">`,
);

await writeFile(join(outputDir, "index.html"), pagesHtml, "utf8");
await writeFile(join(outputDir, ".nojekyll"), "", "utf8");

console.log(`Grammar Shooter Pages build: ${outputDir}`);
console.log(`Base path: ${basePath}`);
