import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const files = new Map(
  ["index.html", "style.css", "app.js", "model.js"].map((f) => [
    "/" + f,
    readFileSync("dist/" + f),
  ]),
);
createServer((req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url;
  if (!files.has(path)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "content-type",
    { html: "text/html", css: "text/css", js: "text/javascript" }[
      path.split(".").pop()
    ] + "; charset=utf-8",
  );
  res.end(files.get(path));
}).listen(5173, "127.0.0.1", () => console.log("http://127.0.0.1:5173"));
