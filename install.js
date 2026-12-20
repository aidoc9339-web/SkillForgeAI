const fs = require("node:fs"),
  path = require("node:path");
if (!process.argv[2]) throw Error("node install.js <skills-parent>");
const dest = path.resolve(process.argv[2], "skillforge");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.mkdirSync(dest);
for (const file of [
  "SKILL.md",
  "agents",
  "cli.js",
  "core.js",
  "schema.json",
  "examples",
  "LICENSE",
]) {
  const src = path.join(
    __dirname,
    ["SKILL.md", "agents"].includes(file) ? "skills/skillforge" : "",
    file,
  );
  fs.cpSync(src, path.join(dest, file), {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
}
console.log(dest);
