const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_FILES = new Set([
  "index.html",
  "code.html",
  "client.js",
  "supabase-config.js",
  "Logo_App_Yaboa.png",
  "Logo_App_Yaboa_cropped.png",
  "Logo_App_Yaboa_header.png"
]);

http.createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    sendText(res, 405, "Metodo nao permitido.", req.method);
    return;
  }

  let url;
  let cleanPath;

  try {
    url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    cleanPath = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^[/\\]+/, "");
  } catch (_error) {
    sendText(res, 400, "URL invalida.", req.method);
    return;
  }

  const filePath = path.resolve(ROOT, cleanPath);
  const relativePath = path.relative(ROOT, filePath);

  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    sendText(res, 403, "Acesso negado.", req.method);
    return;
  }

  if (!PUBLIC_FILES.has(relativePath.replaceAll("\\", "/"))) {
    sendText(res, 404, "Arquivo nao encontrado.", req.method);
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    sendText(res, 404, "Arquivo nao encontrado.", req.method);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml; charset=utf-8",
    ".ico": "image/x-icon",
    ".sql": "text/plain; charset=utf-8"
  };

  res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
  if (req.method === "HEAD") {
    res.end();
    return;
  }

  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, () => {
  console.log(`Yaboa rodando em http://localhost:${PORT}`);
  console.log("Dados e login agora dependem exclusivamente do Supabase.");
});

function sendText(res, status, text, method = "GET") {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(method === "HEAD" ? undefined : text);
}
