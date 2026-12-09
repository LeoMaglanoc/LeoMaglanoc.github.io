import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const prefix = "/assets/interactive/october-1962/";
const demo = new URL("../../assets/interactive/october-1962/", import.meta.url);
const assets = new Map([
  ["", ["index.html", "text/html"]],
  ["index.html", ["index.html", "text/html"]],
  ["style.css", ["style.css", "text/css"]],
  ["app.mjs", ["app.mjs", "text/javascript"]],
  ["model.mjs", ["model.mjs", "text/javascript"]],
]);

createServer(async ({ url }, response) => {
  const path = new URL(url, "http://localhost").pathname;
  if (path === "/") {
    response.writeHead(302, { location: prefix }).end();
    return;
  }
  const asset = path.startsWith(prefix) ? assets.get(path.slice(prefix.length)) : undefined;
  if (!asset) {
    response.writeHead(404).end("Not found");
    return;
  }
  const [file, type] = asset;
  try {
    const content = await readFile(new URL(file, demo));
    response.writeHead(200, { "content-type": type + "; charset=utf-8" }).end(content);
  } catch {
    response.writeHead(500).end("Unable to read demo asset");
  }
}).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
