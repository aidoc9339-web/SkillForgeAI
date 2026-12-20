#!/usr/bin/env node
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  api = require("./core"),
  sample = require("./examples/input.json");
const parse = (p) =>
  JSON.parse(fs.readFileSync(p === "-" ? 0 : p, "utf8").replace(/^\uFEFF/, ""));
const print = (value) => console.log(JSON.stringify(value, null, 2));

function exportFiles(files, folder) {
  fs.mkdirSync(folder);
  for (const [key, value] of Object.entries(files)) {
    const p = path.join(folder, key);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(
      p,
      typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n",
      { flag: "wx" },
    );
  }
  return { folder, files: Object.keys(files) };
}
function mcp() {
  const entry = (name, description, properties, required, call) => ({
    spec: {
      name: "skillforge_" + name,
      description,
      inputSchema: { type: "object", properties, required },
      annotations: { readOnlyHint: true },
    },
    call,
  });
  const tools = [
    entry("example", "Get a complete example and JSON Schema", {}, [], () => ({
      sample,
      schema: api.schema,
    })),
    entry(
      "run",
      "Author, validate and compile portable 2D attack specs. Use example for input. ",
      { data: { type: "object" } },
      ["data"],
      (a) => api.run(a.data),
    ),
    entry(
      "patch",
      "Apply guarded edits in memory. Each edit requires id, field, before, after.",
      {
        data: { type: "object" },
        changes: { type: "array", items: { type: "object" } },
      },
      ["data", "changes"],
      (a) => api.revise(a.data, a.changes),
    ),
    entry(
      "draft",
      "Expand partial skills with id and name. Returns assumptions and catalog.",
      { input: { type: "object" } },
      ["input"],
      (a) => api.draft(a.input),
    ),
    entry(
      "compile",
      "Return tool files in memory",
      { data: { type: "object" } },
      ["data"],
      (a) => api.compile(a.data),
    ),
  ];
  const send = (x) => console.log(JSON.stringify({ jsonrpc: "2.0", ...x }));
  require("node:readline")
    .createInterface({ input: process.stdin })
    .on("line", (line) => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        return send({
          id: null,
          error: { code: -32700, message: "Parse error" },
        });
      }
      const { id, method, params } = msg || {};
      if (id === undefined) return;
      const reply = (result) => send({ id, result });
      if (method === "initialize")
        return reply({
          protocolVersion: [
            "2024-11-05",
            "2025-03-26",
            "2025-06-18",
            "2025-11-25",
          ].includes(params?.protocolVersion)
            ? params.protocolVersion
            : "2025-11-25",
          capabilities: { tools: {} },
          serverInfo: { name: "skillforge", version: "1.0.0" },
        });
      if (method === "ping") return reply({});
      if (method === "tools/list")
        return reply({ tools: tools.map((t) => t.spec) });
      const tool = tools.find((t) => t.spec.name === params?.name);
      if (method === "tools/call" && tool) {
        try {
          return reply({
            content: [
              {
                type: "text",
                text: JSON.stringify(tool.call(params.arguments || {})),
              },
            ],
          });
        } catch (err) {
          return reply({
            isError: true,
            content: [{ type: "text", text: err.message }],
          });
        }
      }
      send({ id, error: { code: -32601, message: "Unknown method or tool" } });
    });
}
const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === "mcp") mcp();
  else if (cmd === "example") print(sample);
  else if (cmd === "schema") print(api.schema);
  else if (cmd === "draft" && args.length === 1)
    print(api.draft(parse(args[0])));
  else if (cmd === "patch" && args.length === 2)
    print(api.revise(parse(args[0]), parse(args[1])));
  else if (cmd === "run" || cmd === "build") {
    const strict = args.at(-1) === "--strict";
    if (strict) args.pop();
    const data = parse(args.shift()),
      dir = cmd === "build" ? args.shift() : null;
    if (cmd === "build" && !dir) throw Error("Specify a new output directory");
    if (args.length) throw Error("Unexpected argument");
    const images = [];
    const report = api.run(data, ...images);
    print(dir ? exportFiles(api.compile(data, ...images), dir) : report);
    if (strict && ["review", "loop", "inconclusive"].includes(report.status))
      process.exitCode = 1;
  } else {
    console.log(
      "skillforge run input.json [--strict] | build input.json new-dir | patch input.json changes.json | draft brief.json | schema | example | mcp",
    );
    if (cmd !== "--help") process.exitCode = 2;
  }
} catch (e) {
  print({ error: e.message });
  process.exitCode = 2;
}
