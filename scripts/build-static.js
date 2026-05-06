const fs = require("node:fs");
const path = require("node:path");

const outputDir = path.resolve("dist");
const publicFiles = [
  ["index.html", "index.html"],
  ["client.js", "client.js"],
  ["supabase-config.js", "supabase-config.js"],
  ["Logo_App_Yaboa.png", "Logo_App_Yaboa.png"],
  ["Logo_App_Yaboa_cropped.png", "Logo_App_Yaboa_cropped.png"],
  ["Logo_App_Yaboa_header.png", "Logo_App_Yaboa_header.png"]
];

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

for (const [source, target] of publicFiles) {
  fs.copyFileSync(source, path.join(outputDir, target));
}

console.log("Arquivos publicos gerados em dist/.");
