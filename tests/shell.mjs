import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
test("offline shell includes the complete module graph and manifest icons", () => {
  const list = vm.runInNewContext(
    fs.readFileSync("sw.js", "utf8") + ";assets",
    { self: {} },
  );
  for (const entry of list) assert(fs.existsSync(entry), entry);
  for (const dir of ["core", "scene", "ui", "public"])
    for (const f of fs.readdirSync(dir))
      if (!f.endsWith(".txt")) assert(list.includes(dir + "/" + f), f);
  const manifest = JSON.parse(fs.readFileSync("app.webmanifest", "utf8"));
  for (const icon of manifest.icons) assert(list.includes(icon.src));
});
