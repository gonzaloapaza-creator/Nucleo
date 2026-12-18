/* Servidor estático opcional. No hay base de datos ni lógica del juego en servidor. */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const port = Number(process.env.PORT || 3000);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json",
  ".md": "text/plain; charset=utf-8",
};
const server = http.createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405).end();
    return;
  }
  let file;
  try {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    file = path.resolve(
      root,
      "." + (pathname === "/" ? "/index.html" : pathname),
    );
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
  } catch {
    res.writeHead(400).end();
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res
        .writeHead(404, { "Content-Type": "text/plain; charset=utf-8" })
        .end("Archivo no encontrado");
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  });
});
server.on("error", (error) => {
  console.error("No se pudo iniciar el servidor:", error.message);
  process.exitCode = 1;
});
server.listen(port, "0.0.0.0", () =>
  console.log(
    `NÚCLEO: http://localhost:${port}\nDetener: Ctrl+C. No necesitas instalar dependencias para jugar.`,
  ),
);
