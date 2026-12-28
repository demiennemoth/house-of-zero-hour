// Run before publishing. Changes in imported modules also update their parents.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const versions = {};
for (const path of ["docs/data.js","docs/rules.js","docs/game.js","docs/style.css","docs/index.html","index.html"]) {
  const source = readFileSync(path,"utf8");
  const next = source.replace(/(from "|src="|href=")(\.\/)?(data\.js|rules\.js|game\.js|style\.css)(?:\?v=[a-f0-9]+)?"/g,
    (_,prefix,dir,file) => {
      if (!versions[file]) throw new Error("Missing version for " + file);
      return prefix + (dir || "") + file + "?v=" + versions[file] + '"';
    });
  if (next !== source) writeFileSync(path,next);
  versions[path.split("/").pop()] = createHash("sha256").update(next).digest("hex").slice(0,12);
}
