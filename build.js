import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
for (const f of ["index.html", "app.js", "style.css", "model.js"])
  copyFileSync("src/" + f, "dist/" + f);
