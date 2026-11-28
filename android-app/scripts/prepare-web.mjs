import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(appDir, "..");
const wwwDir = path.join(appDir, "www");

fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });

const rootFiles = ["index.html", "styles.css", "data.js", "app.js"];
for (const file of rootFiles) {
  fs.copyFileSync(path.join(rootDir, file), path.join(wwwDir, file));
}

fs.cpSync(path.join(rootDir, "assets"), path.join(wwwDir, "assets"), { recursive: true });
console.log("Prepared offline web assets in android-app/www");
