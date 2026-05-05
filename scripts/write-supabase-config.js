const fs = require("node:fs");

const configPath = "supabase-config.js";
const fallback = readExistingConfig();

const config = {
  url: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || fallback.url || "COLE_AQUI_A_SUPABASE_URL",
  anonKey: process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || fallback.anonKey || "COLE_AQUI_A_SUPABASE_ANON_KEY"
};

fs.writeFileSync(
  configPath,
  `window.YABOA_SUPABASE = ${JSON.stringify(config, null, 2)};\n`
);

const configured = !config.url.includes("COLE_AQUI") && !config.anonKey.includes("COLE_AQUI");
console.log(configured
  ? "supabase-config.js gerado com variaveis de ambiente."
  : "supabase-config.js gerado em modo demo.");

function readExistingConfig() {
  if (!fs.existsSync(configPath)) return {};
  const source = fs.readFileSync(configPath, "utf8");
  return {
    url: source.match(/"?url"?:\s*"([^"]+)"/)?.[1],
    anonKey: source.match(/"?anonKey"?:\s*"([^"]+)"/)?.[1]
  };
}
